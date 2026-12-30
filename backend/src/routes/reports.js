const router = require('express').Router();
const pool = require('../db');

function isValidMonth(month) {
  return /^\d{4}-\d{2}$/.test(month || '');
}

function shiftMonth(month, delta) {
  const [year, mon] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, mon - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

// GET /api/v1/reports/trend?end_month=YYYY-MM&months=6
router.get('/trend', async (req, res, next) => {
  try {
    const now = new Date();
    const current = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const endMonth = req.query.end_month || current;
    if (!isValidMonth(endMonth)) {
      return res.status(400).json({ error: 'end_month must be YYYY-MM' });
    }
    const count = Math.min(Math.max(Number.parseInt(req.query.months, 10) || 6, 1), 24);
    const months = Array.from({ length: count }, (_, i) => shiftMonth(endMonth, i - count + 1));
    const startMonth = months[0];

    const [rows] = await pool.query(
      `SELECT DATE_FORMAT(transaction_date, '%Y-%m') AS month,
              COUNT(*) AS expense_count,
              COALESCE(SUM(amount), 0) AS total_amount
       FROM expenses
       WHERE DATE_FORMAT(transaction_date, '%Y-%m') BETWEEN ? AND ?
       GROUP BY month`,
      [startMonth, endMonth]
    );
    const byMonth = new Map(rows.map(r => [r.month, r]));
    const data = months.map(m => {
      const row = byMonth.get(m);
      return {
        month: m,
        expense_count: Number(row?.expense_count || 0),
        total_amount: Number(row?.total_amount || 0).toFixed(2)
      };
    });

    res.json({ end_month: endMonth, currency: 'MYR', months, data });
  } catch (err) {
    next(err);
  }
});

router.get('/monthly', async (req, res, next) => {
  try {
    const { month } = req.query;
    if (!isValidMonth(month)) {
      return res.status(400).json({ error: 'month is required as YYYY-MM' });
    }

    const [[summary]] = await pool.query(
      `SELECT COUNT(*) AS expense_count,
              COALESCE(SUM(amount), 0) AS total_amount,
              COALESCE(SUM(amount_paid), 0) AS total_paid
       FROM expenses
       WHERE DATE_FORMAT(transaction_date, '%Y-%m') = ?`,
      [month]
    );

    const [byStatus] = await pool.query(
      `SELECT payment_status,
              COUNT(*) AS expense_count,
              COALESCE(SUM(amount), 0) AS total_amount
       FROM expenses
       WHERE DATE_FORMAT(transaction_date, '%Y-%m') = ?
       GROUP BY payment_status
       ORDER BY payment_status`,
      [month]
    );

    const total = Number(summary.total_amount || 0);
    const paid = Number(summary.total_paid || 0);
    const outstanding = Math.max(total - paid, 0);

    res.json({
      month,
      currency: 'MYR',
      expense_count: Number(summary.expense_count || 0),
      total_amount: total.toFixed(2),
      total_paid: paid.toFixed(2),
      total_outstanding: outstanding.toFixed(2),
      by_payment_status: byStatus.map((r) => ({
        payment_status: r.payment_status,
        expense_count: Number(r.expense_count),
        total_amount: Number(r.total_amount).toFixed(2)
      }))
    });
  } catch (err) {
    next(err);
  }
});

router.get('/by-category', async (req, res, next) => {
  try {
    const { month } = req.query;
    if (!isValidMonth(month)) {
      return res.status(400).json({ error: 'month is required as YYYY-MM' });
    }

    const [rows] = await pool.query(
      `SELECT ec.id AS category_id,
              ec.name AS category_name,
              COUNT(e.id) AS expense_count,
              COALESCE(SUM(e.amount), 0) AS total_amount
       FROM expenses e
       JOIN expense_categories ec ON ec.id = e.category_id
       WHERE DATE_FORMAT(e.transaction_date, '%Y-%m') = ?
       GROUP BY ec.id, ec.name
       ORDER BY total_amount DESC`,
      [month]
    );

    res.json({
      month,
      currency: 'MYR',
      data: rows.map((r) => ({
        category_id: r.category_id,
        category_name: r.category_name,
        expense_count: Number(r.expense_count),
        total_amount: Number(r.total_amount).toFixed(2)
      }))
    });
  } catch (err) {
    next(err);
  }
});

router.get('/by-cost-center', async (req, res, next) => {
  try {
    const { month } = req.query;
    if (!isValidMonth(month)) {
      return res.status(400).json({ error: 'month is required as YYYY-MM' });
    }

    const [rows] = await pool.query(
      `SELECT cc.id AS cost_center_id,
              cc.name AS cost_center_name,
              COUNT(e.id) AS expense_count,
              COALESCE(SUM(e.amount), 0) AS total_amount
       FROM expenses e
       JOIN cost_centers cc ON cc.id = e.cost_center_id
       WHERE DATE_FORMAT(e.transaction_date, '%Y-%m') = ?
       GROUP BY cc.id, cc.name
       ORDER BY total_amount DESC`,
      [month]
    );

    res.json({
      month,
      currency: 'MYR',
      data: rows.map((r) => ({
        cost_center_id: r.cost_center_id,
        cost_center_name: r.cost_center_name,
        expense_count: Number(r.expense_count),
        total_amount: Number(r.total_amount).toFixed(2)
      }))
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;