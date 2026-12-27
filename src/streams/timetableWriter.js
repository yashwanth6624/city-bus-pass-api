const fs = require('fs');
const { Writable } = require('stream');
const { Route, Stop, RouteStop } = require('../models');

const quote = (text) => '"' + String(text).replace(/"/g, '""') + '"';

// Writable: saves good rows to MongoDB and writes bad rows to the rejects file
class TimetableWriter extends Writable {
  constructor(rejectsPath) {
    super({ objectMode: true });
    this.imported = 0;
    this.rejected = 0;
    this.routeIds = new Map();

    this.rejectStream = fs.createWriteStream(rejectsPath, { flags: 'w' });
    this.rejectStream.on('error', (err) => this.destroy(err));
    this.rejectStream.write('line,reason,raw_row\n');
  }

  // returns null when the row was saved, or the reason it was rejected
  async handle(row) {
    if (row.error) return row.error;

    let routeId = this.routeIds.get(row.routeNumber);
    if (routeId === undefined) {
      const route = await Route.findOne({ route_number: row.routeNumber }).select('_id').lean();
      routeId = route ? route._id : null;
      this.routeIds.set(row.routeNumber, routeId);
    }
    if (routeId === null) return 'route not found';

    let stop = await Stop.findOne({ name: row.stopName });
    let createdNew = false;
    if (!stop) {
      try {
        stop = await Stop.create({ name: row.stopName });
        createdNew = true;
      } catch (err) {
        if (err.code !== 11000) throw err;
        stop = await Stop.findOne({ name: row.stopName });
      }
    }

    try {
      await RouteStop.create({
        route: routeId,
        stop: stop._id,
        stop_order: row.order,
        arrival_time: row.time || undefined
      });
    } catch (err) {
      if (createdNew) await Stop.deleteOne({ _id: stop._id }); // do not leave an unused new stop behind
      if (err.code === 11000) return 'stop or stop order already used on this route';
      if (err.name === 'ValidationError') return 'database validation failed';
      throw err;
    }
    this.imported += 1;
    return null;
  }

  _write(row, encoding, callback) {
    this.handle(row)
      .then((reason) => {
        if (reason === null) return callback();
        this.rejected += 1;
        const ok = this.rejectStream.write([row.lineNo, quote(reason), quote(row.raw)].join(',') + '\n');
        if (ok) return callback();
        this.rejectStream.once('drain', () => callback());
      })
      .catch(callback);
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