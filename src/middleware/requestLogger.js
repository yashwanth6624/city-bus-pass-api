const { logAccess } = require('../utils/logger');

// Writes one line per request to logs/access.log when the response finishes
module.exports = (req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    logAccess(new Date().toISOString() + ' ' + req.method + ' ' + req.originalUrl + ' ' + res.statusCode + ' ' + (Date.now() - start) + 'ms');
  });
  next();
};