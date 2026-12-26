const db = require('../config/db');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { success, created, noContent } = require('../utils/response');
const { parseId, checkEnum, checkNumber, failIfErrors } = require('../utils/validate');
const { findRoute } = require('./routes.controller');
const { newPassNumber, writePassFile, removePassFile } = require('../utils/passFile');

const TYPES = ['new', 'renewal'];
const STATUSES = ['pending', 'approved', 'rejected'];
const PASS_DAYS = 30;
const isStaff = (user) => ['admin', 'depot_clerk'].includes(user.role);

const APP_SELECT = `SELECT a.*, u.name AS applicant_name, r.route_number
  FROM pass_applications a
  JOIN users u ON u.id = a.user_id
  JOIN routes r ON r.id = a.route_id`;

const addDays = (dateStr, days) => {
  const d = new Date(dateStr + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

const findApplication = (id, user) => {
  const row = db.prepare(APP_SELECT + ' WHERE a.id = ?').get(id);
  if (!row) throw new ApiError(404, 'Application not found');
  if (!isStaff(user) && row.user_id !== user.id) {
    throw new ApiError(403, 'You can only access your own applications');
  }
  return row;
};

const validateApplication = (b, userId, excludeId = 0) => {
  const errors = [];
  checkNumber(b, 'route_id', errors, { required: true, min: 1, integer: true });
  checkEnum(b, 'type', TYPES, errors);
  failIfErrors(errors);
  findRoute(b.route_id);
  const type = b.type || 'new';
  if (type === 'renewal') {
    const has = db.prepare('SELECT id FROM passes WHERE user_id = ? AND route_id = ? LIMIT 1').get(userId, b.route_id);
    if (!has) throw new ApiError(400, 'A renewal needs an existing pass on this route');
  }
  const pending = db
    .prepare("SELECT id FROM pass_applications WHERE user_id = ? AND route_id = ? AND status = 'pending' AND id != ?")
    .get(userId, b.route_id, excludeId);
  if (pending) throw new ApiError(409, 'You already have a pending application for this route');
  return { routeId: b.route_id, type };
};

exports.createApplication = asyncHandler(async (req, res) => {
  const { routeId, type } = validateApplication(req.body || {}, req.user.id);
  const info = db
    .prepare('INSERT INTO pass_applications (user_id, route_id, type) VALUES (?, ?, ?)')
    .run(req.user.id, routeId, type);
  created(res, findApplication(info.lastInsertRowid, req.user), 'Application submitted');
});

exports.listApplications = asyncHandler(async (req, res) => {
  const where = [];
  const params = [];
  if (!isStaff(req.user)) {
    where.push('a.user_id = ?');
    params.push(req.user.id);
  }
  if (req.query.status !== undefined) {
    if (!STATUSES.includes(req.query.status)) {
      throw new ApiError(400, 'status must be one of: ' + STATUSES.join(', '));
    }
    where.push('a.status = ?');
    params.push(req.query.status);
  }
  const sql = APP_SELECT + (where.length ? ' WHERE ' + where.join(' AND ') : '') + ' ORDER BY a.id DESC';
  success(res, db.prepare(sql).all(...params));
});

exports.getApplication = asyncHandler(async (req, res) => {
  success(res, findApplication(parseId(req.params.id), req.user));
});

exports.updateApplication = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const app = findApplication(id, req.user);
  if (app.status !== 'pending') throw new ApiError(409, 'Only pending applications can be changed');
  const { routeId, type } = validateApplication(req.body || {}, req.user.id, id);
  db.prepare('UPDATE pass_applications SET route_id = ?, type = ? WHERE id = ?').run(routeId, type, id);
  success(res, findApplication(id, req.user), 'Application updated');
});

exports.deleteApplication = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const app = findApplication(id, req.user);
  if (app.status !== 'pending') throw new ApiError(409, 'Only pending applications can be deleted');
  db.prepare('DELETE FROM pass_applications WHERE id = ?').run(id);
  noContent(res);
});

// Approve or reject. Approval issues a pass and writes the pass text file.
exports.reviewApplication = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const b = req.body || {};
  const errors = [];
  checkEnum(b, 'decision', ['approved', 'rejected'], errors, { required: true });
  failIfErrors(errors);

  const app = findApplication(id, req.user);
  if (app.status !== 'pending') throw new ApiError(409, 'Application has already been ' + app.status);

  const markReviewed = db.prepare(
    "UPDATE pass_applications SET status = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP WHERE id = ? AND status = 'pending'"
  );

  if (b.decision === 'rejected') {
    if (markReviewed.run('rejected', req.user.id, id).changes === 0) {
      throw new ApiError(409, 'Application has already been reviewed');
    }
    return success(res, findApplication(id, req.user), 'Application rejected');
  }

  const route = findRoute(app.route_id);
  const holder = db.prepare('SELECT name, email FROM users WHERE id = ?').get(app.user_id);
  const today = new Date().toISOString().slice(0, 10);

  // A renewal starts when the previous pass ends
  let validFrom = today;
  if (app.type === 'renewal') {
    const last = db.prepare('SELECT MAX(valid_until) AS d FROM passes WHERE user_id = ? AND route_id = ?').get(app.user_id, app.route_id).d;
    if (last && last > today) validFrom = last;
  }
  const pass = { pass_number: newPassNumber(), valid_from: validFrom, valid_until: addDays(validFrom, PASS_DAYS) };

  // 1. write the file (async), 2. save to the database in one transaction,
  // 3. if the database step fails, remove the file again
  await writePassFile(pass, holder, route, req.user);
  try {
    db.transaction(() => {
      if (markReviewed.run('approved', req.user.id, id).changes === 0) {
        throw new ApiError(409, 'Application has already been reviewed');
      }
      db.prepare(
        'INSERT INTO passes (pass_number, application_id, user_id, route_id, valid_from, valid_until) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(pass.pass_number, id, app.user_id, app.route_id, pass.valid_from, pass.valid_until);
    })();
  } catch (err) {
    await removePassFile(pass.pass_number);
    throw err;
  }

  const issued = db.prepare('SELECT * FROM passes WHERE pass_number = ?').get(pass.pass_number);
  success(res, { application: findApplication(id, req.user), pass: issued }, 'Application approved, pass issued');
});