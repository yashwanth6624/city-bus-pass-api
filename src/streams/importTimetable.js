require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { pipeline } = require('stream/promises');
const mongoose = require('mongoose');
const { connectMongo } = require('../config/mongo');
const LineSplitter = require('./lineSplitter');
const TimetableParser = require('./timetableParser');
const TimetableWriter = require('./timetableWriter');

const REJECTS_FILE = path.join(process.cwd(), 'logs', 'timetable-rejects.csv');

// Readable (file or HTTP request) -> Transform -> Transform -> Writable.
// pipeline destroys every stream and rejects if any of them fails.
const importTimetable = async (source) => {
  fs.mkdirSync(path.dirname(REJECTS_FILE), { recursive: true });
  const writer = new TimetableWriter(REJECTS_FILE);
  await pipeline(source, new LineSplitter(), new TimetableParser(), writer);
  return { imported: writer.imported, rejected: writer.rejected, rejects_file: 'logs/timetable-rejects.csv' };
};

module.exports = { importTimetable };

// Command line use: node src/streams/importTimetable.js data/sample-timetable.csv
if (require.main === module) {
  const file = process.argv[2];
  if (!file) {
    console.log('Usage: node src/streams/importTimetable.js <file.csv>');
    process.exit(1);
  }
  connectMongo()
    .then(() => importTimetable(fs.createReadStream(file)))
    .then((result) => console.log(result))
    .catch((err) => {
      console.error('Import failed: ' + err.message);
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
}