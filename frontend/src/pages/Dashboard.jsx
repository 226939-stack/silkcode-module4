import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { request } from '../api/client'
import { listExpenses } from '../api/expenses'
import Icon from '../components/Icon'
import { EmptyState, ErrorState, LoadingState, StateSwitch } from '../components/StitchStates'
import { usePageState } from '../hooks/usePageState'
import { currency, currentMonth, expenseCode, formatNumber, monthLabel, shiftMonth } from '../utils/format'

const PAYMENT_BADGE = {
  Paid: 'sc-badge-paid',
  Pending: 'sc-badge-pending',
  'Partially Paid': 'sc-badge-partial',
  Approved: 'sc-badge-approved',
}

function statusBadge(expense) {
  if (expense.is_overdue) return <span className="sc-badge sc-badge-overdue">Overdue</span>
  return <span className={`sc-badge ${PAYMENT_BADGE[expense.payment_status] || 'sc-badge-pending'}`}>
    {expense.payment_status || 'Pending'}
  </span>
}

function TrendChart({ data }) {
  const maxValue = Math.max(5000, ...data.map((d) => Number(d.total_amount || 0)))
  const scaleMax = Math.ceil(maxValue / 5000) * 5000
  const plotTop = 30
  const plotBottom = 260
  const plotHeight = plotBottom - plotTop
  const slot = 90
  const startX = 60
  const barWidth = 52

  return (
    <svg viewBox="0 0 640 300" style={{ width: '100%', height: 'auto', maxHeight: 300 }} role="img" aria-label="6-month operating expense trend">
      {[0, 1, 2, 3, 4].map((i) => {
        const y = plotTop + (plotHeight / 4) * i
        const label = ((scaleMax / 4) * (4 - i)) / 1000
        return (
          <g key={i}>
            <line x1={startX} y1={y} x2={620} y2={y} stroke={i === 4 ? '#CBD5E1' : '#E6E6E2'} strokeDasharray={i === 4 ? undefined : '4 4'} />
            <text x={startX - 8} y={y + 4} textAnchor="end" fill="#6B7280" fontSize="11" fontFamily="DM Sans">
              {label === 0 ? '0' : `${label}k`}
            </text>
          </g>
        )
      })}
      {data.map((point, idx) => {
        const value = Number(point.total_amount || 0)
        const h = Math.max(value > 0 ? 3 : 0, (value / scaleMax) * plotHeight)
        const y = plotBottom - h
        const x = startX + 25 + idx * slot
        const isLast = idx === data.length - 1
        const isPrev = idx === data.length - 2
        const fill = isLast ? '#FFB38A' : isPrev ? '#94A3B8' : '#CBD5E1'
        return (
          <g key={point.month}>
            <rect x={x} y={y} width={barWidth} height={h} rx="10" fill={fill} />
            <text x={x + barWidth / 2} y={Math.max(y - 8, 16)} textAnchor="middle" fill={isLast ? '#C9643B' : '#1C1917'} fontSize="11" fontWeight={isLast ? '700' : '600'} fontFamily="DM Sans">
              {formatNumber(value, value % 1 ? 2 : 0)}
            </text>
            <text x={x + barWidth / 2} y="282" textAnchor="middle" fill={isLast ? '#1C1917' : '#6B7280'} fontSize="12" fontWeight={isLast ? '600' : '400'} fontFamily="DM Sans">
              {point.month}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export default function Dashboard() {
  const current = currentMonth()
  const [month, setMonth] = useState(current)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const months = useMemo(
    () => Array.from({ length: 6 }, (_, i) => shiftMonth(current, -i)),
    [current]
  )

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [monthly, budget, trend, reminders, expenses] = await Promise.all([
        request(`/v1/reports/monthly?month=${month}`),
        request(`/v1/budgets/summary?month=${month}`),
        request(`/v1/reports/trend?end_month=${month}&months=6`),
        request('/v1/reminders?days=10'),
        listExpenses({ month }),
      ])
      const outstanding = (rows) => (rows || []).reduce(
        (sum, row) => sum + Math.max(Number(row.amount || 0) - Number(row.amount_paid || 0), 0),
        0
      )
      setData({
        monthly,
        budget,
        trend: trend.data || [],
        upcoming: reminders.upcoming || [],
        overdue: reminders.overdue || [],
        pendingAmount: outstanding(reminders.upcoming),
        overdueAmount: outstanding(reminders.overdue),
        recent: (expenses.data || []).slice(0, 5),
      })
    } catch (err) {
      setError(err.message || 'Unable to load dashboard data')
    } finally {
      setLoading(false)
    }
  }, [month])

  useEffect(() => { load() }, [load, refreshKey])

  const { viewState, setViewState, effective, loadingPreview } = usePageState({
    loading, error, isEmpty: !data, onRefresh: load
  })

  return (
    <>
      <div className="sc-page-head">
        <div>
          <h1 className="sc-h1">Dashboard</h1>
          <p className="sc-subtitle">Monthly utilities and operating expenses overview for IKES Nanding.</p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <select
            aria-label="Select month"
            className="sc-select"
            style={{ width: 'auto', minWidth: 200 }}
            value={month}
            onChange={(e) => { setMonth(e.target.value); setViewState('ready') }}
          >
            {months.map((m) => (
              <option key={m} value={m}>{monthLabel(m)} ({m})</option>
            ))}
          </select>
          <button type="button" className="sc-pill-btn sc-pill-secondary" onClick={() => setRefreshKey((k) => k + 1)}>
            <Icon name="refresh" size={18} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <StateSwitch value={viewState} onChange={(v) => { setViewState(v); if (v === 'ready') load() }} />

      {effective === 'loading' && (
        <LoadingState
          label="Loading monthly dashboard data..."
          hint={loadingPreview ? 'Preview state — returning to Live Data shortly.' : undefined}
        />
      )}

      {effective === 'error' && (
        <ErrorState
          title="Unable to load dashboard summary"
          message={error || 'Please check your connection and try again.'}
          onRetry={() => { setViewState('ready'); load() }}
        />
      )}

      {effective === 'empty' && (
        <EmptyState
          title="No expenses recorded for this month"
          description="Start by recording a utility bill or operating expense for IKES Nanding."
          icon="inbox"
          action={
            <Link to="/expenses/new" className="sc-pill-btn sc-pill-primary">
              <Icon name="add" size={18} />
              <span>Record First Expense</span>
            </Link>
          }
        />
      )}

      {effective === 'ready' && data && (
        <>
          <section className="sc-stat-grid" aria-label="Key metrics">
            <Link to="/expenses" className="sc-card sc-stat-card">
              <div className="sc-stat-top">
                <span className="sc-stat-label">Total Expenses (MYR)</span>
                <Icon name="payments" size={20} />
              </div>
              <div>
                <p className="sc-stat-value">{formatNumber(data.monthly.total_amount, 2)}</p>
                <p className="sc-stat-meta">{data.monthly.expense_count} transactions in {month}</p>
              </div>
            </Link>

            <Link to="/budgets" className="sc-card sc-card-lime sc-stat-card">
              <div className="sc-stat-top">
                <span className="sc-stat-label">Budget Usage (%)</span>
                <Icon name="pie_chart" size={20} />
              </div>
              <div>
                <p className="sc-stat-value">{data.budget.usage_percentage}%</p>
                <p className="sc-stat-meta">{currency(data.budget.total_budget)} monthly cap</p>
              </div>
            </Link>

            <Link to="/payments" className="sc-card sc-card-teal sc-stat-card">
              <div className="sc-stat-top">
                <span className="sc-stat-label">Pending Payments</span>
                <Icon name="schedule" size={20} />
              </div>
              <div>
                <p className="sc-stat-value">{currency(data.pendingAmount)}</p>
                <p className="sc-stat-meta">{data.upcoming.length} bills due soon</p>
              </div>
            </Link>

            <Link to="/payments" className="sc-card sc-card-pink sc-stat-card">
              <div className="sc-stat-top">
                <span className="sc-stat-label">Overdue Bills</span>
                <Icon name="warning" size={20} />
              </div>
              <div>
                <p className="sc-stat-value">{currency(data.overdueAmount)}</p>
                <p className="sc-stat-meta">{data.overdue.length} bills past due date</p>
              </div>
            </Link>
          </section>

          <div className="sc-two-col">
            <article className="sc-card">
              <div className="sc-card-head">
                <div>
                  <h2 className="sc-h2">Monthly Expense Trend</h2>
                  <p className="sc-hint">6-month operating expense total (MYR)</p>
                </div>
                <span className="sc-tag">
                  {data.trend.length ? `${monthLabel(data.trend[0].month).slice(0, 3)} – ${monthLabel(data.trend[data.trend.length - 1].month).slice(0, 3)} ${data.trend[data.trend.length - 1].month.slice(0, 4)}` : monthLabel(month)}
                </span>
              </div>
              <div className="sc-card-body">
                {data.trend.length ? <TrendChart data={data.trend} /> : <p className="sc-hint">No trend data available.</p>}
              </div>
            </article>

            <article className="sc-card sc-card-pad" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 24 }}>
              <div>
                <h2 className="sc-h2">Quick Actions</h2>
                <p className="sc-hint">Jump directly to common tasks</p>
              </div>
              <div className="sc-quick-list">
                <Link to="/expenses/new" className="sc-quick-btn primary">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Icon name="add_circle" size={20} />New Expense</span>
                  <Icon name="arrow_forward" size={18} />
                </Link>
                <Link to="/allocation" className="sc-quick-btn">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Icon name="account_tree" size={20} />Run Allocation</span>
                  <Icon name="arrow_forward" size={18} />
                </Link>
                <Link to="/reports" className="sc-quick-btn">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Icon name="bar_chart" size={20} />View Reports</span>
                  <Icon name="arrow_forward" size={18} />
                </Link>
              </div>
              <p className="sc-hint" style={{ paddingTop: 8, borderTop: '1px solid rgba(255,255,255,0.5)' }}>
                Tip: Upload receipts within 7 days of bill payment.
              </p>
            </article>
          </div>

          <article className="sc-card" style={{ overflow: 'hidden' }}>
            <div className="sc-card-head">
              <div>
                <h2 className="sc-h2">Recent Expenses</h2>
                <p className="sc-hint">Last 5 recorded transactions</p>
              </div>
              <Link to="/expenses" className="sc-text-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                View all expenses <Icon name="arrow_forward" size={18} />
              </Link>
            </div>
            <div className="sc-table-wrap">
              <table className="sc-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Reference</th>
                    <th>Category</th>
                    <th>Cost Centre</th>
                    <th className="num">Amount (MYR)</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent.map((exp) => (
                    <tr key={exp.id}>
                      <td style={{ whiteSpace: 'nowrap' }}>{String(exp.transaction_date).slice(0, 10)}</td>
                      <td className="sc-code">{expenseCode(exp.id, exp.transaction_date)}</td>
                      <td>{exp.category_name || '-'}</td>
                      <td style={{ color: 'var(--sc-text-secondary)' }}>{exp.cost_center_name || '-'}</td>
                      <td className="num">{formatNumber(exp.amount, 2)}</td>
                      <td>{statusBadge(exp)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        </>
      )}
    </>
  )
}
