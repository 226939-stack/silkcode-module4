import { useCallback, useMemo, useState } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import PageHeader from '../components/PageHeader'
import Panel from '../components/Panel'
import StatCard from '../components/StatCard'
import StatusBadge from '../components/StatusBadge'
import MonthNav from '../components/MonthNav'
import StateBlock from '../components/StateBlock'
import { useAsyncData } from '../hooks/useAsyncData'
import {
  getMonthlyReport,
  getByCategory,
  getByCostCenter,
  exportExcelUrl,
  exportCsvUrl,
} from '../api/reports'
import { CHART_COLORS, currentMonth, formatRM, formatNumber, monthLabel, toNumber } from '../utils/format'
import { downloadMonthlyReportPdf } from '../utils/pdfReport'
import '../styles/m4.css'

const STATUS_ORDER = ['Paid', 'Partially Paid', 'Approved', 'Pending']
const TOOLTIP_STYLE = { borderRadius: 10, borderColor: '#dfe6e2', fontSize: 12.5 }

export default function Reports() {
  const [month, setMonth] = useState(currentMonth())
  const [exporting, setExporting] = useState(false)

  const loadReport = useCallback(async () => {
    const [monthly, byCategory, byCostCenter] = await Promise.all([
      getMonthlyReport(month),
      getByCategory(month),
      getByCostCenter(month),
    ])
    return {
      monthly,
      byCategory: byCategory.data || [],
      byCostCenter: byCostCenter.data || [],
    }
  }, [month])

  const { loading, error, data, reload } = useAsyncData(loadReport, month)

  const categoryRows = useMemo(
    () => (data?.byCategory || []).map((row) => ({ ...row, value: toNumber(row.total_amount) })),
    [data]
  )
  const centerRows = useMemo(
    () => (data?.byCostCenter || []).map((row) => ({ ...row, value: toNumber(row.total_amount) })),
    [data]
  )
  const statusRows = useMemo(() => {
    const rows = data?.monthly?.by_payment_status || []
    return [...rows].sort(
      (a, b) => STATUS_ORDER.indexOf(a.payment_status) - STATUS_ORDER.indexOf(b.payment_status)
    )
  }, [data])

  const total = toNumber(data?.monthly?.total_amount)
  const paid = toNumber(data?.monthly?.total_paid)
  const outstanding = toNumber(data?.monthly?.total_outstanding)
  const count = toNumber(data?.monthly?.expense_count)
  const hasData = count > 0

  async function handleExportPdf() {
    if (!data || exporting) return
    setExporting(true)
    try {
      await downloadMonthlyReportPdf({ month, ...data })
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="m4-page">
      <PageHeader
        eyebrow="F08 · Monthly Reports & Analytics"
        title="Monthly Reports"
        subtitle="Compare monthly spending by category and cost centre, review payment status and export a report for management."
        actions={
          <div className="m4-toolbar">
            <MonthNav value={month} onChange={setMonth} />
            <a className="m4-btn m4-btn-secondary" href={exportCsvUrl(month)}>
              CSV
            </a>
            <a className="m4-btn m4-btn-secondary" href={exportExcelUrl(month)}>
              Excel
            </a>
            <button
              type="button"
              className="m4-btn"
              onClick={handleExportPdf}
              disabled={!data || exporting}
            >
              {exporting ? 'Preparing PDF...' : 'Export PDF report'}
            </button>
          </div>
        }
      />

      <StateBlock loading={loading} error={error} onRetry={reload}>
        {data && (
          <>
            <div className="m4-grid m4-grid-4 m4-section">
              <StatCard
                label="Total expenses"
                value={formatRM(total)}
                hint={`${monthLabel(month)} · ${formatNumber(count)} transaction(s)`}
              />
              <StatCard
                label="Amount paid"
                value={formatRM(paid)}
                hint={total > 0 ? `${((paid / total) * 100).toFixed(1)}% of total` : '-'}
                tone="good"
              />
              <StatCard
                label="Outstanding"
                value={formatRM(outstanding)}
                hint="Unpaid or partly paid expenses"
                tone={outstanding > 0 ? 'warn' : 'good'}
              />
              <StatCard
                label="Average per transaction"
                value={count > 0 ? formatRM(total / count) : 'RM 0.00'}
                hint="Total expenses ÷ transactions"
              />
            </div>

            <div className="m4-grid m4-grid-2 m4-section">
              <Panel
                title="Spending by Category"
                subtitle="Total expense amount per expense category (MYR)"
              >
                {categoryRows.length === 0 ? (
                  <div className="m4-state m4-state-empty">
                    No expenses recorded for {monthLabel(month)}.
                  </div>
                ) : (
                  <div
                    className="m4-chart"
                    style={{ height: Math.max(240, categoryRows.length * 34 + 40) }}
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={categoryRows}
                        layout="vertical"
                        margin={{ top: 4, right: 18, bottom: 4, left: 8 }}
                        barSize={15}
                      >
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5ece8" />
                        <XAxis
                          type="number"
                          tick={{ fontSize: 11, fill: '#667871' }}
                          tickFormatter={(value) => formatNumber(value)}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          type="category"
                          dataKey="category_name"
                          width={128}
                          tick={{ fontSize: 11.5, fill: '#33463f' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          formatter={(value) => [formatRM(value), 'Amount']}
                          contentStyle={TOOLTIP_STYLE}
                          cursor={{ fill: 'rgba(14, 107, 80, 0.06)' }}
                        />
                        <Bar dataKey="value" name="Amount" radius={[0, 5, 5, 0]}>
                          {categoryRows.map((row, index) => (
                            <Cell
                              key={row.category_id ?? index}
                              fill={CHART_COLORS[index % CHART_COLORS.length]}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </Panel>

              <Panel
                title="Spending by Cost Centre"
                subtitle="Share of this month's total expenses across cost centres"
              >
                {centerRows.length === 0 ? (
                  <div className="m4-state m4-state-empty">
                    No expenses recorded for {monthLabel(month)}.
                  </div>
                ) : (
                  <div className="m4-donut-wrap">
                    <div className="m4-chart m4-chart-donut">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={centerRows}
                            dataKey="value"
                            nameKey="cost_center_name"
                            innerRadius="58%"
                            outerRadius="88%"
                            paddingAngle={2}
                            stroke="#ffffff"
                            strokeWidth={2}
                          >
                            {centerRows.map((row, index) => (
                              <Cell
                                key={row.cost_center_id ?? index}
                                fill={CHART_COLORS[index % CHART_COLORS.length]}
                              />
                            ))}
                          </Pie>
                          <Tooltip
                            formatter={(value) => [formatRM(value), 'Amount']}
                            contentStyle={TOOLTIP_STYLE}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <ul className="m4-legend">
                      {centerRows.map((row, index) => (
                        <li key={row.cost_center_id ?? index}>
                          <span
                            className="m4-dot"
                            style={{ background: CHART_COLORS[index % CHART_COLORS.length] }}
                          />
                          <span className="m4-legend-name">{row.cost_center_name}</span>
                          <span className="m4-legend-value">{formatRM(row.value)}</span>
                          <span className="m4-legend-pct">
                            {total > 0 ? `${((row.value / total) * 100).toFixed(1)}%` : '-'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </Panel>
            </div>

            <div className="m4-grid m4-grid-2 m4-section">
              <Panel
                title="Payment Status Breakdown"
                subtitle="Expenses and amounts grouped by payment status this month"
              >
                {statusRows.length === 0 ? (
                  <div className="m4-state m4-state-empty">No payment records for this month.</div>
                ) : (
                  <ul className="m4-bars">
                    {statusRows.map((row) => {
                      const amount = toNumber(row.total_amount)
                      const pct = total > 0 ? Math.min(100, (amount / total) * 100) : 0
                      return (
                        <li key={row.payment_status} className="m4-bar-row">
                          <div className="m4-bar-head">
                            <StatusBadge status={row.payment_status} />
                            <span className="m4-bar-count">{row.expense_count} record(s)</span>
                            <strong className="m4-bar-amount">{formatRM(amount)}</strong>
                          </div>
                          <div className="m4-progress">
                            <span className="m4-progress-fill" style={{ width: `${pct}%` }} />
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </Panel>

              <Panel title="Monthly Summary" subtitle="Key figures for the selected month">
                <dl className="m4-kv">
                  <div>
                    <dt>Total expenses</dt>
                    <dd>{formatRM(total)}</dd>
                  </div>
                  <div>
                    <dt>Amount paid</dt>
                    <dd>{formatRM(paid)}</dd>
                  </div>
                  <div>
                    <dt>Outstanding balance</dt>
                    <dd>{formatRM(outstanding)}</dd>
                  </div>
                  <div>
                    <dt>Number of transactions</dt>
                    <dd>{formatNumber(count)}</dd>
                  </div>
                  <div>
                    <dt>Average per transaction</dt>
                    <dd>{count > 0 ? formatRM(total / count) : 'RM 0.00'}</dd>
                  </div>
                  <div>
                    <dt>Currency</dt>
                    <dd>MYR (Malaysian Ringgit)</dd>
                  </div>
                </dl>
                {!hasData && (
                  <p className="m4-note">
                    No expenses were posted in {monthLabel(month)}. Use the month selector above to view
                    another period.
                  </p>
                )}
              </Panel>
            </div>
          </>
        )}
      </StateBlock>
    </div>
  )
}
