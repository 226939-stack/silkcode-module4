const router = require('express').Router();
const pool = require('../db');

const ACTIONS = ['Submitted', 'Approved', 'Rejected'];

const selectSql = `
  SELECT a.id,
         a.expense_id,
         a.action,
         a.remarks,
         a.acted_at,
         e.description,
         e.amount,
         e.transaction_date,
         e.payment_status,
         e.approved_by AS expense_approved_by,
         e.created_by AS submitted_by,
         creator.name AS submitted_by_name,
         creator.role AS submitted_by_role,
         actor.name AS approved_by_name,
         actor.role AS approved_by_role,
         ec.name AS category_name,
         cc.name AS cost_center_name
  FROM approval_records a
  JOIN expenses e ON e.id = a.expense_id
  LEFT JOIN users creator ON creator.id = e.created_by
  LEFT JOIN users actor ON actor.id = a.acted_by
  LEFT JOIN expense_categories ec ON ec.id = e.category_id
  LEFT JOIN cost_centers cc ON cc.id = e.cost_center_id
`;

function formatRow(row) {
  const year = row.transaction_date ? String(row.transaction_date).slice(0, 4) : '';
  return {
    id: row.id,
    expense_id: row.expense_id,
    expense_code: year ? `EXP-${year}-${String(row.expense_id).padStart(3, '0')}` : `EXP-${String(row.expense_id).padStart(3, '0')}`,
    description: row.description,
    amount: Number(row.amount || 0).toFixed(2),
    category_name: row.category_name,
    cost_center_name: row.cost_center_name,
    payment_status: row.payment_status,
    submitted_by: row.submitted_by,
    submitted_by_name: row.submitted_by_name || null,
    submitted_by_role: row.submitted_by_role || null,
    approved_by: row.expense_approved_by,
    approved_by_name: row.approved_by_name || null,
    approved_by_role: row.approved_by_role || null,
    action: row.action,
    status: row.action === 'Approved' ? 'Approved' : (row.action === 'Rejected' ? 'Rejected' : 'Pending'),
    remarks: row.remarks,
    acted_at: row.acted_at
  };
}

router.get('/', async (req, res, next) => {
  try {
    const { month } = req.query;
    const params = [];
    let sql = selectSql;
    if (month) {
      if (!/^\d{4}-\d{2}$/.test(month)) {
        return res.status(400).json({ error: 'month must be YYYY-MM' });
      }
      sql += " WHERE DATE_FORMAT(e.transaction_date, '%Y-%m') = ?";
      params.push(month);
    }
    sql += ' ORDER BY a.acted_at DESC, a.id DESC';
    const [rows] = await pool.query(sql, params);
    res.json({ data: rows.map(formatRow) });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { expense_id, action, acted_by = null, remarks = null } = req.body || {};
    if (!expense_id || !ACTIONS.includes(action)) {
      return res.status(400).json({ error: 'expense_id and a valid action are required' });
    }

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [[expense]] = await conn.query('SELECT id, payment_status FROM expenses WHERE id = ? FOR UPDATE', [expense_id]);
      if (!expense) {
        await conn.rollback();
        return res.status(404).json({ error: 'Expense not found' });
      }

      const [result] = await conn.query(
        'INSERT INTO approval_records (expense_id, action, acted_by, remarks) VALUES (?, ?, ?, ?)',
        [expense_id, action, acted_by, remarks]
      );

      if (action === 'Approved') {
        await conn.query(
          "UPDATE expenses SET approved_by = ?, payment_status = CASE WHEN payment_status = 'Pending' THEN 'Approved' ELSE payment_status END WHERE id = ?",
          [acted_by, expense_id]
        );
      }

      await conn.commit();
      const [[row]] = await pool.query(`${selectSql} WHERE a.id = ?`, [result.insertId]);
      res.status(201).json(formatRow(row));
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  } catch (err) {
    next(err);
  }
});

module.exports = router;
