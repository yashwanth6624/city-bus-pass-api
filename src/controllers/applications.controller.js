const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { success, created, noContent } = require('../utils/response');
const { parseObjectId, checkEnum, checkObjectId, failIfErrors } = require('../utils/validate');
const { PassApplication, Pass } = require('../models');
const { findRoute } = require('./routes.controller');
const { newPassNumber, writePassFile, removePassFile } = require('../utils/passFile');

const TYPES = ['new', 'renewal'];
const STATUSES = ['pending', 'approved', 'rejected'];
const PASS_DAYS = 30;
const isStaff = (user) => ['admin', 'depot_clerk'].includes(user.role);

const populateApp = (query) => query.populate('user', 'name email').populate('route');

// Keeps the same flat response shape as before
const present = (a) => ({
  id: String(a._id),
  user_id: String(a.user._id),
  applicant_name: a.user.name,
  route_id: String(a.route._id),
  route_number: a.route.route_number,
  type: a.type,
  status: a.status,
  applied_at: a.applied_at,
  reviewed_by: a.reviewed_by ? String(a.reviewed_by) : null,
  reviewed_at: a.reviewed_at
});

const findApplication = async (id, user) => {
  const app = await populateApp(PassApplication.findById(parseObjectId(id)));
  if (!app) throw new ApiError(404, 'Application not found');
  if (!isStaff(user) && String(app.user._id) !== user.id) {
    throw new ApiError(403, 'You can only access your own applications');
  }
  return app;
};

const validateApplication = async (b, userId, excludeId) => {
  const errors = [];
  checkObjectId(b, 'route_id', errors, { required: true });
  checkEnum(b, 'type', TYPES, errors);
  failIfErrors(errors);
  await findRoute(b.route_id);
  const type = b.type || 'new';
  if (type === 'renewal' && !(await Pass.exists({ user: userId, route: b.route_id }))) {
    throw new ApiError(400, 'A renewal needs an existing pass on this route');
  }
  const pending = { user: userId, route: b.route_id, status: 'pending' };
  if (excludeId) pending._id = { $ne: excludeId };
  if (await PassApplication.exists(pending)) {
    throw new ApiError(409, 'You already have a pending application for this route');
  }
  return { routeId: b.route_id, type };
};

const addDays = (date, days) => new Date(date.getTime() + days * 86400000);
const day = (date) => date.toISOString().slice(0, 10);

exports.createApplication = asyncHandler(async (req, res) => {
  const { routeId, type } = await validateApplication(req.body || {}, req.user.id);
  const doc = await PassApplication.create({ user: req.user.id, route: routeId, type });
  created(res, present(await findApplication(String(doc._id), req.user)), 'Application submitted');
});

exports.listApplications = asyncHandler(async (req, res) => {
  const filter = {};
  if (!isStaff(req.user)) filter.user = req.user.id;
  if (req.query.status !== undefined) {
    if (!STATUSES.includes(req.query.status)) {
      throw new ApiError(400, 'status must be one of: ' + STATUSES.join(', '));
    }
    filter.status = req.query.status;
  }
  const apps = await populateApp(PassApplication.find(filter).sort({ _id: -1 }));
  success(res, apps.map(present));
});

exports.getApplication = asyncHandler(async (req, res) => {
  success(res, present(await findApplication(req.params.id, req.user)));
});

exports.updateApplication = asyncHandler(async (req, res) => {
  const app = await findApplication(req.params.id, req.user);
  if (app.status !== 'pending') throw new ApiError(409, 'Only pending applications can be changed');
  const { routeId, type } = await validateApplication(req.body || {}, req.user.id, app._id);
  await PassApplication.updateOne({ _id: app._id }, { route: routeId, type });
  success(res, present(await findApplication(req.params.id, req.user)), 'Application updated');
});

exports.deleteApplication = asyncHandler(async (req, res) => {
  const app = await findApplication(req.params.id, req.user);
  if (app.status !== 'pending') throw new ApiError(409, 'Only pending applications can be deleted');
  await PassApplication.deleteOne({ _id: app._id });
  noContent(res);
});

// Approve or reject. Approval issues a pass and writes the pass text file.
exports.reviewApplication = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const errors = [];
  checkEnum(b, 'decision', ['approved', 'rejected'], errors, { required: true });
  failIfErrors(errors);

  const app = await findApplication(req.params.id, req.user);
  if (app.status !== 'pending') throw new ApiError(409, 'Application has already been ' + app.status);

  // Atomic claim: only one reviewer can move the application out of "pending"
  const claimed = await PassApplication.findOneAndUpdate(
    { _id: app._id, status: 'pending' },
    { status: b.decision, reviewed_by: req.user.id, reviewed_at: new Date() }
  );
  if (!claimed) throw new ApiError(409, 'Application has already been reviewed');

  if (b.decision === 'rejected') {
    return success(res, present(await findApplication(req.params.id, req.user)), 'Application rejected');
  }

  const passNumber = newPassNumber();
  let pass;
  try {
    const today = new Date(day(new Date()) + 'T00:00:00.000Z');
    let validFrom = today;
    if (app.type === 'renewal') {
      const last = await Pass.findOne({ user: app.user._id, route: app.route._id }).sort({ valid_until: -1 });
      if (last && last.valid_until > today) validFrom = last.valid_until;
    }
    const validUntil = addDays(validFrom, PASS_DAYS);

    // 1. write the pass file (async fs promises)  2. save the pass in MongoDB
    await writePassFile(
      { pass_number: passNumber, valid_from: day(validFrom), valid_until: day(validUntil) },
      app.user,
      app.route,
      req.user
    );
    pass = await Pass.create({
      pass_number: passNumber,
      application: app._id,
      user: app.user._id,
      route: app.route._id,
      valid_from: validFrom,
      valid_until: validUntil
    });
  } catch (err) {
    // undo: the application goes back to pending and the file is removed
    await PassApplication.updateOne({ _id: app._id }, { status: 'pending', reviewed_by: null, reviewed_at: null });
    await removePassFile(passNumber);
    throw err;
  }

  success(
    res,
    { application: present(await findApplication(req.params.id, req.user)), pass },
    'Application approved, pass issued'
  );
});