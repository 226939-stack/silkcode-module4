import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { API_BASE, request } from '../api/client'
import { listExpenses } from '../api/expenses'
import { getCostCenters, getExpenseCategories } from '../api/meta'
import Icon from '../components/Icon'
import { EmptyState, ErrorState, LoadingState } from '../components/StitchStates'
import { useLoadingCap } from '../hooks/usePageState'
import { currency, currentMonth, expenseCode, shiftMonth } from '../utils/format'

const API_ORIGIN = API_BASE.replace(/\/api$/, '')

const PAYMENT_STATUSES = ['Pending', 'Approved', 'Paid', 'Partially Paid']
const STATUS_CLASS = {
  Paid: 'sc-badge-paid',
  Pending: 'sc-badge-pending',
  'Partially Paid': 'sc-badge-partial',
  Approved: 'sc-badge-approved',
}

function statusBadge(expense) {
  if (expense.is_overdue) return <span className="sc-badge sc-badge-overdue">Overdue</span>
  return <span className={`sc-badge ${STATUS_CLASS[expense.payment_status] || 'sc-badge-pending'}`}>
    {expense.payment_status || 'Pending'}
  </span>
}

const defaultFilters = () => ({
  search: '',
  category_id: '',
  cost_center_id: '',
  payment_status: '',
  month: currentMonth(),
})

