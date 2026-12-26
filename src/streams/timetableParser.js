const { Transform } = require('stream');
const ApiError = require('../utils/ApiError');

const HEADER = 'route_number,stop_name,stop_order,arrival_time';

// Splits one CSV line into cells, understands "quoted, values"
const parseCsvLine = (line) => {
  const cells = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ',') {
      cells.push(cell);
      cell = '';
    } else {
      cell += ch;
    }
  }
  cells.push(cell);
  return cells;
};

// Transform 2: line objects in, validated row objects out (bad rows carry an error)
class TimetableParser extends Transform {
  constructor() {
    super({ objectMode: true });
    this.headerSeen = false;
  }

  _transform({ lineNo, line }, encoding, callback) {
    if (line.trim() === '') return callback();

    if (!this.headerSeen) {
      this.headerSeen = true;
      if (line.replace(/^\uFEFF/, '').trim().toLowerCase() !== HEADER) {
        return callback(new ApiError(400, 'CSV header must be: ' + HEADER));
      }
      return callback();
    }

    const bad = (reason) => callback(null, { lineNo, raw: line, error: reason });
    const cells = parseCsvLine(line);
    if (cells.length !== 4) return bad('expected 4 columns');

    const [routeNumber, stopName, orderText, time] = cells.map((c) => c.trim());
    if (!routeNumber) return bad('route_number is empty');
    if (stopName.length < 2 || stopName.length > 100) return bad('stop_name must be 2 to 100 characters');
    const order = Number(orderText);
    if (orderText === '' || !Number.isInteger(order) || order < 1) return bad('stop_order must be a positive whole number');
    if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return bad('arrival_time must be HH:MM (24 hour)');

    callback(null, { lineNo, raw: line, routeNumber, stopName, order, time: time || null });
  }

  _flush(callback) {
    if (!this.headerSeen) return callback(new ApiError(400, 'CSV file is empty'));
    callback();
  }
}

module.exports = TimetableParser;