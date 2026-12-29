const pool = require('./db');

async function check() {
  if (!process.env.DB_USER) throw new Error('Set DB_USER in backend/.env first');
  await pool.query('SELECT 1');
  console.log('Database connection OK');
}
check().catch(err => {
  console.error(err.code || err.message);
  process.exitCode = 1;
}).finally(() => pool.end());
