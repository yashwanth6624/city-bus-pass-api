const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { success, created, noContent } = require('../utils/response');
const { parseObjectId, checkString, failIfErrors } = require('../utils/validate');
const { Stop, RouteStop } = require('../models');

const validateStop = (body) => {
  const errors = [];
  checkString(body, 'name', errors, { required: true, min: 2, max: 100 });
  checkString(body, 'area', errors, { max: 100 });
  failIfErrors(errors);
};

const findStop = async (id) => {
  const stop = await Stop.findById(parseObjectId(id));
  if (!stop) throw new ApiError(404, 'Stop not found');
  return stop;
};

exports.listStops = asyncHandler(async (req, res) => {
  success(res, await Stop.find().sort({ name: 1 }));
});

exports.getStop = asyncHandler(async (req, res) => {
  success(res, await findStop(req.params.id));
});

exports.createStop = asyncHandler(async (req, res) => {
  const b = req.body || {};
  validateStop(b);
  const stop = await Stop.create({ name: b.name.trim(), area: b.area ? b.area.trim() : undefined });
  created(res, stop, 'Stop created');
});

exports.updateStop = asyncHandler(async (req, res) => {
  const stop = await findStop(req.params.id);
  const b = req.body || {};
  validateStop(b);
  stop.name = b.name.trim();
  stop.area = b.area ? b.area.trim() : undefined;
  await stop.save();
  success(res, stop, 'Stop updated');
});

exports.deleteStop = asyncHandler(async (req, res) => {
  const stop = await findStop(req.params.id);
  if (await RouteStop.exists({ stop: stop._id })) {
    throw new ApiError(409, 'Stop is used by a route and cannot be deleted');
  }
  await stop.deleteOne();
  noContent(res);
});