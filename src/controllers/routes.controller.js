const db = require('../config/db');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { success, created, noContent } = require('../utils/response');
const { parseId, checkString, checkEnum, checkNumber, checkTime, failIfErrors } = require('../utils/validate');

const BUS_TYPES = ['ordinary', 'express', 'ac'];

const validateRoute = (body) => {
  const errors = [];
  checkString(body, 'route_number', errors, { required: true, min: 1, max: 20 });
  checkString(body, 'name', errors, { required: true, min: 2, max: 100 });
  checkString(body, 'depot', errors, { required: true, min: 2, max: 100 });
  checkEnum(body, 'bus_type', BUS_TYPES, errors, { required: true });
  checkNumber(body, 'length_km', errors, { required: true, min: 0.1 });
  checkTime(body, 'first_departure', errors, { required: true });
  failIfErrors(errors);
};

const findRoute = (id) => {
  const route = db.prepare('SELECT * FROM routes WHERE id = ?').get(id);
  if (!route) throw new ApiError(404, 'Route not found');
  return route;
};

exports.findRoute = findRoute;

exports.listRoutes = asyncHandler(async (req, res) => {
  const routes = db.prepare('SELECT * FROM routes ORDER BY route_number').all();
  success(res, routes);
});

exports.getRoute = asyncHandler(async (req, res) => {
  success(res, findRoute(parseId(req.params.id)));
});

exports.createRoute = asyncHandler(async (req, res) => {
  const b = req.body || {};
  validateRoute(b);
  const info = db
    .prepare(
      'INSERT INTO routes (route_number, name, depot, bus_type, length_km, first_departure) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(b.route_number.trim(), b.name.trim(), b.depot.trim(), b.bus_type, b.length_km, b.first_departure);
  created(res, findRoute(info.lastInsertRowid), 'Route created');
});

exports.updateRoute = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  findRoute(id);
  const b = req.body || {};
  validateRoute(b);
  db.prepare(
    'UPDATE routes SET route_number = ?, name = ?, depot = ?, bus_type = ?, length_km = ?, first_departure = ? WHERE id = ?'
  ).run(b.route_number.trim(), b.name.trim(), b.depot.trim(), b.bus_type, b.length_km, b.first_departure, id);
  success(res, findRoute(id), 'Route updated');
});

exports.deleteRoute = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  findRoute(id);
  const used = db.prepare('SELECT COUNT(*) AS n FROM pass_applications WHERE route_id = ?').get(id).n;
  if (used > 0) throw new ApiError(409, 'Route has pass applications and cannot be deleted');
  db.prepare('DELETE FROM routes WHERE id = ?').run(id);
  noContent(res);
});