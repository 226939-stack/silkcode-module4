import { useCallback, useEffect, useMemo, useState } from 'react'
import { getBudgetSummary, getBudgetVariance, saveBudget } from '../api/budgets'
import { getCostCenters, getExpenseCategories, getUsers } from '../api/meta'
import Icon from '../components/Icon'
import { EmptyState, ErrorState, LoadingState, StateSwitch } from '../components/StitchStates'
import StatusBadge from '../components/StatusBadge'
import { currency, currentMonth, formatNumber, formatSignedRM, monthLabel, shiftMonth, toNumber } from '../utils/format'

const EMPTY_FORM = { cost_center_id: '', category_id: '', budget_amount: '', created_by: '' }

export default function Budgets() {
  const current = currentMonth()
  const months = useMemo(() => Array.from({ length: 6 }, (_, i) => shiftMonth(current, -i)), [current])
  const [month, setMonth] = useState(current)
  const [selectedMonth, setSelectedMonth] = useState(current)
  const [data, setData] = useState(null)
  const [options, setOptions] = useState({ costCenters: [], categories: [], users: [] })
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [viewState, setViewState] = useState('ready')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [summary, variance] = await Promise.all([
        getBudgetSummary(selectedMonth),
        getBudgetVariance(selectedMonth),
      ])
      setData({ summary, rows: variance.data || [] })
    } catch (err) {
      setError(err.message || 'Unable to load budgets')
    } finally {
      setLoading(false)
    }
  }, [selectedMonth])

  useEffect(() => { load() }, [load, refreshKey])

  // The View State "Loading" chip is a preview only: never leave the page stuck on it.
  useEffect(() => {
    if (viewState !== 'loading') return
    const timer = setTimeout(() => { setViewState('ready'); load() }, 4000)
    return () => clearTimeout(timer)
  }, [viewState, load])

  useEffect(() => {
    Promise.all([getCostCenters(), getExpenseCategories(), getUsers()])
      .then(([costCenters, categories, users]) => setOptions({ costCenters, categories, users }))
      .catch(() => { /* selects remain usable with empty options */ })
  }, [])

  const rows = useMemo(() => (data?.rows || []).map((r) => {
    const budget = toNumber(r.budget_amount)
    const actual = toNumber(r.actual_amount)
    const remaining = budget - actual
    const usage = budget > 0 ? (actual / budget) * 100 : 0
    return { ...r, budget, actual, remaining, usage, over: remaining < 0 }
  }), [data])

  const summary = data?.summary || {
    total_budget: '0.00',
    total_actual: '0.00',
    remaining_variance: '0.00',
    usage_percentage: '0.0',
  }
  const overRows = rows.filter((r) => r.over)
  const overTotal = overRows.reduce((sum, r) => sum + Math.abs(r.remaining), 0)

  async function handleSave(event) {
    event.preventDefault()
    setNotice('')
    const amount = Number(form.budget_amount)
    if (form.budget_amount === '' || !Number.isFinite(amount) || amount < 0) {
      setNotice('Enter a valid budget amount (0 or more).')
      return
    }
    setSaving(true)
    try {
      await saveBudget({
        cost_center_id: form.cost_center_id ? Number(form.cost_center_id) : null,
        category_id: form.category_id ? Number(form.category_id) : null,
        month: selectedMonth,
        budget_amount: amount,
        created_by: form.created_by ? Number(form.created_by) : null,
      })
      setForm((prev) => ({ ...prev, budget_amount: '' }))
      setNotice(`Budget saved for ${monthLabel(selectedMonth)}.`)
      load()
    } catch (err) {
      setNotice(err.message || 'Unable to save budget')
    } finally {
      setSaving(false)
    }
  }

  const effective = loading ? 'loading' : error ? 'error' : viewState === 'ready' && !data ? 'empty' : viewState

  return (
    <>
      <div className="sc-page-head">
        <div>
          <h1 className="sc-h1">Budgets</h1>
          <p className="sc-subtitle">Monthly budget vs actual spending across cost centres.</p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <select
            aria-label="Budget month"
            className="sc-select"
            style={{ width: 'auto', minWidth: 200 }}
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          >
            {months.map((m) => (
              <option key={m} value={m}>{monthLabel(m)} ({m})</option>
            ))}
          </select>
          <button
            type="button"
            className="sc-pill-btn sc-pill-primary"
            onClick={() => { setSelectedMonth(month); setViewState('ready'); setNotice(''); setRefreshKey((k) => k + 1) }}
          >
            <Icon name="refresh" size={18} />
            <span>Load</span>
          </button>
        </div>
      </div>

      <StateSwitch value={viewState} onChange={(v) => { setViewState(v); if (v === 'ready') load() }} />

      {effective === 'loading' && (
        <LoadingState
          label="Loading budget summary..."
          hint={viewState === 'loading' ? 'Preview state — returning to Live Data shortly.' : undefined}
        />
      )}
      {effective === 'error' && <ErrorState title="Unable to load budgets" message={error} onRetry={() => { setViewState('ready'); load() }} />}
      {effective === 'empty' && (
        <EmptyState
          title="No budgets configured"
          description="Set a monthly budget below to start monitoring actual spending against your plan."
          icon="savings"
        />
      )}

      {effective === 'ready' && data && (
        <>
          <section className="sc-three-grid" aria-label="Budget summary">
            <article className="sc-card sc-stat-card">
              <div className="sc-stat-top">
                <span className="sc-stat-label">Total Budget (MYR)</span>
                <Icon name="savings" size={20} />
              </div>
              <div>
                <p className="sc-stat-value">{formatNumber(summary.total_budget, 2)}</p>
                <p className="sc-stat-meta">{rows.length} budget lines in {selectedMonth}</p>
              </div>
            </article>
            <article className="sc-card sc-card-lime sc-stat-card">
              <div className="sc-stat-top">
                <span className="sc-stat-label">Total Actual (MYR)</span>
                <Icon name="payments" size={20} />
              </div>
              <div>
                <p className="sc-stat-value">{formatNumber(summary.total_actual, 2)}</p>
                <p className="sc-stat-meta">Budget usage: {summary.usage_percentage}%</p>
              </div>
            </article>
            <article className="sc-card sc-card-teal sc-stat-card">
              <div className="sc-stat-top">
                <span className="sc-stat-label">Remaining Variance (MYR)</span>
                <Icon name="trending_up" size={20} />
              </div>
              <div>
                <p className="sc-stat-value">{formatSignedRM(summary.remaining_variance)}</p>
                <p className="sc-stat-meta">{Number(summary.remaining_variance) >= 0 ? 'Under budget' : 'Over budget'}</p>
              </div>
            </article>
          </section>

          <article className="sc-card sc-card-pad">
            <div className="sc-stat-top" style={{ marginBottom: 12 }}>
              <span className="sc-label">Budget Utilisation</span>
              <span className="sc-tag">{summary.usage_percentage}% used</span>
            </div>
            <div className="sc-progress-track">
              <div
                className={`sc-progress-fill ${Number(summary.usage_percentage) > 100 ? 'over' : ''}`}
                style={{ width: `${Math.min(Number(summary.usage_percentage) || 0, 100)}%` }}
              />
            </div>
            {overRows.length > 0 ? (
              <div className="sc-note danger" style={{ marginTop: 16 }}>
                <Icon name="warning" size={20} />
                <p>
                  <strong>Over-budget alert:</strong> {overRows.length} budget line(s) exceeded their cap by{' '}
                  {currency(overTotal)} ({overRows.map((r) => r.cost_center_name).join(', ')}).
                </p>
              </div>
            ) : (
              <div className="sc-note success" style={{ marginTop: 16 }}>
                <Icon name="check_circle" size={20} />
                <p>All budget lines are within their monthly limits.</p>
              </div>
            )}
          </article>

          <article className="sc-card" style={{ overflow: 'hidden' }}>
            <div className="sc-card-head">
              <div>
                <h2 className="sc-h2">Budget vs Actual ({selectedMonth})</h2>
                <p className="sc-hint">Variance = Budget − Actual · negative values indicate overspending</p>
              </div>
              <span className="sc-tag">{rows.length} lines</span>
            </div>
            {rows.length ? (
              <div className="sc-table-wrap">
                <table className="sc-table">
                  <thead>
                    <tr>
                      <th>Cost Centre</th>
                      <th>Category</th>
                      <th className="num">Budget (MYR)</th>
                      <th className="num">Actual (MYR)</th>
                      <th className="num">Usage %</th>
                      <th className="num">Variance (MYR)</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={`${r.cost_center_id}-${r.category_id}`} className={r.over ? 'sc-row-over' : 'sc-row-under'}>
                        <td>{r.cost_center_name || '-'}</td>
                        <td style={{ color: 'var(--sc-text-secondary)' }}>{r.category_name || '-'}</td>
                        <td className="num">{formatNumber(r.budget, 2)}</td>
                        <td className="num">{formatNumber(r.actual, 2)}</td>
                        <td className="num">{r.usage.toFixed(1)}%</td>
                        <td className="num">{formatSignedRM(r.remaining)}</td>
                        <td>
                          {r.over ? (
                            <span className="sc-badge sc-badge-overdue">
                              {`${((r.remaining / r.budget) * 100).toFixed(1)}% Over`}
                            </span>
                          ) : (
                            <span className="sc-badge sc-badge-paid">
                              {`+${((r.remaining / r.budget) * 100).toFixed(1)}%`}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="sc-card-body sc-hint">No budget lines for {monthLabel(selectedMonth)}.</p>
            )}
          </article>

          <article className="sc-card sc-card-pad">
            <h2 className="sc-h2" style={{ marginBottom: 4 }}>Update Monthly Budget</h2>
            <p className="sc-hint" style={{ marginBottom: 16 }}>
              Saving an existing cost centre + category combination updates its budget for {monthLabel(selectedMonth)}.
            </p>
            <form className="sc-inline-form row" onSubmit={handleSave}>
              <label className="sc-field">
                <span className="sc-label-sm">Cost Centre</span>
                <select
                  className="sc-select"
                  value={form.cost_center_id}
                  onChange={(e) => setForm((prev) => ({ ...prev, cost_center_id: e.target.value }))}
                >
                  <option value="">All cost centres</option>
                  {options.costCenters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label className="sc-field">
                <span className="sc-label-sm">Category</span>
                <select
                  className="sc-select"
                  value={form.category_id}
                  onChange={(e) => setForm((prev) => ({ ...prev, category_id: e.target.value }))}
                >
                  <option value="">All categories</option>
                  {options.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label className="sc-field">
                <span className="sc-label-sm">Budget Amount (MYR)</span>
                <input
                  className="sc-input"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="e.g. 4500.00"
                  value={form.budget_amount}
                  onChange={(e) => setForm((prev) => ({ ...prev, budget_amount: e.target.value }))}
                />
              </label>
              <label className="sc-field">
                <span className="sc-label-sm">Created By</span>
                <select
                  className="sc-select"
                  value={form.created_by}
                  onChange={(e) => setForm((prev) => ({ ...prev, created_by: e.target.value }))}
                >
                  <option value="">Not specified</option>
                  {options.users.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
                </select>
              </label>
              <button type="submit" className="sc-pill-btn sc-pill-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Budget'}
              </button>
            </form>
            {notice && (
              <p className="sc-hint" style={{ marginTop: 12, color: notice.startsWith('Budget saved') ? 'var(--sc-success)' : 'var(--sc-danger)' }}>
                {notice}
              </p>
            )}
          </article>
        </>
      )}
    </>
  )
}
