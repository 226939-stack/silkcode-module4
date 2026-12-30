const pool = require('../db');

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

async function createRule({ name, rule_type, description, items, created_by }) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [ruleResult] = await conn.query(
      `INSERT INTO cost_allocation_rules (name, rule_type, description, is_active, created_by)
       VALUES (?, ?, ?, 1, ?)`,
      [name, rule_type, description || null, created_by || null]
    );

    const ruleId = ruleResult.insertId;

    if (Array.isArray(items)) {
      for (const item of items) {
        await conn.query(
          `INSERT INTO cost_allocation_rule_items (rule_id, target_name, target_id, percentage, weight)
           VALUES (?, ?, ?, ?, ?)`,
          [
            ruleId,
            item.target_name,
            item.target_id || null,
            item.percentage ?? null,
            item.weight ?? null
          ]
        );
      }
    }

    await conn.commit();
    return { id: ruleId, name, rule_type, description, items };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function listRules() {
  const [rules] = await pool.query(
    `SELECT * FROM cost_allocation_rules WHERE is_active = 1 ORDER BY id DESC`
  );

  const result = [];
  for (const rule of rules) {
    const [items] = await pool.query(
      `SELECT * FROM cost_allocation_rule_items WHERE rule_id = ?`,
      [rule.id]
    );
    result.push({ ...rule, items });
  }
  return result;
}

function computeShares(totalAmount, items, ruleType) {
  const total = round2(totalAmount);
  if (!items.length) throw new Error('Rule has no items');

  if (ruleType === 'FixedPercentage') {
    const shares = items.map((it) => {
      const pct = Number(it.percentage || 0);
      return {
        target_name: it.target_name,
        target_id: it.target_id,
        allocated_amount: round2((total * pct) / 100)
      };
    });

    const sum = shares.reduce((a, b) => a + b.allocated_amount, 0);
    const diff = round2(total - sum);
    shares[shares.length - 1].allocated_amount = round2(
      shares[shares.length - 1].allocated_amount + diff
    );

    return shares;
  }

  const totalWeight = items.reduce((sum, it) => sum + Number(it.weight || 0), 0);
  if (totalWeight <= 0) throw new Error('Total weight must be greater than 0');

  const shares = items.map((it) => {
    const weight = Number(it.weight || 0);
    return {
      target_name: it.target_name,
      target_id: it.target_id,
      allocated_amount: round2((total * weight) / totalWeight)
    };
  });

  const sum = shares.reduce((a, b) => a + b.allocated_amount, 0);
  const diff = round2(total - sum);
  shares[shares.length - 1].allocated_amount = round2(
    shares[shares.length - 1].allocated_amount + diff
  );

  return shares;
}

