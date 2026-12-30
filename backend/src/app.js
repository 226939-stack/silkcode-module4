require('dotenv').config({ quiet: true });
const express = require('express');
const app = express();

const corsOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);
const allowAll = corsOrigins.includes('*');

app.use(require('helmet')());
app.use(require('cors')({
  origin(origin, callback) {
    if (!origin) {
      callback(null, corsOrigins[0]);
    } else if (allowAll || corsOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(null, false);
    }
  }
}));
app.use(require('morgan')('dev'));
app.use(express.json());

app.use('/api/v1', require('./routes/meta'));
app.use(require('./routes/uploads'));

app.use('/api/health', require('./routes/health'));

app.use('/api/v1/expenses', require('./routes/expenses'));
app.use('/api/v1/budgets', require('./routes/budgets'));
app.use('/api/v1/approvals', require('./routes/approvals'));
app.use('/api/v1/reminders', require('./routes/payments'));
app.use('/api/v1/reports', require('./routes/reports'));
app.use('/api/v1/export', require('./routes/exports'));

app.use('/api/v1', require('./routes/allocations'));

app.use((req, res) => res.status(404).json({ error: 'Not found' }));
app.use(require('./middleware/error'));

module.exports = app;
