const db = require('../config/db');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { success, created, noContent } = require('../utils/response');
const { parseId, checkNumber, checkTime, failIfErrors } = require('../utils/validate');
const { findRoute } = require('./routes.controller');

// JOIN 1: a route with its stops in order (route_stops JOIN stops)
exports.listRouteStops = asyncHandler(async (req, res) => {
  const routeId = parseId(req.params.routeId);
  const route = findRoute(routeId);
  const stops = db
    .prepare(
      `SELECT rs.stop_order, rs.arrival_time, s.id AS stop_id, s.name AS stop_name, s.area
       FROM route_stops rs
       JOIN stops s ON s.id = rs.stop_id
       WHERE rs.route_id = ?
       ORDER BY rs.stop_order`
    )
    .all(routeId);
  success(res, { route, stops });
});

// JOIN 2: all routes that pass through a stop (route_stops JOIN routes)
exports.listRoutesForStop = asyncHandler(async (req, res) => {
  const stopId = parseId(req.params.stopId);
  const stop = db.prepare('SELECT * FROM stops WHERE id = ?').get(stopId);
  if (!stop) throw new ApiError(404, 'Stop not found');
  const routes = db
    .prepare(
      `SELECT r.id AS route_id, r.route_number, r.name, r.depot, r.bus_type, rs.stop_order, rs.arrival_time
       FROM route_stops rs
       JOIN routes r ON r.id = rs.route_id
       WHERE rs.stop_id = ?
       ORDER BY r.route_number`
    )
    .all(stopId);
  success(res, { stop, routes });
});

exports.addRouteStop = asyncHandler(async (req, res) => {
  const routeId = parseId(req.params.routeId);
  findRoute(routeId);
  const b = req.body || {};
  const errors = [];
  checkNumber(b, 'stop_id', errors, { required: true, min: 1, integer: true });
  checkNumber(b, 'stop_order', errors, { required: true, min: 1, integer: true });
  checkTime(b, 'arrival_time', errors);
  failIfErrors(errors);

  const stop = db.prepare('SELECT id FROM stops WHERE id = ?').get(b.stop_id);
  if (!stop) throw new ApiError(404, 'Stop not found');

  const info = db
    .prepare('INSERT INTO route_stops (route_id, stop_id, stop_order, arrival_time) VALUES (?, ?, ?, ?)')
    .run(routeId, b.stop_id, b.stop_order, b.arrival_time || null);

  const row = db
    .prepare(
      `SELECT rs.stop_order, rs.arrival_time, s.id AS stop_id, s.name AS stop_name, s.area
       FROM route_stops rs
       JOIN stops s ON s.id = rs.stop_id
       WHERE rs.id = ?`
    )
    .get(info.lastInsertRowid);
  created(res, row, 'Stop added to route');
});

exports.removeRouteStop = asyncHandler(async (req, res) => {
  const routeId = parseId(req.params.routeId);
  const stopId = parseId(req.params.stopId);
  findRoute(routeId);
  const result = db
    .prepare('DELETE FROM route_stops WHERE route_id = ? AND stop_id = ?')
    .run(routeId, stopId);
  if (result.changes === 0) throw new ApiError(404, 'This stop is not on the route');
  noContent(res);
});