const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');

test('metadata and receipts on isolated MySQL temporary tables', {
  skip: process.env.TEST_MYSQL !== '1'
}, async t => {
  const db = require('../src/db');
  t.after(() => db.end());
  const conn = await db.getConnection();
  t.after(() => conn.destroy());
  // All route queries must stay in this session to see the temporary tables.
  for (const table of ['expenses', 'expense_attachments', 'cost_centers', 'expense_categories', 'users']) {
    await conn.query('CREATE TEMPORARY TABLE silk_test_copy LIKE ??', [table]);
    await conn.query('ALTER TABLE silk_test_copy RENAME TO ??', [table]);
  }
  await conn.query("INSERT INTO users (name) VALUES ('Test')");
  await conn.query('INSERT INTO expenses (id, transaction_date, category_id, cost_center_id, amount) VALUES (1, CURDATE(), 1, 1, 10)');
  t.mock.method(db, 'query', conn.query.bind(conn));
  t.mock.method(db, 'execute', conn.execute.bind(conn));
  t.mock.method(db, 'getConnection', async () => conn);
  t.mock.method(conn, 'release', () => {});
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'silkcode-test-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  process.env.UPLOAD_DIR = dir;
  const server = require('../src/app').listen(0, '127.0.0.1');
  await require('node:events').once(server, 'listening');
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port;
  async function request(url, status, options) {
    const r = await fetch(base + url, options);
    assert.equal(r.status, status, url);
    return r.headers.get('content-type')?.includes('application/json')
      ? r.json() : Buffer.from(await r.arrayBuffer());
  }
  const post = body => ({
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  const api = '/api/v1/';
  assert.equal((await request(api + 'users', 200))[0].role, 'Staff');
  for (const [route, data] of [
    ['cost-centers', { name: 'Kitchen', description: null }],
    ['expense-categories', { name: 'Water', parent_group: 'Utilities' }]
  ]) {
    const row = await request(api + route, 201, post(data));
    assert.deepEqual(await request(api + route, 200), [row]);
    await request(api + route, 400, post(data));
    await request(api + route, 400, post({ name: ' ' }));
  }
  await request(api + 'expense-categories', 400, post({ name: 'Other', parent_group: 'Bad' }));
  const url = api + 'expenses/1/receipt';
  function upload(bytes, name = 'test.pdf', type = 'application/pdf', field = 'receipt') {
    const body = new FormData();
    body.append(field, new Blob([bytes], { type }), name);
    return { method: 'POST', body };
  }
  const pdf = Buffer.from('%PDF-1.4\n%%EOF');
  await request(url, 404);
  await request(api + 'expenses/0/receipt', 400);
  await request(api + 'expenses/2/receipt', 404, upload(pdf));
  await request(url, 400, upload('plain text'));
  await request(url, 400, upload(pdf, 'x.exe'));
  await request(url, 400, upload(pdf, 'x.pdf', 'image/jpeg'));
  await request(url, 400, upload(pdf, 'x.pdf', 'application/pdf', 'other'));
  const boundary = Buffer.alloc(5 * 1024 * 1024);
  pdf.copy(boundary);
  await request(url, 400, upload(Buffer.concat([boundary, Buffer.alloc(1)])));
  assert.deepEqual(await fs.readdir(dir), []);
  for (const [bytes, name, mime] of [
    [boundary, 'max.pdf', 'application/pdf'],
    [Buffer.from('ffd8ffffd9', 'hex'), 'test.JPG', 'image/jpeg'],
    [Buffer.from('89504e470d0a1a0a', 'hex'), 'test.png', 'image/png']
  ]) {
    const result = await request(url, 200, upload(bytes, name, mime));
    assert.deepEqual(await request(result.receipt_url, 200), bytes);
    assert.deepEqual(await request(url, 200), bytes);
  }
  const before = await fs.readdir(dir);
  const execute = conn.execute.bind(conn);
  t.mock.method(conn, 'execute', (sql, args) => {
    if (sql.startsWith('UPDATE expenses')) throw new Error('Simulated update failure');
    return execute(sql, args);
  });
  await request(url, 500, upload(pdf));
  assert.deepEqual(await fs.readdir(dir), before);
  assert.equal((await conn.query('SELECT COUNT(*) AS n FROM expense_attachments'))[0][0].n, 3);
});
