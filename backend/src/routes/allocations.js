const express = require('express');
const router = express.Router();
const allocationService = require('../services/allocationService');

// GET /api/v1/allocation-rules
router.get('/allocation-rules', async (req, res, next) => {
  try {
    const rules = await allocationService.listRules();
    res.json({ data: rules });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/allocation-rules
router.post('/allocation-rules', async (req, res, next) => {
  try {
    const { name, rule_type, description, items, created_by } = req.body;

    if (!name || !rule_type) {
      return res.status(400).json({ error: 'name and rule_type are required' });
    }

    const rule = await allocationService.createRule({
      name,
      rule_type,
      description,
      items,
      created_by
    });

    res.status(201).json(rule);
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/allocations/run
router.post('/allocations/run', async (req, res, next) => {
  try {
    const { expense_id, rule_id, run_by } = req.body;

    if (!expense_id || !rule_id) {
      return res.status(400).json({ error: 'expense_id and rule_id are required' });
    }

    const result = await allocationService.runAllocation({
      expense_id,
      rule_id,
      run_by
    });

    res.status(201).json(result);
  } catch (err) {
    if (
      err.message === 'Expense not found' ||
      err.message === 'Allocation rule not found' ||
      err.message === 'Rule items not found'
    ) {
      return res.status(404).json({ error: err.message });
    }
    if (err.message.startsWith('Allocation already exists')) {
      let existing = null;
      try {
        const runs = await allocationService.listRuns();
        existing = runs.find(r => Number(r.expense_id) === Number(req.body.expense_id)) || null;
      } catch (_) {
        // Fall back to the plain error message if the existing run cannot be loaded.
      }
      return res.status(409).json({
        error: err.message,
        ...(existing
          ? {
              run_id: existing.id,
              expense_code: existing.expense_code,
              run_by_name: existing.run_by_name,
              per_unit_example: existing.per_unit_example,
              share_percentage: existing.snapshots.map((s) => s.share_percentage),
              existing_run: existing
            }
          : {})
      });
    }
    next(err);
  }
});

// GET /api/v1/allocations?month=YYYY-MM
router.get('/allocations', async (req, res, next) => {
  try {
    const { month } = req.query;
    if (!month) {
      return res.status(400).json({ error: 'month query is required (YYYY-MM)' });
    }

    const rows = await allocationService.listAllocationsByMonth(month);

    res.json({
      month,
      currency: 'MYR',
      data: rows
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/allocations/runs
router.get('/allocations/runs', async (req, res, next) => {
  try {
    const runs = await allocationService.listRuns();
    res.json({ data: runs });
  } catch (err) {
    next(err);
  }
});

module.exports = router;