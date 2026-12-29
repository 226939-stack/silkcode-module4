import { useCallback, useMemo, useState } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import PageHeader from '../components/PageHeader'
import Panel from '../components/Panel'
import StatCard from '../components/StatCard'
import MonthNav from '../components/MonthNav'
import StateBlock from '../components/StateBlock'
import { useAsyncData } from '../hooks/useAsyncData'
import { getBudgets, getBudgetVariance, saveBudget } from '../api/budgets'
import { getCostCenters, getExpenseCategories, getUsers } from '../api/meta'
import {
  currentMonth,
  formatRM,
  formatSignedRM,
  monthLabel,
  toNumber,
} from '../utils/format'
import '../styles/m4.css'

const EMPTY_FORM = { cost_center_id: '', category_id: '', budget_amount: '', created_by: '' }

export default function Budgets() {
  const [month, setMonth] = useState(currentMonth())
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')

  const loadVariance = useCallback(async () => {
    const [variance, budgets] = await Promise.all([getBudgetVariance(month), getBudgets(month)])
    return { rows: variance.data || [], budgets: budgets.data || [] }
  }, [month])
  const { loading, error, data, reload } = useAsyncData(loadVariance, month)

  const loadOptions = useCallback(async () => {
    const [costCenters, categories, users] = await Promise.all([
      getCostCenters(),
      getExpenseCategories(),
      getUsers(),
    ])
    return { costCenters, categories, users }
  }, [])
  const optionsState = useAsyncData(loadOptions, 'budget-options')
  const options = optionsState.data || { costCenters: [], categories: [], users: [] }

  const rows = useMemo(
    () =>
      (data?.rows || []).map((row) => ({
        ...row,
        budget: toNumber(row.budget_amount),
        actual: toNumber(row.actual_amount),
        variance: toNumber(row.variance),
        pct:
          row.variance_percentage === null || row.variance_percentage === undefined
            ? null
            : toNumber(row.variance_percentage),
      })),
    [data]
  )

  const chartRows = useMemo(
    () =>
      rows.map((row) => ({
        label: `${row.category_name || 'All categories'} · ${row.cost_center_name || 'All cost centres'}`,
        budget: row.budget,
        actual: row.actual,
        over: row.variance > 0,
      })),
    [rows]
  )

  const totalBudget = rows.reduce((sum, row) => sum + row.budget, 0)
  const totalActual = rows.reduce((sum, row) => sum + row.actual, 0)
  const totalVariance = totalActual - totalBudget
  const overCount = rows.filter((row) => row.variance > 0).length
  const totalPct = totalBudget > 0 ? `${((totalVariance / totalBudget) * 100).toFixed(2)}%` : null

  function startEdit(row) {
    setNotice(
      `Editing budget: ${row.category_name || 'All categories'} · ${
        row.cost_center_name || 'All cost centres'
      }`
    )
    setFormError('')
    setForm({
      cost_center_id: row.cost_center_id ? String(row.cost_center_id) : '',
      category_id: row.category_id ? String(row.category_id) : '',
      budget_amount: String(row.budget),
      created_by: form.created_by,
    })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    setNotice('')
    const amount = Number(form.budget_amount)
    if (form.budget_amount === '' || !Number.isFinite(amount) || amount < 0) {
      setFormError('Enter a valid budget amount (0 or more).')
      return
    }
    setSaving(true)
    try {
      await saveBudget({
        cost_center_id: form.cost_center_id ? Number(form.cost_center_id) : null,
        category_id: form.category_id ? Number(form.category_id) : null,
        month,
        budget_amount: amount,
        created_by: form.created_by ? Number(form.created_by) : null,
      })
      setNotice(`Budget saved for ${monthLabel(month)}.`)
      setForm((prev) => ({ ...prev, budget_amount: '' }))
      reload()
    } catch (err) {
      setFormError(err.message || 'Could not save the budget.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="m4-page">
      <PageHeader
        eyebrow="F06 · Budget Monitoring"
        title="Budgets & Variance"
        subtitle="Set monthly budgets by cost centre and category, then compare them against actual spending to spot overspending early."
        actions={<MonthNav value={month} onChange={setMonth} />}
      />

      <StateBlock loading={loading} error={error} onRetry={reload}>
        {data && (
          <>
            <div className="m4-grid m4-grid-4 m4-section">
              <StatCard
                label="Total budget"
                value={formatRM(totalBudget)}
                hint={`${rows.length} budget line(s) in ${monthLabel(month)}`}
              />
              <StatCard
                label="Actual spending"
                value={formatRM(totalActual)}
                hint="Total expenses in budgeted lines"
              />
              <StatCard
                label="Variance (actual - budget)"
                value={formatSignedRM(totalVariance)}
                hint={totalPct ? `${totalVariance > 0 ? 'Over' : 'Under'} budget by ${totalPct}` : 'No budget set'}
                tone={totalVariance > 0 ? 'danger' : 'good'}
              />
              <StatCard
                label="Over-budget lines"
                value={`${overCount} of ${rows.length}`}
                hint={overCount > 0 ? 'Lines where actual > budget' : 'All lines within budget'}
                tone={overCount > 0 ? 'warn' : 'good'}
              />
            </div>

            <Panel
              className="m4-section"
              title="Budget vs Actual"
              subtitle="Grey bars show budget, green bars show actual; red bars mark over-budget lines (MYR)"
            >
              {chartRows.length === 0 ? (
                <div className="m4-state m4-state-empty">
                  No budgets are set for {monthLabel(month)}. Add a budget line below to start monitoring.
                </div>
              ) : (
                <div className="m4-chart" style={{ height: Math.max(220, chartRows.length * 56 + 48) }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={chartRows}
                      layout="vertical"
                      margin={{ top: 4, right: 20, bottom: 4, left: 8 }}
                      barGap={2}
                      barSize={11}
                    >
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5ece8" />
                      <XAxis
                        type="number"
                        tick={{ fontSize: 11, fill: '#667871' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        type="category"
                        dataKey="label"
                        width={190}
                        tick={{ fontSize: 10.5, fill: '#33463f' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        formatter={(value, name) => [
                          formatRM(value),
                          name === 'budget' ? 'Budget' : 'Actual',
                        ]}
                        contentStyle={{ borderRadius: 10, borderColor: '#dfe6e2', fontSize: 12.5 }}
                        cursor={{ fill: 'rgba(14, 107, 80, 0.05)' }}
                      />
                      <Legend
                        formatter={(value) => (value === 'budget' ? 'Budget' : 'Actual')}
                        wrapperStyle={{ fontSize: 12 }}
                      />
                      <Bar dataKey="budget" name="budget" fill="#b9c9c2" radius={[0, 4, 4, 0]} />
                      <Bar dataKey="actual" name="actual" fill="#0e6b50" radius={[0, 4, 4, 0]}>
                        {chartRows.map((row, index) => (
                          <Cell key={index} fill={row.over ? '#b42318' : '#0e6b50'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Panel>

            <Panel
              className="m4-section"
              title="Budget Lines"
              subtitle="Budget amount, actual spending, variance and budget status for each line"
            >
              {rows.length === 0 ? (
                <div className="m4-state m4-state-empty">
                  No budget lines for {monthLabel(month)} yet.
                </div>
              ) : (
                <div className="m4-table-wrap">
                  <table className="m4-table">
                    <thead>
                      <tr>
                        <th>Cost centre</th>
                        <th>Category</th>
                        <th className="m4-num">Budget</th>
                        <th className="m4-num">Actual</th>
                        <th className="m4-num">Variance</th>
                        <th className="m4-num">Variance %</th>
                        <th>Status</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row) => {
                        const over = row.variance > 0
                        return (
                          <tr key={`${row.cost_center_id ?? 'all'}-${row.category_id ?? 'all'}`}>
                            <td>{row.cost_center_name || 'All cost centres'}</td>
                            <td>{row.category_name || 'All categories'}</td>
                            <td className="m4-num">{formatRM(row.budget)}</td>
                            <td className="m4-num">{formatRM(row.actual)}</td>
                            <td className={`m4-num m4-strong ${over ? 'm4-text-danger' : 'm4-text-good'}`}>
                              {formatSignedRM(row.variance)}
                            </td>
                            <td className={`m4-num ${over ? 'm4-text-danger' : 'm4-text-good'}`}>
                              {row.pct === null ? '-' : `${row.pct.toFixed(2)}%`}
                            </td>
                            <td>
                              {over ? (
                                <span className="m4-badge m4-badge-overdue">Over budget</span>
                              ) : (
                                <span className="m4-badge m4-badge-paid">On track</span>
                              )}
                            </td>
                            <td className="m4-num">
                              <button
                                type="button"
                                className="m4-btn m4-btn-secondary m4-btn-sm"
                                onClick={() => startEdit(row)}
                              >
                                Edit
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="m4-note">
                Variance = Actual spending - Budget. A positive variance (red) means the line is over
                budget.
              </p>
            </Panel>

            <Panel
              className="m4-section"
              title="Add or Update Budget"
              subtitle={`Set a monthly budget for ${monthLabel(month)}. Saving an existing cost centre + category combination updates its amount.`}
            >
              <form className="m4-form" onSubmit={handleSubmit}>
                <div className="m4-form-grid m4-form-grid-3">
                  <label className="m4-field">
                    <span>Cost centre</span>
                    <select
                      className="m4-select"
                      value={form.cost_center_id}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, cost_center_id: event.target.value }))
                      }
                    >
                      <option value="">All cost centres (shared)</option>
                      {options.costCenters.map((center) => (
                        <option key={center.id} value={center.id}>
                          {center.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="m4-field">
                    <span>Category</span>
                    <select
                      className="m4-select"
                      value={form.category_id}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, category_id: event.target.value }))
                      }
                    >
                      <option value="">All categories</option>
                      {options.categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="m4-field">
                    <span>Budget amount (RM)</span>
                    <input
                      className="m4-input"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="e.g. 400.00"
                      value={form.budget_amount}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, budget_amount: event.target.value }))
                      }
                    />
                  </label>
                  <label className="m4-field">
                    <span>Created by</span>
                    <select
                      className="m4-select"
                      value={form.created_by}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, created_by: event.target.value }))
                      }
                    >
                      <option value="">Not specified</option>
                      {options.users.map((user) => (
                        <option key={user.id} value={user.id}>
                          {user.name} ({user.role})
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="m4-form-actions">
                  <button type="submit" className="m4-btn" disabled={saving}>
                    {saving ? 'Saving...' : 'Save budget'}
                  </button>
                  <button
                    type="button"
                    className="m4-btn m4-btn-ghost"
                    onClick={() => {
                      setForm(EMPTY_FORM)
                      setFormError('')
                      setNotice('')
                    }}
                  >
                    Clear form
                  </button>
                  <span className="m4-muted">Month: {monthLabel(month)}</span>
                </div>
              </form>
              {formError && <p className="m4-alert m4-alert-error">{formError}</p>}
              {notice && <p className="m4-alert m4-alert-success">{notice}</p>}
            </Panel>
          </>
        )}
      </StateBlock>
    </div>
  )
}
