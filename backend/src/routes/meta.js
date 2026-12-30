const router = require('express').Router();
const db = require('../db');

const groups = ['Utilities', 'Premises', 'Equipment', 'Manpower & Admin', 'Transportation', 'Other'];
const trim = value => typeof value === 'string' ? value.trim() : '';

router.get('/users', async (req, res) => {
  const [users] = await db.query('SELECT id, name, role, email FROM users ORDER BY id');
  res.json(users);
});

// Table and column names come exclusively from this fixed route mapping.
for (const [route, table, field] of [
  ['/cost-centers', 'cost_centers', 'description'],
  ['/expense-categories', 'expense_categories', 'parent_group']
]) {
  router.get(route, async (req, res) => {
    const [rows] = await db.query('SELECT id, name, ??, is_active FROM ?? ORDER BY id', [field, table]);
    res.json(rows);
  });

  router.post(route, async (req, res) => {
    const name = trim(req.body?.name);
    const raw = req.body?.[field];
    const value = trim(raw) || null;
    if (!name || [...name].length > 100) {
      return res.status(400).json({ error: 'Name must contain 1 to 100 characters' });
    }
    if (field === 'parent_group' && !groups.includes(value)) {
      return res.status(400).json({ error: 'Invalid parent_group' });
    }
    if (field === 'description' && raw != null &&
        (typeof raw !== 'string' || [...trim(raw)].length > 255)) {
      return res.status(400).json({ error: 'Description must be text up to 255 characters' });
    }
    try {
      const [result] = await db.query('INSERT INTO ?? (name, ??) VALUES (?, ?)', [table, field, name, value]);
      res.status(201).json({ id: result.insertId, name, [field]: value, is_active: 1 });
    } catch (err) {
      if (err.code !== 'ER_DUP_ENTRY') throw err;
      res.status(400).json({ error: 'Name already exists' });
    }
  });
}

module.exports = router;
