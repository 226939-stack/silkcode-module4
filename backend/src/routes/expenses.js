const router = require('express').Router();
const pool = require('../db');

const PAYMENT_STATUSES = ['Pending', 'Approved', 'Paid', 'Partially Paid'];
const PAYMENT_METHODS = ['Cash', 'QR', 'Bank Transfer', 'Credit', 'Other'];

function todayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function withOverdue(row) {
  if (!row) return row;
  const today = todayStr();
  const due = row.due_date ? String(row.due_date).slice(0, 10) : null;
  const amount = Number(row.amount || 0);
  const paid = Number(row.amount_paid || 0);
  const isOverdue = Boolean(
    due && due < today && paid < amount && row.payment_status !== 'Paid'
  );
  return { ...row, is_overdue: isOverdue };
}

const baseSelect = `
  SELECT e.*,
         ec.name AS category_name,
         cc.name AS cost_center_name,
         u.name AS created_by_name
  FROM expenses e
  LEFT JOIN expense_categories ec ON ec.id = e.category_id
  LEFT JOIN cost_centers cc ON cc.id = e.cost_center_id
  LEFT JOIN users u ON u.id = e.created_by
`;

async function getExpenseById(id) {
  const [rows] = await pool.query(`${baseSelect} WHERE e.id = ?`, [id]);
  return withOverdue(rows[0] || null);
}

router.get('/', async (req, res, next) => {
  try {
    const { category_id, cost_center_id, payment_status, month, search } = req.query;
    const conditions = [];
    const params = [];

    if (category_id) {
      conditions.push('e.category_id = ?');
      params.push(Number(category_id));
    }
    if (cost_center_id) {
      conditions.push('e.cost_center_id = ?');
      params.push(Number(cost_center_id));
    }
    if (payment_status) {
      conditions.push('e.payment_status = ?');
      params.push(payment_status);
    }
    if (month) {
      if (!/^\d{4}-\d{2}$/.test(month)) {
        return res.status(400).json({ error: 'month must be YYYY-MM' });
      }
      conditions.push("DATE_FORMAT(e.transaction_date, '%Y-%m') = ?");
      params.push(month);
    }
    if (search) {
      conditions.push('(e.description LIKE ? OR e.supplier LIKE ? OR ec.name LIKE ? OR cc.name LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like, like);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `${baseSelect} ${where} ORDER BY e.transaction_date DESC, e.id DESC`,
      params
    );
    res.json({ data: rows.map(withOverdue) });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const expense = await getExpenseById(req.params.id);
    if (!expense) return res.status(404).json({ error: 'Expense not found' });
    res.json(expense);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const {
      transaction_date,
      category_id,
      cost_center_id,
      description = null,
      amount,
      supplier = null,
      payment_method = 'Cash',
      payment_status = 'Pending',
      amount_paid = 0,
      due_date = null,
      receipt_url = null,
      created_by = null
    } = req.body || {};

    if (!transaction_date || !category_id || !cost_center_id || amount === undefined || amount === null) {
      return res.status(400).json({
        error: 'transaction_date, category_id, cost_center_id and amount are required'
      });
    }
    if (payment_method && !PAYMENT_METHODS.includes(payment_method)) {
      return res.status(400).json({ error: 'Invalid payment_method' });
    }
    if (payment_status && !PAYMENT_STATUSES.includes(payment_status)) {
      return res.status(400).json({ error: 'Invalid payment_status' });
    }

    const [result] = await pool.query(
      `INSERT INTO expenses
       (transaction_date, category_id, cost_center_id, description, amount, supplier,
        payment_method, payment_status, amount_paid, due_date, receipt_url, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        transaction_date,
        category_id,
        cost_center_id,
        description,
        amount,
        supplier,
        payment_method,
        payment_status,
        amount_paid,
        due_date,
        receipt_url,
        created_by
      ]
    );

    const created = await getExpenseById(result.insertId);
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const existing = await getExpenseById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Expense not found' });

    if (req.body.payment_method && !PAYMENT_METHODS.includes(req.body.payment_method)) {
      return res.status(400).json({ error: 'Invalid payment_method' });
    }
    if (req.body.payment_status && !PAYMENT_STATUSES.includes(req.body.payment_status)) {
      return res.status(400).json({ error: 'Invalid payment_status' });
    }

    const fields = [
      'transaction_date',
      'category_id',
      'cost_center_id',
      'description',
      'amount',
      'supplier',
      'payment_method',
      'payment_status',
      'amount_paid',
      'due_date',
      'receipt_url',
      'created_by'
    ];
    const updates = [];
    const params = [];

    for (const f of fields) {
      if (Object.prototype.hasOwnProperty.call(req.body, f)) {
        updates.push(`${f} = ?`);
        params.push(req.body[f]);
      }
    }
    if (!updates.length) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    params.push(req.params.id);
    await pool.query(`UPDATE expenses SET ${updates.join(', ')} WHERE id = ?`, params);

    const updated = await getExpenseById(req.params.id);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/payment', async (req, res, next) => {
  try {
    const { payment_status, amount_paid } = req.body || {};
    if (!payment_status || amount_paid === undefined || amount_paid === null) {
      return res.status(400).json({ error: 'payment_status and amount_paid are required' });
    }
    if (!PAYMENT_STATUSES.includes(payment_status)) {
      return res.status(400).json({ error: 'Invalid payment_status' });
    }

    const existing = await getExpenseById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Expense not found' });

    await pool.query(
      'UPDATE expenses SET payment_status = ?, amount_paid = ? WHERE id = ?',
      [payment_status, amount_paid, req.params.id]
    );
    const updated = await getExpenseById(req.params.id);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const [result] = await pool.query('DELETE FROM expenses WHERE id = ?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Expense not found' });
    res.json({ message: 'Expense deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;