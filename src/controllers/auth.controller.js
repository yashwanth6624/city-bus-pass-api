const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { success, created } = require('../utils/response');
const { checkString, failIfErrors } = require('../utils/validate');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Public registration always creates a commuter; admin and depot clerk accounts are seeded
exports.register = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const errors = [];
  checkString(b, 'name', errors, { required: true, min: 2, max: 100 });
  checkString(b, 'email', errors, { required: true, min: 5, max: 100 });
  if (typeof b.email === 'string' && !EMAIL_RE.test(b.email.trim())) {
    errors.push('email must be a valid email address');
  }
  checkString(b, 'password', errors, { required: true, min: 8, max: 72 });
  failIfErrors(errors);

  const email = b.email.trim().toLowerCase();
  if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
    throw new ApiError(409, 'Email already registered');
  }

  const hash = await bcrypt.hash(b.password, 10);
  const info = db
    .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(b.name.trim(), email, hash, 'commuter');
  const user = db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(info.lastInsertRowid);
  created(res, user, 'Registered');
});

exports.login = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const errors = [];
  checkString(b, 'email', errors, { required: true, max: 100 });
  checkString(b, 'password', errors, { required: true, max: 72 });
  failIfErrors(errors);

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(b.email.trim().toLowerCase());
  const ok = user && (await bcrypt.compare(b.password, user.password_hash));
  if (!ok) throw new ApiError(401, 'Invalid email or password');

  const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1h'
  });
  success(
    res,
    { token, user: { id: user.id, name: user.name, email: user.email, role: user.role } },
    'Login successful'
  );
});

exports.me = asyncHandler(async (req, res) => {
  success(res, req.user);
});