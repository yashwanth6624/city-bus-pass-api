const ApiError = require('./ApiError');

const parseId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw new ApiError(400, 'Id must be a positive whole number');
  }
  return id;
};

const checkString = (body, field, errors, { required = false, min = 1, max = 100 } = {}) => {
  const value = body[field];
  if (value === undefined || value === null || value === '') {
    if (required) errors.push(`${field} is required`);
    return;
  }
  if (typeof value !== 'string') {
    errors.push(`${field} must be text`);
    return;
  }
  const length = value.trim().length;
  if (length < min || length > max) {
    errors.push(`${field} must be ${min} to ${max} characters`);
  }
};

const failIfErrors = (errors) => {
  if (errors.length) throw new ApiError(400, 'Validation failed', errors);
};

module.exports = { parseId, checkString, failIfErrors };