export default function ExpenseList() {
  const [filters, setFilters] = useState(defaultFilters)
  const [categories, setCategories] = useState([])
  const [costCenters, setCostCenters] = useState([])
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editStatus, setEditStatus] = useState('Pending')
  const [editPaid, setEditPaid] = useState('0.00')

  const monthOptions = Array.from({ length: 6 }, (_, i) => shiftMonth(currentMonth(), -i))

  useEffect(() => {
    Promise.all([getExpenseCategories(), getCostCenters()])
      .then(([c, cc]) => { setCategories(c); setCostCenters(cc) })
      .catch(() => { /* keep select usable with existing filters */ })
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = {
        search: filters.search.trim() || undefined,
        category_id: filters.category_id || undefined,
        cost_center_id: filters.cost_center_id || undefined,
        payment_status: filters.payment_status && filters.payment_status !== 'Overdue' ? filters.payment_status : undefined,
        month: filters.month || undefined,
      }
      const res = await listExpenses(params)
      const all = res.data || []
      setRows(filters.payment_status === 'Overdue' ? all.filter((r) => r.is_overdue) : all)
    } catch (err) {
      setError(err.message || 'Unable to load expenses')
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => { load() }, [load])
  const { showLoading, loadExpired } = useLoadingCap(loading)

  function updateFilter(name, value) {
    setFilters((prev) => ({ ...prev, [name]: value }))
    setNotice('')
  }

  function startEdit(row) {
    setEditingId(row.id)
    setEditStatus(row.payment_status || 'Pending')
    setEditPaid(String(row.amount_paid ?? 0))
    setNotice('')
  }

  async function saveEdit(row) {
    setNotice('')
    try {
      await request(`/v1/expenses/${row.id}/payment`, {
        method: 'PATCH',
        body: { payment_status: editStatus, amount_paid: Number(editPaid || 0) },
      })
      setEditingId(null)
      setNotice(`Updated ${expenseCode(row.id, row.transaction_date)}`)
      load()
    } catch (err) {
      setNotice(err.message || 'Unable to update payment')
    }
  }

  async function removeRow(row) {
    if (!window.confirm(`Delete ${expenseCode(row.id, row.transaction_date)}? This cannot be undone.`)) return
    setNotice('')
    try {
      await request(`/v1/expenses/${row.id}`, { method: 'DELETE' })
      setNotice(`Deleted ${expenseCode(row.id, row.transaction_date)}`)
      load()
    } catch (err) {
      setNotice(err.message || 'Unable to delete expense')
    }
  }

  async function uploadReceipt(row, file) {
    if (!file) return
    setNotice('')
    const fd = new FormData()
    fd.append('receipt', file)
    try {
      await request(`/v1/expenses/${row.id}/receipt`, { method: 'POST', body: fd })
      setNotice(`Receipt uploaded for ${expenseCode(row.id, row.transaction_date)}`)
      load()
    } catch (err) {
      setNotice(err.message || 'Unable to upload receipt')
    }
  }

  return (
    <>
      <div className="sc-page-head">
        <div>
          <h1 className="sc-h1">Expenses</h1>
          <p className="sc-subtitle">Search, filter, and manage all recorded utility and operating expenses.</p>
        </div>
        <Link to="/expenses/new" className="sc-pill-btn sc-pill-primary">
          <Icon name="add" size={18} />
          <span>New Expense</span>
        </Link>
      </div>

      {notice && (
        <div className="sc-success-box" role="status">
          <span>{notice}</span>
          <button type="button" className="sc-text-btn muted" onClick={() => setNotice('')}>Dismiss</button>
        </div>
      )}

      <section className="sc-card sc-card-pad">
        <div className="sc-filter-grid">
          <label className="sc-field sc-span-2">
            <span className="sc-label-sm">Search</span>
            <input
              className="sc-input"
              type="search"
              placeholder="Description or supplier..."
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
            />
          </label>

          <label className="sc-field">
            <span className="sc-label-sm">Category</span>
            <select className="sc-select" value={filters.category_id} onChange={(e) => updateFilter('category_id', e.target.value)}>
              <option value="">All Categories</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>

          <label className="sc-field">
            <span className="sc-label-sm">Cost Centre</span>
            <select className="sc-select" value={filters.cost_center_id} onChange={(e) => updateFilter('cost_center_id', e.target.value)}>
              <option value="">All Centres</option>
              {costCenters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>

          <label className="sc-field">
            <span className="sc-label-sm">Payment Status</span>
            <select className="sc-select" value={filters.payment_status} onChange={(e) => updateFilter('payment_status', e.target.value)}>
              <option value="">All Statuses</option>
              {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              <option value="Overdue">Overdue</option>
            </select>
          </label>

          <label className="sc-field">
            <span className="sc-label-sm">Month</span>
            <select className="sc-select" value={filters.month} onChange={(e) => updateFilter('month', e.target.value)}>
              <option value="">All Months</option>
              {monthOptions.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </label>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="button" className="sc-pill-btn sc-pill-secondary" onClick={() => setFilters(defaultFilters())}>
              Reset Filters
            </button>
          </div>
        </div>
      </section>

      {showLoading && <LoadingState label="Loading expenses..." />}

      {(!loading && error || loadExpired) && (
        <ErrorState
          title="Unable to load expenses"
          message={error || 'The request is taking longer than expected. Please retry.'}
          onRetry={load}
        />
      )}

      {!loading && !error && rows.length === 0 && (
        <EmptyState
          title="No matching expenses found"
          description="Try clearing your search or resetting the filters."
          icon="search_off"
          action={
            <button type="button" className="sc-pill-btn sc-pill-primary" onClick={() => setFilters(defaultFilters())}>
              Reset Filters
            </button>
          }
        />
      )}

      {!loading && !error && rows.length > 0 && (
        <article className="sc-card" style={{ overflow: 'hidden' }}>
          <div className="sc-card-head">
            <div>
              <h2 className="sc-h2">Recorded Expenses</h2>
              <p className="sc-hint">{rows.length} transaction{rows.length === 1 ? '' : 's'} shown</p>
            </div>
            <span className="sc-tag">{filters.month || 'All months'}</span>
          </div>
          <div className="sc-table-wrap">
            <table className="sc-table sc-expenses-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Reference</th>
                  <th>Category</th>
                  <th>Cost Centre</th>
                  <th>Description</th>
                  <th className="num">Amount</th>
                  <th className="num">Paid</th>
                  <th>Status</th>
                  <th>Due Date</th>
                  <th className="center">Receipt</th>
                  <th className="num">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{String(row.transaction_date).slice(0, 10)}</td>
                    <td className="sc-code">{expenseCode(row.id, row.transaction_date)}</td>
                    <td>{row.category_name || '-'}</td>
                    <td style={{ color: 'var(--sc-text-secondary)' }}>{row.cost_center_name || '-'}</td>
                    <td className="desc-cell" title={row.description || row.supplier || ''}>{row.description || row.supplier || '-'}</td>
                    <td className="num">{currency(row.amount)}</td>
                    <td className="num">{currency(row.amount_paid)}</td>
                    <td>{statusBadge(row)}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{row.due_date ? String(row.due_date).slice(0, 10) : '-'}</td>
                    <td className="center">
                      {row.receipt_url ? (
                        <a className="sc-text-btn" href={`${API_ORIGIN}${row.receipt_url}`} target="_blank" rel="noreferrer">
                          <Icon name="receipt" size={16} /> View
                        </a>
                      ) : (
                        <label className="sc-text-btn" style={{ cursor: 'pointer' }}>
                          <Icon name="upload_file" size={16} /> Upload
                          <input
                            type="file"
                            accept=".jpg,.jpeg,.png,.pdf"
                            style={{ display: 'none' }}
                            onChange={(e) => uploadReceipt(row, e.target.files?.[0])}
                          />
                        </label>
                      )}
                    </td>
                    <td className="num">
                      {editingId === row.id ? (
                        <div style={{ display: 'inline-flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <select className="sc-select" style={{ width: 'auto', padding: '4px 8px', fontSize: 12 }} value={editStatus} onChange={(e) => setEditStatus(e.target.value)}>
                              {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                            </select>
                            <input className="sc-input" style={{ width: 90, padding: '4px 8px', fontSize: 12 }} type="number" step="0.01" min="0" value={editPaid} onChange={(e) => setEditPaid(e.target.value)} />
                          </div>
                          <div className="sc-row-actions">
                            <button type="button" className="sc-text-btn" onClick={() => saveEdit(row)}>Save</button>
                            <button type="button" className="sc-text-btn muted" onClick={() => setEditingId(null)}>Cancel</button>
                          </div>
                        </div>
                      ) : (
                        <div className="sc-row-actions" style={{ justifyContent: 'flex-end' }}>
                          <button type="button" className="sc-text-btn" onClick={() => startEdit(row)}>Edit</button>
                          <button type="button" className="sc-text-btn danger" onClick={() => removeRow(row)}>Delete</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      )}
    </>
  )
}
