const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { success, created, noContent } = require('../utils/response');
const { parseObjectId, escapeRegex, checkString, checkEnum, checkNumber, checkTime, failIfErrors } = require('../utils/validate');
const { Route, Stop, RouteStop, Bus, PassApplication } = require('../models');

const BUS_TYPES = ['ordinary', 'express', 'ac'];

const SORTS = {
  route_number: { route_number: 1, _id: 1 },
  length_km: { length_km: 1, _id: 1 },
  '-length_km': { length_km: -1, _id: 1 },
  first_departure: { first_departure: 1, _id: 1 },
  '-first_departure': { first_departure: -1, _id: 1 }
};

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

const findRoute = async (id) => {
  const route = await Route.findById(parseObjectId(id));
  if (!route) throw new ApiError(404, 'Route not found');
  return route;
};

exports.findRoute = findRoute;

const positiveInt = (value, fallback, name, max) => {
  if (value === undefined) return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || (max && n > max)) {
    throw new ApiError(400, name + ' must be a whole number from 1' + (max ? ' to ' + max : ''));
  }
  return n;
};

// Query endpoint (Module 9): search + filters + sort + pagination together
// GET /routes?search=ameer&depot=Hyderabad Depot&bus_type=express&sort=-length_km&page=1&limit=10
exports.listRoutes = asyncHandler(async (req, res) => {
  const q = req.query;
  const filter = {};

  if (q.depot) filter.depot = new RegExp('^' + escapeRegex(String(q.depot).trim()) + '$', 'i');

  if (q.bus_type !== undefined) {
    if (!BUS_TYPES.includes(q.bus_type)) {
      throw new ApiError(400, 'bus_type must be one of: ' + BUS_TYPES.join(', '));
    }
    filter.bus_type = q.bus_type;
  }

  // case-insensitive search on stop name, route name or route number
  if (q.search) {
    const rx = new RegExp(escapeRegex(String(q.search).trim()), 'i');
    const stops = await Stop.find({ name: rx }).select('_id').lean();
    const links = await RouteStop.find({ stop: { $in: stops.map((s) => s._id) } }).select('route').lean();
    filter.$or = [{ route_number: rx }, { name: rx }, { _id: { $in: links.map((l) => l.route) } }];
  }

  const sort = q.sort === undefined ? SORTS.route_number : SORTS[q.sort];
  if (!sort) throw new ApiError(400, 'sort must be one of: ' + Object.keys(SORTS).join(', '));

  const page = positiveInt(q.page, 1, 'page');
  const limit = positiveInt(q.limit, 10, 'limit', 100);

  const [items, total] = await Promise.all([
    Route.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
    Route.countDocuments(filter)
  ]);
  success(res, { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

exports.getRoute = asyncHandler(async (req, res) => {
  success(res, await findRoute(req.params.id));
});

exports.createRoute = asyncHandler(async (req, res) => {
  const b = req.body || {};
  validateRoute(b);
  const route = await Route.create({
    route_number: b.route_number.trim(),
    name: b.name.trim(),
    depot: b.depot.trim(),
    bus_type: b.bus_type,
    length_km: b.length_km,
    first_departure: b.first_departure
  });
  created(res, route, 'Route created');
});

exports.updateRoute = asyncHandler(async (req, res) => {
  const route = await findRoute(req.params.id);
  const b = req.body || {};
  validateRoute(b);
  route.set({
    route_number: b.route_number.trim(),
    name: b.name.trim(),
    depot: b.depot.trim(),
    bus_type: b.bus_type,
    length_km: b.length_km,
    first_departure: b.first_departure
  });
  await route.save();
  success(res, route, 'Route updated');
});

exports.deleteRoute = asyncHandler(async (req, res) => {
  const route = await findRoute(req.params.id);
  if (await PassApplication.exists({ route: route._id })) {
    throw new ApiError(409, 'Route has pass applications and cannot be deleted');
  }
  await RouteStop.deleteMany({ route: route._id });
  await Bus.updateMany({ route: route._id }, { route: null });
  await route.deleteOne();
  noContent(res);
});