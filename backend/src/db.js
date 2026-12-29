require('dotenv').config({ quiet: true });
const mysql = require('mysql2/promise');

module.exports = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  database: process.env.DB_NAME || 'silkcode_module4',
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  dateStrings: true,
  connectionLimit: 10,
  connectTimeout: 5000
});
