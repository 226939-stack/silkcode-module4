const router = require('express').Router();
const pool = require('../db');

function isValidMonth(month) {
  return /^\d{4}-\d{2}$/.test(month || '');
}

// GET /api/v1/budgets/summary?month=YYYY-MM
router.get('/summary', async (req, res, next) => {
  try {
    const { month } = req.query;
    if (!isValidMonth(month)) {
      return res.status(400).json({ error: 'month is required as YYYY-MM' });
    }
    const [[budgetRow]] = await pool.query(
      'SELECT COALESCE(SUM(budget_amount), 0) AS total_budget FROM budgets WHERE month = ?',
      [month]
    );
    const [[actualRow]] = await pool.query(
      "SELECT COALESCE(SUM(amount), 0) AS total_actual FROM expenses WHERE DATE_FORMAT(transaction_date, '%Y-%m') = ?",
      [month]
    );
    const totalBudget = Number(budgetRow.total_budget || 0);
    const totalActual = Number(actualRow.total_actual || 0);
    const variance = totalBudget - totalActual;
    const usage = totalBudget > 0 ? (totalActual / totalBudget) * 100 : 0;

    res.json({
      month,
      currency: 'MYR',
      total_budget: totalBudget.toFixed(2),
      total_actual: totalActual.toFixed(2),
      remaining_variance: variance.toFixed(2),
      usage_percentage: usage.toFixed(1)
    });
  } catch (err) {
    next(err);
  }
});

router.get('/variance', async (req, res, next) => {
  try {
    const { month } = req.query;
    if (!isValidMonth(month)) {
      return res.status(400).json({ error: 'month is required as YYYY-MM' });
    }

    const [rows] = await pool.query(
      `SELECT b.cost_center_id,
              b.category_id,
              cc.name AS cost_center_name,
              ec.name AS category_name,
              b.budget_amount,
              COALESCE(a.actual_amount, 0) AS actual_amount
       FROM budgets b
       LEFT JOIN cost_centers cc ON cc.id = b.cost_center_id
       LEFT JOIN expense_categories ec ON ec.id = b.category_id
       LEFT JOIN (
         SELECT cost_center_id, category_id, SUM(amount) AS actual_amount
         FROM expenses
         WHERE DATE_FORMAT(transaction_date, '%Y-%m') = ?
         GROUP BY cost_center_id, category_id
       ) a ON a.cost_center_id = b.cost_center_id AND a.category_id = b.category_id
       WHERE b.month = ?
       ORDER BY b.cost_center_id, b.category_id`,
      [month, month]
    );

    const data = rows.map((r) => {
      const budget = Number(r.budget_amount || 0);
      const actual = Number(r.actual_amount || 0);
      const variance = actual - budget;
      const pct = budget !== 0 ? (variance / budget) * 100 : null;
      return {
        cost_center_id: r.cost_center_id,
        category_id: r.category_id,
        cost_center_name: r.cost_center_name,
        category_name: r.category_name,
        budget_amount: budget.toFixed(2),
        actual_amount: actual.toFixed(2),
        variance: variance.toFixed(2),
        variance_percentage: pct === null ? null : pct.toFixed(2)
      };
    });

    res.json({ month, data });
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const { month } = req.query;
    let sql = `
      SELECT b.*, cc.name AS cost_center_name, ec.name AS category_name
      FROM budgets b
      LEFT JOIN cost_centers cc ON cc.id = b.cost_center_id
      LEFT JOIN expense_categories ec ON ec.id = b.category_id
    `;
    const params = [];

    if (month) {
      if (!isValidMonth(month)) {
        return res.status(400).json({ error: 'month must be YYYY-MM' });
      }
      sql += ' WHERE b.month = ?';
      params.push(month);
    }
    sql += ' ORDER BY b.month DESC, b.id DESC';

    const [rows] = await pool.query(sql, params);
    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { cost_center_id, category_id, month, budget_amount, created_by = null } = req.body || {};

    if (!isValidMonth(month) || budget_amount === undefined || budget_amount === null) {
      return res.status(400).json({ error: 'month (YYYY-MM) and budget_amount are required' });
    }

    await pool.query(
      `INSERT INTO budgets (cost_center_id, category_id, month, budget_amount, created_by)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         budget_amount = VALUES(budget_amount),
         created_by = VALUES(created_by)`,
      [cost_center_id ?? null, category_id ?? null, month, budget_amount, created_by]
    );

    const [rows] = await pool.query(
      `SELECT b.*, cc.name AS cost_center_name, ec.name AS category_name
       FROM budgets b
       LEFT JOIN cost_centers cc ON cc.id = b.cost_center_id
       LEFT JOIN expense_categories ec ON ec.id = b.category_id
       WHERE b.cost_center_id <=> ? AND b.category_id <=> ? AND b.month = ?`,
      [cost_center_id ?? null, category_id ?? null, month]
    );

    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

module.exports = router;