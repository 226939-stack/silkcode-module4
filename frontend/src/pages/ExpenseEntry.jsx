import { useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { request } from '../api/client'
import { getCostCenters, getExpenseCategories } from '../api/meta'
import Icon from '../components/Icon'
import { ErrorState, LoadingState } from '../components/StitchStates'
import { useLoadingCap } from '../hooks/usePageState'
import { expenseCode, todayISO } from '../utils/format'

const PAYMENT_METHODS = ['Cash', 'QR', 'Bank Transfer', 'Credit', 'Other']
const PAYMENT_STATUSES = ['Pending', 'Approved', 'Paid', 'Partially Paid']
const MAX_RECEIPT = 5 * 1024 * 1024
const RECEIPT_EXT = /\.(jpe?g|png|pdf)$/i
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

// All dates are entered and submitted as YYYY-MM-DD text. Native date pickers
// follow the OS/browser locale and can show Chinese month names on CN systems.
function isValidISODate(value) {
  if (!ISO_DATE.test(value)) return false
  const [y, m, d] = value.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d
}

const emptyForm = (person) => ({
  transaction_date: todayISO(),
  category_id: '',
  cost_center_id: '',
  supplier: '',
  description: '',
  amount: '',
  payment_method: 'Bank Transfer',
  payment_status: 'Pending',
  amount_paid: '0.00',
  due_date: '',
  responsible_person: person,
})

export default function ExpenseEntry() {
  const { currentUser } = useOutletContext()
  const [categories, setCategories] = useState([])
  const [costCenters, setCostCenters] = useState([])
  const [metaLoading, setMetaLoading] = useState(true)
  const [metaError, setMetaError] = useState('')
  const [form, setForm] = useState(() => emptyForm(currentUser.name))
  const [receipt, setReceipt] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [saved, setSaved] = useState(null)

  useEffect(() => {
    setForm((prev) => ({ ...prev, responsible_person: currentUser.name }))
  }, [currentUser.name])

  async function loadMeta() {
    setMetaLoading(true)
    setMetaError('')
    try {
      const [cats, centers] = await Promise.all([getExpenseCategories(), getCostCenters()])
      setCategories(cats)
      setCostCenters(centers)
    } catch (err) {
      setMetaError(err.message || 'Unable to load form options')
    } finally {
      setMetaLoading(false)
    }
  }

  useEffect(() => { loadMeta() }, [])
  const { showLoading: showMetaLoading, loadExpired: metaLoadExpired } = useLoadingCap(metaLoading)

  function onChange(e) {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    setFormError('')
  }

  function onReceiptChange(e) {
    const file = e.target.files?.[0] || null
    setFormError('')
    if (!file) { setReceipt(null); return }
    if (!RECEIPT_EXT.test(file.name) || file.size > MAX_RECEIPT) {
      setReceipt(null)
      setFormError('Receipt must be JPG, JPEG, PNG or PDF and under 5 MB.')
      e.target.value = ''
      return
    }
    setReceipt(file)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setFormError('')
    setSaved(null)

    const amount = Number(form.amount)
    const amountPaid = Number(form.amount_paid || 0)
    if (!form.transaction_date || !form.category_id || !form.cost_center_id || !form.supplier.trim() || !form.description.trim() || !(amount > 0)) {
      setFormError('Please fill in all required fields with a valid amount.')
      return
    }
    if (!isValidISODate(form.transaction_date) || (form.due_date && !isValidISODate(form.due_date))) {
      setFormError('Dates must use the YYYY-MM-DD format (e.g. 2026-12-30).')
      return
    }
    if (amountPaid < 0 || amountPaid > amount) {
      setFormError('Amount Paid must be between 0 and the total amount.')
      return
    }

    setSubmitting(true)
    try {
      const created = await request('/v1/expenses', {
        method: 'POST',
        body: {
          transaction_date: form.transaction_date,
          category_id: Number(form.category_id),
          cost_center_id: Number(form.cost_center_id),
          supplier: form.supplier.trim(),
          description: form.description.trim(),
          amount,
          payment_method: form.payment_method,
          payment_status: form.payment_status,
          amount_paid: amountPaid,
          due_date: form.due_date || null,
          created_by: currentUser.id,
        },
      })
      if (receipt) {
        const fd = new FormData()
        fd.append('receipt', receipt)
        await request(`/v1/expenses/${created.id}/receipt`, {
          method: 'POST',
          body: fd,
          headers: {},
        })
      }
      setSaved(created)
      setForm(emptyForm(currentUser.name))
      setReceipt(null)
    } catch (err) {
      setFormError(err.message || 'Unable to save the expense.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <div className="sc-page-head">
        <div>
          <h1 className="sc-h1">New Expense</h1>
          <p className="sc-subtitle">Record a utility bill or operating expense for IKES Nanding.</p>
        </div>
      </div>

      {saved && (
        <div className="sc-success-box" role="status">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Icon name="check_circle" size={20} />
            <span style={{ fontFamily: 'var(--sc-font-display)', fontWeight: 600 }}>
              Expense saved successfully! Reference: {expenseCode(saved.id, saved.transaction_date)}
              {receipt ? '' : ''}
            </span>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <Link to="/expenses" className="sc-text-btn">View Expenses</Link>
            <button type="button" className="sc-text-btn muted" onClick={() => setSaved(null)}>Dismiss</button>
          </div>
        </div>
      )}

      {formError && (
        <div className="sc-error-box" role="alert">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Icon name="error" size={20} />
            <span style={{ fontFamily: 'var(--sc-font-display)', fontWeight: 600 }}>{formError}</span>
          </div>
          <button type="button" className="sc-text-btn" onClick={() => setFormError('')}>Dismiss</button>
        </div>
      )}

      {showMetaLoading ? <LoadingState label="Loading expense form options..." /> : metaError || metaLoadExpired ? (
        <ErrorState
          title="Unable to load form options"
          message={metaError || 'The request is taking longer than expected. Please retry.'}
          onRetry={loadMeta}
        />
      ) : (
        <div className="sc-form-col">
          <form className="sc-card sc-card-pad" onSubmit={handleSubmit} noValidate>
            <h2 className="sc-h2" style={{ marginBottom: 24 }}>Expense Details</h2>
            <div className="sc-grid-2">
              <label className="sc-field">
                <span className="sc-label">Transaction Date <span className="sc-required">*</span></span>
                <input
                  className="sc-input"
                  type="text"
                  lang="en"
                  name="transaction_date"
                  required
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={10}
                  pattern="\d{4}-\d{2}-\d{2}"
                  placeholder="YYYY-MM-DD"
                  aria-label="Transaction Date (YYYY-MM-DD)"
                  value={form.transaction_date}
                  onChange={onChange}
                />
                <span className="sc-hint">Format: YYYY-MM-DD (e.g. 2026-12-30)</span>
              </label>

              <label className="sc-field">
                <span className="sc-label">Expense Category <span className="sc-required">*</span></span>
                <select className="sc-select" name="category_id" required value={form.category_id} onChange={onChange}>
                  <option value="">Select category...</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>

              <label className="sc-field">
                <span className="sc-label">Cost Centre <span className="sc-required">*</span></span>
                <select className="sc-select" name="cost_center_id" required value={form.cost_center_id} onChange={onChange}>
                  <option value="">Select cost centre...</option>
                  {costCenters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>

              <label className="sc-field">
                <span className="sc-label">Supplier <span className="sc-required">*</span></span>
                <input className="sc-input" type="text" name="supplier" required placeholder="e.g. Tenaga Nasional Berhad" value={form.supplier} onChange={onChange} />
              </label>

              <label className="sc-field" style={{ gridColumn: '1 / -1' }}>
                <span className="sc-label">Description <span className="sc-required">*</span></span>
                <input className="sc-input" type="text" name="description" required placeholder="Brief description of the bill or purchase" value={form.description} onChange={onChange} />
              </label>

              <label className="sc-field">
                <span className="sc-label">Amount (MYR) <span className="sc-required">*</span></span>
                <input className="sc-input" type="number" step="0.01" min="0.01" name="amount" required value={form.amount} onChange={onChange} />
              </label>

              <label className="sc-field">
                <span className="sc-label">Payment Method <span className="sc-required">*</span></span>
                <select className="sc-select" name="payment_method" value={form.payment_method} onChange={onChange}>
                  {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </label>

              <label className="sc-field">
                <span className="sc-label">Payment Status <span className="sc-required">*</span></span>
                <select className="sc-select" name="payment_status" value={form.payment_status} onChange={onChange}>
                  {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>

              <label className="sc-field">
                <span className="sc-label">Amount Paid (MYR)</span>
                <input className="sc-input" type="number" step="0.01" min="0" name="amount_paid" value={form.amount_paid} onChange={onChange} />
              </label>

              <label className="sc-field">
                <span className="sc-label">Due Date</span>
                <input
                  className="sc-input"
                  type="text"
                  lang="en"
                  name="due_date"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={10}
                  pattern="\d{4}-\d{2}-\d{2}"
                  placeholder="YYYY-MM-DD"
                  aria-label="Due Date (YYYY-MM-DD)"
                  value={form.due_date}
                  onChange={onChange}
                />
                <span className="sc-hint">Format: YYYY-MM-DD (optional)</span>
              </label>

              <label className="sc-field">
                <span className="sc-label">Responsible Person <span className="sc-required">*</span></span>
                <input className="sc-input" type="text" name="responsible_person" value={form.responsible_person} readOnly />
              </label>

              <div className="sc-field" style={{ gridColumn: '1 / -1' }}>
                <span className="sc-label">Receipt Upload</span>
                <label className="sc-dropzone">
                  <Icon name="upload_file" size={28} />
                  <span className="sc-label">
                    {receipt ? receipt.name : 'Choose receipt file (JPG, JPEG, PNG, PDF — max 5MB)'}
                  </span>
                  <span className="sc-hint">Clear photo or PDF of the supplier invoice</span>
                  <input type="file" accept=".jpg,.jpeg,.png,.pdf" onChange={onReceiptChange} />
                </label>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8, marginTop: 24, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.5)' }}>
              <Link to="/expenses" className="sc-pill-btn sc-pill-secondary">Cancel</Link>
              <button type="submit" className="sc-pill-btn sc-pill-primary" disabled={submitting}>
                {submitting ? 'Saving...' : 'Submit Expense'}
              </button>
            </div>
          </form>

          <aside className="sc-card sc-card-teal sc-card-pad">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
              <Icon name="info" size={22} />
              <h2 className="sc-h2" style={{ color: 'var(--sc-on-zone-teal)' }}>How to Fill &amp; Receipt Rules</h2>
            </div>
            <div className="sc-tip-list">
              {[
                'Use YYYY-MM-DD dates from the supplier invoice.',
                'Enter Amount Paid as 0.00 if status is Pending.',
                'Receipts must be JPG, JPEG, PNG, or PDF and under 5 MB.',
                'Select the Cost Centre that used the utility or supply.',
              ].map((tip) => (
                <div className="sc-tip-item" key={tip}>
                  <Icon name="check_circle" size={18} className="sc-icon" />
                  <span>{tip}</span>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}
    </>
  )
}
