// One JSON shape for every successful response
const success = (res, data, message = 'OK', status = 200) =>
  res.status(status).json({ success: true, message, data });

const created = (res, data, message = 'Created') =>
  success(res, data, message, 201);

// 204 must have no body
const noContent = (res) => res.status(204).send();

module.exports = { success, created, noContent };