const router = require('express').Router();
const multer = require('multer');
const path = require('node:path');
const fs = require('node:fs/promises');
const { randomUUID } = require('node:crypto');
const db = require('../db');

const root = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '../../uploads'));
const limit = 5 * 1024 * 1024;
const parse = multer({
  storage: multer.memoryStorage(),
  limits: { files: 1, fileSize: limit + 1, fields: 0 }
}).single('receipt');
const endpoint = '/api/v1/expenses/:id/receipt';
const formats = new Map([
  ['.jpg', ['image/jpeg', 'ffd8ff']],
  ['.jpeg', ['image/jpeg', 'ffd8ff']],
  ['.png', ['image/png', '89504e470d0a1a0a']],
  ['.pdf', ['application/pdf', '255044462d']]
]);

router.param('id', (req, res, next, id) => {
  if (!/^[1-9]\d{0,9}$/.test(id) || Number(id) > 2147483647) {
    return res.status(400).json({ error: 'Invalid expense ID' });
  }
  next();
});

function receive(req, res, next) {
  parse(req, res, err => {
    if (err || !req.file || req.file.size > limit) {
      return res.status(400).json({ error: 'Send one receipt file up to 5 MB in the receipt field' });
    }
    const file = req.file;
    const ext = path.extname(file.originalname).toLowerCase();
    const [mime, signature] = formats.get(ext) || [];
    if (!mime || file.mimetype !== mime ||
        file.buffer.subarray(0, signature.length / 2).toString('hex') !== signature) {
      return res.status(400).json({ error: 'Expected a JPG, PNG or PDF receipt' });
    }
    req.receiptName = 'receipt-' + randomUUID() + ext;
    next();
  });
}

router.post(endpoint, receive, async (req, res) => {
  const id = req.params.id;
  const file = req.file;
  const url = '/uploads/' + req.receiptName;
  const dest = path.join(root, req.receiptName);
  const conn = await db.getConnection();
  let created = false;
  let committing = false;
  try {
    await conn.beginTransaction();
    const [rows] = await conn.execute('SELECT id FROM expenses WHERE id = ? FOR UPDATE', [id]);
    if (!rows.length) {
      await conn.rollback();
      return res.status(404).json({ error: 'Expense not found' });
    }
    await fs.mkdir(root, { recursive: true });
    const handle = await fs.open(dest, 'wx');
    created = true;
    try {
      await handle.writeFile(file.buffer);
    } finally {
      await handle.close();
    }
    await conn.execute(
      'INSERT INTO expense_attachments (expense_id, file_name, file_path, file_type, file_size) VALUES (?, ?, ?, ?, ?)',
      [id, [...file.originalname].slice(0, 255).join(''), url, file.mimetype, file.size]
    );
    await conn.execute('UPDATE expenses SET receipt_url = ? WHERE id = ?', [url, id]);
    committing = true;
    await conn.commit();
    res.json({ receipt_url: url });
  } catch (err) {
    // If COMMIT lost its response, the database may already reference the file.
    try {
      await conn.rollback();
    } finally {
      if (created && !committing) await fs.unlink(dest);
    }
    throw err;
  } finally {
    conn.release();
  }
});

async function sendReceipt(res, sql, param) {
  const [rows] = await db.execute(sql, [param]);
  const url = rows[0]?.file_path || '';
  if (!/^\/uploads\/receipt-[a-f0-9-]{36}\.(jpe?g|png|pdf)$/.test(url)) {
    return res.status(404).json({ error: 'Receipt not found' });
  }
  res.set('Cache-Control', 'private, no-store');
  res.sendFile(path.basename(url), { root, cacheControl: false });
}

router.get(endpoint, (req, res) => sendReceipt(res,
  'SELECT a.file_path FROM expense_attachments a JOIN expenses e ON e.id = a.expense_id AND e.receipt_url = a.file_path WHERE e.id = ? LIMIT 1',
  req.params.id));
router.get(['/uploads/:name', '/api/uploads/:name'], (req, res) => sendReceipt(res,
  'SELECT file_path FROM expense_attachments WHERE file_path = ? LIMIT 1', '/uploads/' + req.params.name));

module.exports = router;
