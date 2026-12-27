const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { success, noContent } = require('../utils/response');
const { parseObjectId, checkEnum, failIfErrors } = require('../utils/validate');
const { Pass } = require('../models');
const { readPassFile, removePassFile } = require('../utils/passFile');

const isStaff = (user) => ['admin', 'depot_clerk'].includes(user.role);
const day = (date) => date.toISOString().slice(0, 10);

const populatePass = (query) => query.populate('user', 'name').populate('route', 'route_number name');

const present = (p) => ({
  id: String(p._id),
  pass_number: p.pass_number,
  application_id: String(p.application),
  user_id: String(p.user._id),
  holder_name: p.user.name,
  route_id: String(p.route._id),
  route_number: p.route.route_number,
  route_name: p.route.name,
  valid_from: day(p.valid_from),
  valid_until: day(p.valid_until),
  status: p.status
});

const findPass = async (id, user) => {
  const pass = await populatePass(Pass.findById(parseObjectId(id)));
  if (!pass) throw new ApiError(404, 'Pass not found');
  if (!isStaff(user) && String(pass.user._id) !== user.id) {
    throw new ApiError(403, 'You can only access your own passes');
  }
  return pass;
};

exports.listPasses = asyncHandler(async (req, res) => {
  const filter = isStaff(req.user) ? {} : { user: req.user.id };
  const passes = await populatePass(Pass.find(filter).sort({ _id: -1 }));
  success(res, passes.map(present));
});

exports.getPass = asyncHandler(async (req, res) => {
  success(res, present(await findPass(req.params.id, req.user)));
});

// Reads the pass text file from disk with fs promises
exports.getPassFile = asyncHandler(async (req, res) => {
  const pass = await findPass(req.params.id, req.user);
  let text;
  try {
    text = await readPassFile(pass.pass_number);
  } catch (err) {
    if (err.code === 'ENOENT') throw new ApiError(404, 'Pass file not found');
    throw err;
  }
  res.type('text/plain').send(text);
});

exports.updatePassStatus = asyncHandler(async (req, res) => {
  const pass = await findPass(req.params.id, req.user);
  const b = req.body || {};
  const errors = [];
  checkEnum(b, 'status', ['active', 'expired'], errors, { required: true });
  failIfErrors(errors);
  await Pass.updateOne({ _id: pass._id }, { status: b.status });
  success(res, present(await findPass(req.params.id, req.user)), 'Pass updated');
});

exports.deletePass = asyncHandler(async (req, res) => {
  const pass = await findPass(req.params.id, req.user);
  await Pass.deleteOne({ _id: pass._id });
  await removePassFile(pass.pass_number);
  noContent(res);
});