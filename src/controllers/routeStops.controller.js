const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { success, created, noContent } = require('../utils/response');
const { parseObjectId, checkNumber, checkTime, checkObjectId, failIfErrors } = require('../utils/validate');
const { Stop, RouteStop } = require('../models');
const { findRoute } = require('./routes.controller');

// Reference lookup 1: a route with its stops in order (RouteStop populated with Stop)
exports.listRouteStops = asyncHandler(async (req, res) => {
  const route = await findRoute(req.params.routeId);
  const links = await RouteStop.find({ route: route._id }).sort({ stop_order: 1 }).populate('stop');
  const stops = links
    .filter((l) => l.stop)
    .map((l) => ({
      stop_order: l.stop_order,
      arrival_time: l.arrival_time || null,
      stop_id: String(l.stop._id),
      stop_name: l.stop.name,
      area: l.stop.area || null
    }));
  success(res, { route, stops });
});

// Reference lookup 2: all routes that pass through a stop (RouteStop populated with Route)
exports.listRoutesForStop = asyncHandler(async (req, res) => {
  const stop = await Stop.findById(parseObjectId(req.params.stopId));
  if (!stop) throw new ApiError(404, 'Stop not found');
  const links = await RouteStop.find({ stop: stop._id }).populate('route');
  const routes = links
    .filter((l) => l.route)
    .map((l) => ({
      route_id: String(l.route._id),
      route_number: l.route.route_number,
      name: l.route.name,
      depot: l.route.depot,
      bus_type: l.route.bus_type,
      stop_order: l.stop_order,
      arrival_time: l.arrival_time || null
    }))
    .sort((a, b) => a.route_number.localeCompare(b.route_number));
  success(res, { stop, routes });
});

exports.addRouteStop = asyncHandler(async (req, res) => {
  const route = await findRoute(req.params.routeId);
  const b = req.body || {};
  const errors = [];
  checkObjectId(b, 'stop_id', errors, { required: true });
  checkNumber(b, 'stop_order', errors, { required: true, min: 1, integer: true });
  checkTime(b, 'arrival_time', errors);
  failIfErrors(errors);

  const stop = await Stop.findById(b.stop_id);
  if (!stop) throw new ApiError(404, 'Stop not found');

  const link = await RouteStop.create({
    route: route._id,
    stop: stop._id,
    stop_order: b.stop_order,
    arrival_time: b.arrival_time || undefined
  });
  created(
    res,
    {
      stop_order: link.stop_order,
      arrival_time: link.arrival_time || null,
      stop_id: String(stop._id),
      stop_name: stop.name,
      area: stop.area || null
    },
    'Stop added to route'
  );
});

exports.removeRouteStop = asyncHandler(async (req, res) => {
  const route = await findRoute(req.params.routeId);
  const stopId = parseObjectId(req.params.stopId);
  const result = await RouteStop.deleteOne({ route: route._id, stop: stopId });
  if (result.deletedCount === 0) throw new ApiError(404, 'This stop is not on the route');
  noContent(res);
});