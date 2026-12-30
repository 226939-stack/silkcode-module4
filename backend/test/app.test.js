const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/app');

test('health, CORS and error responses', async t => {
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await require('node:events').once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port;
  const health = await fetch(url + '/api/health');
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: 'OK' });
  assert.equal(health.headers.get('access-control-allow-origin'),
    process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.split(',')[0].trim() : '*');
  assert.equal((await fetch(url + '/missing')).status, 404);
  const bad = await fetch(url + '/api', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{'
  });
  assert.equal(bad.status, 400);
  assert.deepEqual(await bad.json(), { error: 'Invalid JSON' });
});
