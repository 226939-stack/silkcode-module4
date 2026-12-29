const router = require('express').Router();
const ExcelJS = require('exceljs');
const { Parser } = require('@json2csv/plainjs');
const pool = require('../db');

function isValidMonth(month) {
  return /^\d{4}-\d{2}$/.test(month || '');
}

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

async function fetchExpenses(month) {
  const params = [];
  let where = '';
  if (month) {
    where = "WHERE DATE_FORMAT(e.transaction_date, '%Y-%m') = ?";
    params.push(month);
  }
  const [rows] = await pool.query(
    `${baseSelect} ${where} ORDER BY e.transaction_date ASC, e.id ASC`,
    params
  );
  const today = todayStr();
  return rows.map((r) => {
    const due = r.due_date ? String(r.due_date).slice(0, 10) : '';
    const isOverdue = Boolean(
      due && due < today && Number(r.amount_paid) < Number(r.amount) && r.payment_status !== 'Paid'
    );
    return { ...r, due_date: due, is_overdue: isOverdue };
  });
}

router.get('/excel', async (req, res, next) => {
  try {
    const { month } = req.query;
    if (month && !isValidMonth(month)) {
      return res.status(400).json({ error: 'month must be YYYY-MM' });
    }
    const rows = await fetchExpenses(month);

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Expenses');
    sheet.columns = [
      { header: 'ID', key: 'id', width: 8 },
      { header: 'Transaction Date', key: 'transaction_date', width: 16 },
      { header: 'Category', key: 'category_name', width: 22 },
      { header: 'Cost Center', key: 'cost_center_name', width: 22 },
      { header: 'Description', key: 'description', width: 32 },
      { header: 'Supplier', key: 'supplier', width: 20 },
      { header: 'Payment Method', key: 'payment_method', width: 16 },
      { header: 'Payment Status', key: 'payment_status', width: 16 },
      { header: 'Amount (MYR)', key: 'amount', width: 14, style: { numFmt: '0.00' } },
      { header: 'Amount Paid (MYR)', key: 'amount_paid', width: 16, style: { numFmt: '0.00' } },
      { header: 'Due Date', key: 'due_date', width: 14 },
      { header: 'Created By', key: 'created_by_name', width: 18 },
      { header: 'Overdue', key: 'is_overdue', width: 10 }
    ];

    rows.forEach((r) => {
      sheet.addRow({
        id: r.id,
        transaction_date: r.transaction_date,
        category_name: r.category_name,
        cost_center_name: r.cost_center_name,
        description: r.description,
        supplier: r.supplier,
        payment_method: r.payment_method,
        payment_status: r.payment_status,
        amount: Number(r.amount || 0),
        amount_paid: Number(r.amount_paid || 0),
        due_date: r.due_date,
        created_by_name: r.created_by_name,
        is_overdue: r.is_overdue ? 'Yes' : 'No'
      });
    });

    const filename = `expenses-${month || 'all'}.xlsx`;
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    next(err);
  }
});

router.get('/csv', async (req, res, next) => {
  try {
    const { month } = req.query;
    if (month && !isValidMonth(month)) {
      return res.status(400).json({ error: 'month must be YYYY-MM' });
    }
    const rows = await fetchExpenses(month);

    const fields = [
      { label: 'ID', value: 'id' },
      { label: 'Transaction Date', value: 'transaction_date' },
      { label: 'Category', value: 'category_name' },
      { label: 'Cost Center', value: 'cost_center_name' },
      { label: 'Description', value: 'description' },
      { label: 'Supplier', value: 'supplier' },
      { label: 'Payment Method', value: 'payment_method' },
      { label: 'Payment Status', value: 'payment_status' },
      { label: 'Amount (MYR)', value: (r) => Number(r.amount || 0).toFixed(2) },
      { label: 'Amount Paid (MYR)', value: (r) => Number(r.amount_paid || 0).toFixed(2) },
      { label: 'Due Date', value: 'due_date' },
      { label: 'Created By', value: 'created_by_name' },
      { label: 'Overdue', value: (r) => (r.is_overdue ? 'Yes' : 'No') }
    ];

    const parser = new Parser({ fields });
    const csv = parser.parse(rows);

    const filename = `expenses-${month || 'all'}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  } catch (err) {
    next(err);
  }
});

module.exports = router;