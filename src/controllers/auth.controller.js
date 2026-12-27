const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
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
  if (await User.exists({ email })) throw new ApiError(409, 'Email already registered');

  const password_hash = await bcrypt.hash(b.password, 10);
  const user = await User.create({ name: b.name.trim(), email, password_hash, role: 'commuter' });
  created(res, user, 'Registered');
});

exports.login = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const errors = [];
  checkString(b, 'email', errors, { required: true, max: 100 });
  checkString(b, 'password', errors, { required: true, max: 72 });
  failIfErrors(errors);

  const user = await User.findOne({ email: b.email.trim().toLowerCase() });
  const ok = user && (await bcrypt.compare(b.password, user.password_hash));
  if (!ok) throw new ApiError(401, 'Invalid email or password');

  const token = jwt.sign({ id: String(user._id), role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1h'
  });
  success(
    res,
    { token, user: { id: String(user._id), name: user.name, email: user.email, role: user.role } },
    'Login successful'
  );
});

exports.me = asyncHandler(async (req, res) => {
  success(res, req.user);
});