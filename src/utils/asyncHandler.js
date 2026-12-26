// Passes any rejected promise to Express so controllers need no try/catch
module.exports = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);