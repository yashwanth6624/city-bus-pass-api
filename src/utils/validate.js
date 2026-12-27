const ApiError = require('./ApiError');

const OBJECT_ID = /^[a-f\d]{24}$/i;

// MongoDB ids are 24 character hex strings
const parseObjectId = (value) => {
  if (typeof value !== 'string' || !OBJECT_ID.test(value)) {
    throw new ApiError(400, 'Id is not valid');
  }
  return value;
};

const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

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

const checkObjectId = (body, field, errors, { required = false } = {}) => {
  const value = body[field];
  if (isEmpty(value)) {
    if (required) errors.push(field + ' is required');
    return;
  }
  if (typeof value !== 'string' || !OBJECT_ID.test(value)) {
    errors.push(field + ' must be a valid id');
  }
};

const failIfErrors = (errors) => {
  if (errors.length) throw new ApiError(400, 'Validation failed', errors);
};

module.exports = {
  parseObjectId,
  parseId: parseObjectId,
  escapeRegex,
  checkString,
  checkEnum,
  checkNumber,
  checkTime,
  checkObjectId,
  failIfErrors
};