const db = require('../config/db');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { success, noContent } = require('../utils/response');
const { parseId, checkEnum, failIfErrors } = require('../utils/validate');
const { readPassFile, removePassFile } = require('../utils/passFile');

const isStaff = (user) => ['admin', 'depot_clerk'].includes(user.role);

const PASS_SELECT = `SELECT p.*, u.name AS holder_name, r.route_number, r.name AS route_name
  FROM passes p
  JOIN users u ON u.id = p.user_id
  JOIN routes r ON r.id = p.route_id`;

const findPass = (id, user) => {
  const row = db.prepare(PASS_SELECT + ' WHERE p.id = ?').get(id);
  if (!row) throw new ApiError(404, 'Pass not found');
  if (!isStaff(user) && row.user_id !== user.id) throw new ApiError(403, 'You can only access your own passes');
  return row;
};

exports.listPasses = asyncHandler(async (req, res) => {
  const rows = isStaff(req.user)
    ? db.prepare(PASS_SELECT + ' ORDER BY p.id DESC').all()
    : db.prepare(PASS_SELECT + ' WHERE p.user_id = ? ORDER BY p.id DESC').all(req.user.id);
  success(res, rows);
});

exports.getPass = asyncHandler(async (req, res) => {
  success(res, findPass(parseId(req.params.id), req.user));
});

// Reads the pass text file from disk with fs promises
exports.getPassFile = asyncHandler(async (req, res) => {
  const pass = findPass(parseId(req.params.id), req.user);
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
  const id = parseId(req.params.id);
  findPass(id, req.user);
  const b = req.body || {};
  const errors = [];
  checkEnum(b, 'status', ['active', 'expired'], errors, { required: true });
  failIfErrors(errors);
  db.prepare('UPDATE passes SET status = ? WHERE id = ?').run(b.status, id);
  success(res, findPass(id, req.user), 'Pass updated');
});

exports.deletePass = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const pass = findPass(id, req.user);
  db.prepare('DELETE FROM passes WHERE id = ?').run(id);
  await removePassFile(pass.pass_number);
  noContent(res);
});