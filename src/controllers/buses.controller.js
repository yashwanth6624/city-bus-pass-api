const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { success, created, noContent } = require('../utils/response');
const { parseObjectId, checkString, checkEnum, checkNumber, checkObjectId, failIfErrors } = require('../utils/validate');
const { Bus } = require('../models');
const { findRoute } = require('./routes.controller');

const BUS_TYPES = ['ordinary', 'express', 'ac'];

const findBus = async (id) => {
  const bus = await Bus.findById(parseObjectId(id)).populate('route', 'route_number name');
  if (!bus) throw new ApiError(404, 'Bus not found');
  return bus;
};

// Validates the body and returns the route id to store (or null)
const validateBus = async (b) => {
  const errors = [];
  checkString(b, 'registration_no', errors, { required: true, min: 3, max: 20 });
  checkEnum(b, 'bus_type', BUS_TYPES, errors, { required: true });
  checkNumber(b, 'capacity', errors, { required: true, min: 1, max: 200, integer: true });
  checkObjectId(b, 'route_id', errors);
  failIfErrors(errors);

  if (b.route_id === undefined || b.route_id === null || b.route_id === '') return null;
  await findRoute(b.route_id);
  return b.route_id;
};

exports.listBuses = asyncHandler(async (req, res) => {
  success(res, await Bus.find().sort({ registration_no: 1 }).populate('route', 'route_number name'));
});

exports.getBus = asyncHandler(async (req, res) => {
  success(res, await findBus(req.params.id));
});

exports.createBus = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const routeId = await validateBus(b);
  const bus = await Bus.create({
    registration_no: b.registration_no.trim(),
    bus_type: b.bus_type,
    capacity: b.capacity,
    route: routeId
  });
  created(res, await findBus(String(bus._id)), 'Bus created');
});

exports.updateBus = asyncHandler(async (req, res) => {
  const bus = await findBus(req.params.id);
  const b = req.body || {};
  const routeId = await validateBus(b);
  bus.registration_no = b.registration_no.trim();
  bus.bus_type = b.bus_type;
  bus.capacity = b.capacity;
  bus.route = routeId;
  await bus.save();
  success(res, await findBus(String(bus._id)), 'Bus updated');
});

exports.deleteBus = asyncHandler(async (req, res) => {
  const bus = await findBus(req.params.id);
  await bus.deleteOne();
  noContent(res);
});