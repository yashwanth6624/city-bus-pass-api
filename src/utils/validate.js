const ApiError = require('./ApiError');

const parseId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw new ApiError(400, 'Id must be a positive whole number');
  }
  return id;
};

const isEmpty = (value) => value === undefined || value === null || value === '';

const checkString = (body, field, errors, { required = false, min = 1, max = 100 } = {}) => {
  const value = body[field];
  if (isEmpty(value)) {
    if (required) errors.push(field + ' is required');
    return;
  }
  if (typeof value !== 'string') {
    errors.push(field + ' must be text');
    return;
  }
  const length = value.trim().length;
  if (length < min || length > max) {
    errors.push(field + ' must be ' + min + ' to ' + max + ' characters');
  }
};

const checkEnum = (body, field, allowed, errors, { required = false } = {}) => {
  const value = body[field];
  if (isEmpty(value)) {
    if (required) errors.push(field + ' is required');
    return;
  }
  if (!allowed.includes(value)) {
    errors.push(field + ' must be one of: ' + allowed.join(', '));
  }
};

const checkNumber = (body, field, errors, { required = false, min, max, integer = false } = {}) => {
  const value = body[field];
  if (isEmpty(value)) {
    if (required) errors.push(field + ' is required');
    return;
  }
  if (typeof value !== 'number' || Number.isNaN(value)) {
    errors.push(field + ' must be a number');
    return;
  }
  if (integer && !Number.isInteger(value)) errors.push(field + ' must be a whole number');
  if (min !== undefined && value < min) errors.push(field + ' must be at least ' + min);
  if (max !== undefined && value > max) errors.push(field + ' must be at most ' + max);
};

const checkTime = (body, field, errors, { required = false } = {}) => {
  const value = body[field];
  if (isEmpty(value)) {
    if (required) errors.push(field + ' is required');
    return;
  }
  if (typeof value !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
    errors.push(field + ' must be a time in HH:MM format (24 hour)');
  }
};

const failIfErrors = (errors) => {
  if (errors.length) throw new ApiError(400, 'Validation failed', errors);
};

module.exports = { parseId, checkString, checkEnum, checkNumber, checkTime, failIfErrors };