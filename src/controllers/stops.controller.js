const db = require('../config/db');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { success, created, noContent } = require('../utils/response');
const { parseId, checkString, failIfErrors } = require('../utils/validate');

const validateStop = (body) => {
  const errors = [];
  checkString(body, 'name', errors, { required: true, min: 2, max: 100 });
  checkString(body, 'area', errors, { max: 100 });
  failIfErrors(errors);
};

const findStop = (id) => {
  const stop = db.prepare('SELECT * FROM stops WHERE id = ?').get(id);
  if (!stop) throw new ApiError(404, 'Stop not found');
  return stop;
};

exports.listStops = asyncHandler(async (req, res) => {
  const stops = db.prepare('SELECT * FROM stops ORDER BY name').all();
  success(res, stops);
});

exports.getStop = asyncHandler(async (req, res) => {
  success(res, findStop(parseId(req.params.id)));
});

exports.createStop = asyncHandler(async (req, res) => {
  const body = req.body || {};
  validateStop(body);
  const area = body.area ? body.area.trim() : null;
  const info = db
    .prepare('INSERT INTO stops (name, area) VALUES (?, ?)')
    .run(body.name.trim(), area);
  created(res, findStop(info.lastInsertRowid), 'Stop created');
});

exports.updateStop = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  findStop(id);
  const body = req.body || {};
  validateStop(body);
  const area = body.area ? body.area.trim() : null;
  db.prepare('UPDATE stops SET name = ?, area = ? WHERE id = ?').run(body.name.trim(), area, id);
  success(res, findStop(id), 'Stop updated');
});

exports.deleteStop = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  findStop(id);
  const used = db.prepare('SELECT COUNT(*) AS n FROM route_stops WHERE stop_id = ?').get(id).n;
  if (used > 0) throw new ApiError(409, 'Stop is used by a route and cannot be deleted');
  db.prepare('DELETE FROM stops WHERE id = ?').run(id);
  noContent(res);
});