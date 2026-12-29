const router = require('express').Router();
const pool = require('../db');

function todayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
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

function withOverdue(row) {
  const today = todayStr();
  const due = row.due_date ? String(row.due_date).slice(0, 10) : null;
  return {
    ...row,
    is_overdue: Boolean(
      due && due < today && Number(row.amount_paid) < Number(row.amount) && row.payment_status !== 'Paid'
    )
  };
}

router.get('/', async (req, res, next) => {
  try {
    const parsed = Number.parseInt(req.query.days, 10);
    const days = Number.isFinite(parsed) && parsed >= 0 ? parsed : 7;

    const [upcoming] = await pool.query(
      `${baseSelect}
       WHERE e.due_date IS NOT NULL
         AND e.payment_status <> 'Paid'
         AND e.amount_paid < e.amount
         AND e.due_date >= CURDATE()
         AND e.due_date <= DATE_ADD(CURDATE(), INTERVAL ? DAY)
       ORDER BY e.due_date ASC`,
      [days]
    );

    const [overdue] = await pool.query(
      `${baseSelect}
       WHERE e.due_date IS NOT NULL
         AND e.payment_status <> 'Paid'
         AND e.amount_paid < e.amount
         AND e.due_date < CURDATE()
       ORDER BY e.due_date ASC`
    );

    res.json({
      upcoming: upcoming.map(withOverdue),
      overdue: overdue.map(withOverdue)
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;