async function runAllocation({ expense_id, rule_id, run_by }) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [[expense]] = await conn.query(
      `SELECT * FROM expenses WHERE id = ?`,
      [expense_id]
    );
    if (!expense) throw new Error('Expense not found');

    const [[rule]] = await conn.query(
      `SELECT * FROM cost_allocation_rules WHERE id = ?`,
      [rule_id]
    );
    if (!rule) throw new Error('Allocation rule not found');

    const [items] = await conn.query(
      `SELECT * FROM cost_allocation_rule_items WHERE rule_id = ?`,
      [rule_id]
    );
    if (!items.length) throw new Error('Rule items not found');

    const [[existingRun]] = await conn.query(
      "SELECT id FROM cost_allocation_runs WHERE expense_id = ? AND status = 'Completed' LIMIT 1",
      [expense_id]
    );
    if (existingRun) {
      throw new Error(`Allocation already exists for this expense (run #${existingRun.id})`);
    }

    const totalAmount = round2(expense.amount);
    const shares = computeShares(totalAmount, items, rule.rule_type).map((share) => ({
      ...share,
      share_percentage: totalAmount > 0
        ? Number(((share.allocated_amount / totalAmount) * 100).toFixed(2))
        : 0
    }));

    const [runResult] = await conn.query(
      `INSERT INTO cost_allocation_runs
        (expense_id, rule_id, total_amount, currency, run_by, status)
       VALUES (?, ?, ?, 'MYR', ?, 'Completed')`,
      [expense_id, rule_id, totalAmount, run_by || null]
    );

    const runId = runResult.insertId;

    for (const share of shares) {
      await conn.query(
        `INSERT INTO cost_allocation_snapshots
          (run_id, target_name, target_id, allocated_amount)
         VALUES (?, ?, ?, ?)`,
        [runId, share.target_name, share.target_id || null, share.allocated_amount]
      );
    }

    await conn.query(
      `INSERT INTO allocation_audit_logs (run_id, action, performed_by, details)
       VALUES (?, 'ALLOCATED', ?, ?)`,
      [
        runId,
        run_by || null,
        `Allocated RM${totalAmount} using rule "${rule.name}" (${rule.rule_type})`
      ]
    );

    await conn.commit();

    // Per-unit example for batch / product rules that carry a quantity weight.
    let per_unit_example = null;
    if (rule.rule_type === 'Batch' || rule.rule_type === 'Product') {
      const quantity = Number(items[0].weight || 0);
      if (quantity > 0) {
        per_unit_example = {
          target_name: shares[0].target_name,
          quantity,
          cost_per_unit: (shares[0].allocated_amount / quantity).toFixed(2)
        };
      }
    }

    return {
      run_id: runId,
      expense_id,
      rule_id,
      rule_name: rule.name,
      total_amount: totalAmount.toFixed(2),
      currency: 'MYR',
      per_unit_example,
      snapshots: shares
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function listAllocationsByMonth(month) {
  const [rows] = await pool.query(
    `SELECT
       r.id AS run_id,
       r.expense_id,
       r.rule_id,
       s.target_name,
       s.target_id,
       s.allocated_amount AS allocated_cost,
       r.currency,
       DATE_FORMAT(r.run_at, '%Y-%m') AS month,
       r.run_at
     FROM cost_allocation_runs r
     JOIN cost_allocation_snapshots s ON s.run_id = r.id
     WHERE r.status = 'Completed'
       AND DATE_FORMAT(r.run_at, '%Y-%m') = ?
     ORDER BY r.id DESC`,
    [month]
  );

  return rows;
}

async function listRuns() {
  const [runs] = await pool.query(
    `SELECT r.*,
            u.name AS run_by_name,
            e.transaction_date,
            e.description AS expense_description,
            rule.name AS rule_name,
            rule.rule_type
     FROM cost_allocation_runs r
     LEFT JOIN users u ON u.id = r.run_by
     LEFT JOIN expenses e ON e.id = r.expense_id
     LEFT JOIN cost_allocation_rules rule ON rule.id = r.rule_id
     ORDER BY r.id DESC LIMIT 100`
  );

  const result = [];
  for (const run of runs) {
    const [snapshots] = await pool.query(
      `SELECT * FROM cost_allocation_snapshots WHERE run_id = ?`,
      [run.id]
    );
    const total = Number(run.total_amount || 0);
    const shareRows = snapshots.map(s => ({
      ...s,
      share_percentage: total > 0 ? Number(((Number(s.allocated_amount) / total) * 100).toFixed(2)) : 0
    }));
    let per_unit_example = null;
    if ((run.rule_type === 'Batch' || run.rule_type === 'Product') && shareRows[0]) {
      const [ruleItems] = await pool.query(
        `SELECT weight FROM cost_allocation_rule_items WHERE rule_id = ? ORDER BY id LIMIT 1`,
        [run.rule_id]
      );
      const quantity = Number(ruleItems[0]?.weight || 0);
      if (quantity > 0) {
        per_unit_example = {
          target_name: shareRows[0].target_name,
          quantity,
          cost_per_unit: (Number(shareRows[0].allocated_amount) / quantity).toFixed(2)
        };
      }
    }
    const year = run.transaction_date ? String(run.transaction_date).slice(0, 4) : '';
    result.push({
      ...run,
      total_amount: total.toFixed(2),
      expense_code: year ? `EXP-${year}-${String(run.expense_id).padStart(3, '0')}` : `EXP-${String(run.expense_id).padStart(3, '0')}`,
      per_unit_example,
      snapshots: shareRows
    });
  }

  return result;
}

module.exports = {
  createRule,
  listRules,
  runAllocation,
  listAllocationsByMonth,
  listRuns
};