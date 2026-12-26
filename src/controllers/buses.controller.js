const db = require('../config/db');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { success, created, noContent } = require('../utils/response');
const { parseId, checkString, checkEnum, checkNumber, failIfErrors } = require('../utils/validate');
const { findRoute } = require('./routes.controller');

const BUS_TYPES = ['ordinary', 'express', 'ac'];

const findBus = (id) => {
  const bus = db
    .prepare('SELECT b.*, r.route_number FROM buses b LEFT JOIN routes r ON r.id = b.route_id WHERE b.id = ?')
    .get(id);
  if (!bus) throw new ApiError(404, 'Bus not found');
  return bus;
};

// Validates the body and returns the route id to store (or null)
const validateBus = (b) => {
  const errors = [];
  checkString(b, 'registration_no', errors, { required: true, min: 3, max: 20 });
  checkEnum(b, 'bus_type', BUS_TYPES, errors, { required: true });
  checkNumber(b, 'capacity', errors, { required: true, min: 1, max: 200, integer: true });
  checkNumber(b, 'route_id', errors, { min: 1, integer: true });
  failIfErrors(errors);

  const empty = b.route_id === undefined || b.route_id === null || b.route_id === '';
  if (empty) return null;
  findRoute(b.route_id);
  return b.route_id;
};

exports.listBuses = asyncHandler(async (req, res) => {
  const buses = db
    .prepare('SELECT b.*, r.route_number FROM buses b LEFT JOIN routes r ON r.id = b.route_id ORDER BY b.registration_no')
    .all();
  success(res, buses);
});

exports.getBus = asyncHandler(async (req, res) => {
  success(res, findBus(parseId(req.params.id)));
});

exports.createBus = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const routeId = validateBus(b);
  const info = db
    .prepare('INSERT INTO buses (registration_no, bus_type, capacity, route_id) VALUES (?, ?, ?, ?)')
    .run(b.registration_no.trim().toUpperCase(), b.bus_type, b.capacity, routeId);
  created(res, findBus(info.lastInsertRowid), 'Bus created');
});

exports.updateBus = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  findBus(id);
  const b = req.body || {};
  const routeId = validateBus(b);
  db.prepare('UPDATE buses SET registration_no = ?, bus_type = ?, capacity = ?, route_id = ? WHERE id = ?').run(
    b.registration_no.trim().toUpperCase(),
    b.bus_type,
    b.capacity,
    routeId,
    id
  );
  success(res, findBus(id), 'Bus updated');
});

exports.deleteBus = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  findBus(id);
  db.prepare('DELETE FROM buses WHERE id = ?').run(id);
  noContent(res);
});