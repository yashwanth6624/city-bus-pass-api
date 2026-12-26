// Central error handler: every error ends up here
module.exports = (err, req, res, next) => {
  let status = err.statusCode || 500;
  let message = err.message || 'Internal server error';

  if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON body';
  } else if (err.code && String(err.code).startsWith('SQLITE_CONSTRAINT')) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE' || err.code === 'SQLITE_CONSTRAINT_PRIMARYKEY') {
      status = 409;
      message = 'Duplicate value';
    } else {
      status = 400;
      message = 'Constraint failed: a related record is missing or a value is not allowed';
    }
  }

  if (status >= 500) {
    console.error(err);
    message = 'Internal server error';
  }

  const body = { success: false, message };
  if (err.details) body.details = err.details;
  res.status(status).json(body);
};