import { useCallback, useEffect, useMemo, useState } from 'react'
import { request } from '../api/client'
import { listExpenses } from '../api/expenses'
import { getUsers } from '../api/meta'
import Icon from '../components/Icon'
import { EmptyState, ErrorState, LoadingState, StateSwitch } from '../components/StitchStates'
import { usePageState } from '../hooks/usePageState'
import StatusBadge from '../components/StatusBadge'
import { currency, currentMonth, expenseCode, formatDate, formatDateTime } from '../utils/format'

export default function Approvals() {
  const [data, setData] = useState(null)
  const [expenses, setExpenses] = useState([])
  const [users, setUsers] = useState([])
  const [form, setForm] = useState({ expense_id: '', action: 'Approved', remarks: '' })
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [approvals, expenseRes, userRes] = await Promise.all([
        request('/v1/approvals'),
        listExpenses({ month: currentMonth() }),
        getUsers(),
      ])
      const expenseList = expenseRes.data || []
      setData(approvals.data || [])
      setExpenses(expenseList)
      setUsers(userRes || [])
      setForm((prev) => ({ ...prev, expense_id: prev.expense_id || (expenseList[0] ? String(expenseList[0].id) : '') }))
    } catch (err) {
      setError(err.message || 'Unable to load approval records')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load, refreshKey])

  const roleUser = useMemo(() => {
    try {
      const role = localStorage.getItem('silkcode_demo_role') || 'Approver'
      return users.find((u) => u.role === role) || users.find((u) => u.role === 'Approver') || users[0] || null
    } catch {
      return users[0] || null
    }
  }, [users])

  async function handleSubmit(event) {
    event.preventDefault()
    setNotice('')
    if (!form.expense_id) {
      setNotice('Select an expense first.')
      return
    }
    setSaving(true)
    try {
      const created = await request('/v1/approvals', {
        method: 'POST',
        body: {
          expense_id: Number(form.expense_id),
          action: form.action,
          acted_by: roleUser ? Number(roleUser.id) : null,
          remarks: form.remarks.trim() || null,
        },
      })
      setForm((prev) => ({ ...prev, remarks: '' }))
      setNotice(`Recorded ${created.action.toLowerCase()} for ${created.expense_code}.`)
      load()
    } catch (err) {
      setNotice(err.message || 'Unable to record approval')
    } finally {
      setSaving(false)
    }
  }

  const { viewState, setViewState, effective, loadingPreview } = usePageState({
    loading, error, isEmpty: !data, onRefresh: load
  })

  return (
    <>
      <div className="sc-page-head">
        <div>
          <h1 className="sc-h1">Expense Approvals (Simplified)</h1>
          <p className="sc-subtitle">Review approval records for operating expenses.</p>
        </div>
      </div>

      <StateSwitch value={viewState} onChange={(v) => { setViewState(v); if (v === 'ready') load() }} />

      {effective === 'loading' && (
        <LoadingState
          label="Loading approval records..."
          hint={loadingPreview ? 'Preview state — returning to Live Data shortly.' : undefined}
        />
      )}
      {effective === 'error' && <ErrorState title="Unable to load approvals" message={error} onRetry={() => { setViewState('ready'); load() }} />}
      {effective === 'empty' && (
        <EmptyState title="No approval records yet" description="Record an approval below to create an audit entry." icon="verified" />
      )}

      {effective === 'ready' && data && (
        <>
          <div className="sc-note teal">
            <Icon name="info" size={20} />
            <p>Prototype only: this simplified approval log records <code>approved_by</code> and role from the demo switcher.</p>
          </div>

          <article className="sc-card sc-card-pad">
            <h2 className="sc-h2" style={{ marginBottom: 4 }}>Record Approval Action</h2>
            <p className="sc-hint" style={{ marginBottom: 16 }}>
              Acting as {roleUser ? `${roleUser.name} (${roleUser.role})` : 'demo user'} · no full authentication in this prototype.
            </p>
            <form className="sc-inline-form row" onSubmit={handleSubmit}>
              <label className="sc-field" style={{ '--sc-flex': '2 1 240px' }}>
                <span className="sc-label-sm">Expense</span>
                <select
                  className="sc-select"
                  value={form.expense_id}
                  onChange={(e) => setForm((prev) => ({ ...prev, expense_id: e.target.value }))}
                >
                  {expenses.map((exp) => (
                    <option key={exp.id} value={exp.id}>
                      {expenseCode(exp.id, exp.transaction_date)} · {exp.description || exp.category_name} · {currency(exp.amount)}
                    </option>
                  ))}
                  {!expenses.length && <option value="">No expenses this month</option>}
                </select>
              </label>
              <label className="sc-field" style={{ '--sc-flex': '1 1 130px' }}>
                <span className="sc-label-sm">Action</span>
                <select
                  className="sc-select"
                  value={form.action}
                  onChange={(e) => setForm((prev) => ({ ...prev, action: e.target.value }))}
                >
                  <option value="Submitted">Submitted</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </label>
              <label className="sc-field" style={{ '--sc-flex': '1.5 1 180px' }}>
                <span className="sc-label-sm">Remarks</span>
                <input
                  className="sc-input"
                  type="text"
                  placeholder="e.g. Verified against meter reading"
                  value={form.remarks}
                  onChange={(e) => setForm((prev) => ({ ...prev, remarks: e.target.value }))}
                />
              </label>
              <button type="submit" className="sc-pill-btn sc-pill-primary" disabled={saving || !form.expense_id}>
                {saving ? 'Saving...' : 'Record Action'}
              </button>
            </form>
            {notice && (
              <p className="sc-hint" style={{ marginTop: 12, color: notice.startsWith('Recorded') ? 'var(--sc-success)' : 'var(--sc-danger)' }}>
                {notice}
              </p>
            )}
          </article>

          <article className="sc-card" style={{ overflow: 'hidden' }}>
            <div className="sc-card-head">
              <div>
                <h2 className="sc-h2">Approval Log</h2>
                <p className="sc-hint">Audit trail of submitted, approved and rejected expenses</p>
              </div>
              <span className="sc-tag">{data.length} record(s)</span>
            </div>
            {viewState === 'empty' ? (
              <p className="sc-card-body sc-hint">No approval records to display.</p>
            ) : (
              <div className="sc-table-wrap">
                <table className="sc-table">
                  <thead>
                    <tr>
                      <th>Expense</th>
                      <th>Submitted By</th>
                      <th>Approved By</th>
                      <th>Status</th>
                      <th>Time</th>
                      <th>Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.map((row) => (
                      <tr key={row.id}>
                        <td>
                          <span className="sc-code">{row.expense_code}</span> · {row.description || '-'} ({currency(row.amount)})
                        </td>
                        <td>{row.submitted_by_name || '-'}{row.submitted_by_role ? ` (${row.submitted_by_role})` : ''}</td>
                        <td>{row.approved_by_name ? `${row.approved_by_name}${row.approved_by_role ? ` (${row.approved_by_role})` : ''}` : '—'}</td>
                        <td><StatusBadge status={row.status} /></td>
                        <td style={{ whiteSpace: 'nowrap' }}>{formatDate(formatDateTime(row.acted_at).slice(0, 10))}</td>
                        <td style={{ color: 'var(--sc-text-secondary)' }}>{row.remarks || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </article>
        </>
      )}
    </>
  )
}
