const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/app');

const startServer = () => new Promise((resolve) => {
  const server = app.listen(0, '127.0.0.1', () => resolve(server));
});

test('health endpoint reports that the API is running', async (t) => {
  const server = await startServer();
  t.after(() => server.close());

  const { port } = server.address();
  const response = await fetch(`http://127.0.0.1:${port}/health`);
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.deepEqual(body, {
    success: true,
    message: 'City Bus Pass API is running'
  });
});

test('unknown routes return a not-found response', async (t) => {
  const server = await startServer();
  t.after(() => server.close());

  const { port } = server.address();
  const response = await fetch(`http://127.0.0.1:${port}/does-not-exist`);
  const body = await response.json();

  assert.equal(response.status, 404);
  assert.deepEqual(body, {
    success: false,
    message: 'Route not found'
  });
});
