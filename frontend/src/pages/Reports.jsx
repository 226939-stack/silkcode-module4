import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Bar, BarChart, CartesianGrid, Cell, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts'
import {
  downloadExport, getByCategory, getByCostCenter, getMonthlyReport
} from '../api/reports'
import Icon from '../components/Icon'
import { EmptyState, ErrorState, LoadingState, StateSwitch } from '../components/StitchStates'
import { usePageState } from '../hooks/usePageState'
import StatusBadge from '../components/StatusBadge'
import { currentMonth, formatNumber, monthLabel, shiftMonth } from '../utils/format'

const CHART_COLORS = ['#FFB38A', '#14B8A6', '#A3E635', '#FFC4A3', '#94A3B8', '#C4B5FD', '#F9A8D4']

function shortLabel(name, max = 13) {
  const text = String(name || '')
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

export default function Reports() {
  const current = currentMonth()
  const [month, setMonth] = useState(current)
  const [selectedMonth, setSelectedMonth] = useState(current)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [exporting, setExporting] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const months = useMemo(() => Array.from({ length: 6 }, (_, i) => shiftMonth(current, -i)), [current])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [monthly, categories, centres] = await Promise.all([
        getMonthlyReport(selectedMonth),
        getByCategory(selectedMonth),
        getByCostCenter(selectedMonth),
      ])
      setData({
        monthly,
        categories: (categories.data || []).map((r) => ({ ...r, total_amount: Number(r.total_amount || 0) })),
        centres: (centres.data || []).map((r) => ({ ...r, total_amount: Number(r.total_amount || 0) })),
      })
    } catch (err) {
      setError(err.message || 'Unable to load monthly report')
    } finally {
      setLoading(false)
    }
  }, [selectedMonth])

  useEffect(() => { load() }, [load, refreshKey])

  async function handleExport(kind) {
    setExporting(kind)
    setNotice('')
    try {
      const filename = await downloadExport(kind, selectedMonth)
      setNotice(`Downloaded ${filename}`)
    } catch (err) {
      setNotice(err.message || `Unable to export ${kind.toUpperCase()}`)
    } finally {
      setExporting('')
    }
  }

  const { viewState, setViewState, effective, loadingPreview } = usePageState({
    loading, error, isEmpty: !data, onRefresh: load
  })
  const hasExpenses = Boolean(data && Number(data.monthly.expense_count) > 0)
  const centreTotal = data ? data.centres.reduce((sum, r) => sum + Number(r.total_amount || 0), 0) : 0

  return (
    <>
      <div className="sc-page-head">
        <div>
          <h1 className="sc-h1">Reports</h1>
          <p className="sc-subtitle">Monthly breakdown by expense category and cost centre.</p>
        </div>
      </div>

      <StateSwitch value={viewState} onChange={(v) => { setViewState(v); if (v === 'ready') load() }} />

      <section className="sc-card sc-card-pad">
        <div className="sc-inline-form row">
          <label className="sc-field" style={{ '--sc-flex': '1 1 220px' }}>
            <span className="sc-label-sm">Report Month (YYYY-MM)</span>
            <select
              className="sc-select"
              aria-label="Report month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            >
              {months.map((m) => (
                <option key={m} value={m}>{monthLabel(m)} ({m})</option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="sc-pill-btn sc-pill-primary"
            onClick={() => { setSelectedMonth(month); setViewState('ready'); setNotice(''); setRefreshKey((k) => k + 1) }}
          >
            <Icon name="refresh" size={18} />
            <span>Load</span>
          </button>
          <div className="sc-export-actions" style={{ marginLeft: 'auto' }}>
            <button type="button" className="sc-pill-btn sc-pill-secondary" disabled={Boolean(exporting)} onClick={() => handleExport('pdf')}>
              <Icon name="picture_as_pdf" size={18} />
              <span>{exporting === 'pdf' ? 'Exporting...' : 'Export PDF'}</span>
            </button>
            <button type="button" className="sc-pill-btn sc-pill-secondary" disabled={Boolean(exporting)} onClick={() => handleExport('excel')}>
              <Icon name="download" size={18} />
              <span>{exporting === 'excel' ? 'Exporting...' : 'Export Excel'}</span>
            </button>
            <button type="button" className="sc-pill-btn sc-pill-secondary" disabled={Boolean(exporting)} onClick={() => handleExport('csv')}>
              <Icon name="download" size={18} />
              <span>{exporting === 'csv' ? 'Exporting...' : 'Export CSV'}</span>
            </button>
          </div>
        </div>
        {notice && (
          <p className="sc-hint" style={{ marginTop: 12, color: notice.startsWith('Downloaded') ? 'var(--sc-success)' : 'var(--sc-danger)' }}>
            {notice}
          </p>
        )}
      </section>

      {effective === 'loading' && (
        <LoadingState
          label="Loading monthly report..."
          hint={loadingPreview ? 'Preview state — returning to Live Data shortly.' : undefined}
        />
      )}
      {effective === 'error' && <ErrorState title="Unable to load report" message={error} onRetry={() => { setViewState('ready'); load() }} />}
      {effective === 'empty' && (
        <EmptyState
          title="No report data available"
          description={`No expenses were recorded in ${selectedMonth}. Select another month or record a new expense.`}
          icon="bar_chart"
        />
      )}

      {effective === 'ready' && data && !hasExpenses && (
        <EmptyState
          title={`No expenses in ${monthLabel(selectedMonth)}`}
          description="Export buttons remain available for the selected period, or choose a month with recorded expenses."
          icon="bar_chart"
        />
      )}

      {effective === 'ready' && data && hasExpenses && (
        <>
          <section className="sc-three-grid" aria-label="Monthly summary">
            <article className="sc-card sc-stat-card">
              <div className="sc-stat-top">
                <span className="sc-stat-label">Total Expenses (MYR)</span>
                <Icon name="payments" size={20} />
              </div>
              <div>
                <p className="sc-stat-value">{formatNumber(data.monthly.total_amount, 2)}</p>
                <p className="sc-stat-meta">{data.monthly.expense_count} transactions in {selectedMonth}</p>
              </div>
            </article>
            <article className="sc-card sc-card-teal sc-stat-card">
              <div className="sc-stat-top">
                <span className="sc-stat-label">Total Paid (MYR)</span>
                <Icon name="check_circle" size={20} />
              </div>
              <div>
                <p className="sc-stat-value">{formatNumber(data.monthly.total_paid, 2)}</p>
                <p className="sc-stat-meta">Recorded payments for the month</p>
              </div>
            </article>
            <article className="sc-card sc-card-pink sc-stat-card">
              <div className="sc-stat-top">
                <span className="sc-stat-label">Outstanding (MYR)</span>
                <Icon name="schedule" size={20} />
              </div>
              <div>
                <p className="sc-stat-value">{formatNumber(data.monthly.total_outstanding, 2)}</p>
                <p className="sc-stat-meta">Remaining balance to be paid</p>
              </div>
            </article>
          </section>

          <div className="sc-chart-grid">
            <article className="sc-card">
              <div className="sc-card-head">
                <div>
                  <h2 className="sc-h2">Expenses By Category</h2>
                  <p className="sc-hint">Total amount (MYR) per category</p>
                </div>
                <span className="sc-tag">{data.categories.length} categories</span>
              </div>
              <div className="sc-card-body">
                <div className="sc-chart-box tall">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.categories} margin={{ top: 16, right: 12, left: 0, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="4 4" stroke="#E6E6E2" vertical={false} />
                      <XAxis dataKey="category_name" tickFormatter={(v) => shortLabel(v, 12)} tick={{ fontSize: 11, fill: '#57534E' }} interval={0} />
                      <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} tickFormatter={(v) => formatNumber(v, 0)} width={48} />
                      <Tooltip formatter={(v) => `MYR ${formatNumber(v, 2)}`} />
                      <Bar dataKey="total_amount" name="Amount (MYR)" fill="#FFB38A" radius={[8, 8, 0, 0]} maxBarSize={56} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </article>

            <article className="sc-card">
              <div className="sc-card-head">
                <div>
                  <h2 className="sc-h2">Expenses By Cost Centre</h2>
                  <p className="sc-hint">Share of total monthly spend</p>
                </div>
                <span className="sc-tag">{data.centres.length} centres</span>
              </div>
              <div className="sc-card-body">
                <div className="sc-chart-box tall">
                  <div className="sc-donut-wrap" style={{ height: '100%' }}>
                    <div style={{ width: 180, height: 180, flexShrink: 0 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={data.centres}
                            dataKey="total_amount"
                            nameKey="cost_center_name"
                            cx="50%"
                            cy="50%"
                            innerRadius={48}
                            outerRadius={78}
                            paddingAngle={2}
                            isAnimationActive={false}
                          >
                            {data.centres.map((entry, idx) => (
                              <Cell key={entry.cost_center_id || idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(v) => `MYR ${formatNumber(v, 2)}`} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="sc-legend" style={{ maxWidth: 220 }}>
                      {data.centres.map((row, idx) => (
                        <div className="sc-legend-row" key={row.cost_center_id || idx}>
                          <span className="sc-legend-label">
                            <span className="sc-legend-dot" style={{ background: CHART_COLORS[idx % CHART_COLORS.length] }} />
                            <span>{row.cost_center_name}</span>
                          </span>
                          <span className="sc-legend-pct">
                            {centreTotal > 0 ? `${((Number(row.total_amount) / centreTotal) * 100).toFixed(1)}%` : '0.0%'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </article>
          </div>

          <article className="sc-card" style={{ overflow: 'hidden' }}>
            <div className="sc-card-head">
              <div>
                <h2 className="sc-h2">Monthly Summary by Payment Status</h2>
                <p className="sc-hint">{monthLabel(selectedMonth)} ({selectedMonth}) · Currency: MYR</p>
              </div>
              <span className="sc-tag">Exports include Expense Code and all amounts</span>
            </div>
            <div className="sc-table-wrap">
              <table className="sc-table" style={{ minWidth: 420 }}>
                <thead>
                  <tr>
                    <th>Status</th>
                    <th className="num">Transactions</th>
                    <th className="num">Amount (MYR)</th>
                    <th className="num">Share</th>
                  </tr>
                </thead>
                <tbody>
                  {(data.monthly.by_payment_status || []).map((row) => (
                    <tr key={row.payment_status}>
                      <td><StatusBadge status={row.payment_status} /></td>
                      <td className="num">{row.expense_count}</td>
                      <td className="num">{formatNumber(row.total_amount, 2)}</td>
                      <td className="num">
                        {Number(data.monthly.total_amount) > 0
                          ? `${((Number(row.total_amount) / Number(data.monthly.total_amount)) * 100).toFixed(1)}%`
                          : '0.0%'}
                      </td>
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
