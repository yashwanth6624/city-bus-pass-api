const { PassThrough } = require('stream');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/response');
const { importTimetable } = require('../streams/importTimetable');

// The request body is a Readable stream, so the upload is never held in memory.
// pipeline destroys its first stream on an error, so the request goes through a
// PassThrough: the connection stays open and the 400 response can still be sent.
exports.importTimetable = asyncHandler(async (req, res) => {
  if (!req.is('text/csv')) {
    throw new ApiError(400, 'Send the CSV as the request body with Content-Type: text/csv');
  }
  const input = new PassThrough();
  req.on('error', (err) => input.destroy(err));
  req.on('aborted', () => input.destroy(new ApiError(400, 'Upload was cancelled')));
  req.pipe(input);

  const result = await importTimetable(input);
  success(res, result, 'Timetable import finished');
});