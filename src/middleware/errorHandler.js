const { logError } = require('../utils/logger');

// Central error handler: every error ends up here and is logged to logs/error.log
module.exports = (err, req, res, next) => {
  let status = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details;

  if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON body';
  } else if (err.name === 'ValidationError' && err.errors) {
    status = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => e.message);
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid value for ' + err.path;
  } else if (err.code === 11000) {
    status = 409;
    message = 'Duplicate value';
  }

  logError(
    new Date().toISOString() + ' ' + status + ' ' + req.method + ' ' + req.originalUrl + ' - ' + err.message +
      (status >= 500 && err.stack ? '\n' + err.stack : '')
  );

  if (status >= 500) {
    console.error(err);
    message = 'Internal server error';
  }

  const body = { success: false, message };
  if (details) body.details = details;
  res.status(status).json(body);
};