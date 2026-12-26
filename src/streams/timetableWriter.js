const fs = require('fs');
const { Writable } = require('stream');
const db = require('../config/db');

const quote = (text) => '"' + String(text).replace(/"/g, '""') + '"';

// Writable: saves good rows to SQLite and writes bad rows to the rejects file
class TimetableWriter extends Writable {
  constructor(rejectsPath) {
    super({ objectMode: true });
    this.imported = 0;
    this.rejected = 0;
    this.routeIds = new Map();

    this.findRoute = db.prepare('SELECT id FROM routes WHERE route_number = ?');
    this.findStop = db.prepare('SELECT id FROM stops WHERE name = ?');
    this.addStop = db.prepare('INSERT INTO stops (name) VALUES (?)');
    this.addLink = db.prepare('INSERT INTO route_stops (route_id, stop_id, stop_order, arrival_time) VALUES (?, ?, ?, ?)');
    // one transaction per row: a new stop is rolled back if the link fails
    this.saveRow = db.transaction((routeId, stopName, order, time) => {
      const existing = this.findStop.get(stopName);
      const stopId = existing ? existing.id : this.addStop.run(stopName).lastInsertRowid;
      this.addLink.run(routeId, stopId, order, time);
    });

    this.rejectStream = fs.createWriteStream(rejectsPath, { flags: 'w' });
    this.rejectStream.on('error', (err) => this.destroy(err));
    this.rejectStream.write('line,reason,raw_row\n');
  }

  // returns null when the row was saved, or the reason it was rejected
  handle(row) {
    if (row.error) return row.error;

    let routeId = this.routeIds.get(row.routeNumber);
    if (routeId === undefined) {
      const found = this.findRoute.get(row.routeNumber);
      routeId = found ? found.id : null;
      this.routeIds.set(row.routeNumber, routeId);
    }
    if (routeId === null) return 'route not found';

    try {
      this.saveRow(routeId, row.stopName, row.order, row.time);
    } catch (err) {
      if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') return 'stop or stop order already used on this route';
      if (String(err.code || '').startsWith('SQLITE_CONSTRAINT')) return 'database constraint failed';
      throw err;
    }
    this.imported += 1;
    return null;
  }

  _write(row, encoding, callback) {
    let reason;
    try {
      reason = this.handle(row);
    } catch (err) {
      return callback(err);
    }
    if (reason === null) return callback();

    this.rejected += 1;
    const ok = this.rejectStream.write([row.lineNo, quote(reason), quote(row.raw)].join(',') + '\n');
    if (ok) callback();
    else this.rejectStream.once('drain', () => callback());
  }

  _final(callback) {
    this.rejectStream.end(callback);
  }

  _destroy(err, callback) {
    if (!this.rejectStream.destroyed && !this.rejectStream.writableEnded) this.rejectStream.destroy();
    callback(err);
  }
}

module.exports = TimetableWriter;