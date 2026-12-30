import { useCallback, useMemo, useState } from 'react'
import PageHeader from '../components/PageHeader'
import Panel from '../components/Panel'
import MonthNav from '../components/MonthNav'
import StateBlock from '../components/StateBlock'
import { useAsyncData } from '../hooks/useAsyncData'
import {
  getRules,
  createRule,
  runAllocation,
  getRuns,
  getAllocations,
} from '../api/allocations'
import { listExpenses } from '../api/expenses'
import { getUsers } from '../api/meta'
import {
  currentMonth,
  formatDateTime,
  formatNumber,
  formatRM,
  formatUnitCost,
  toNumber,
} from '../utils/format'
import '../styles/m4.css'

const RULE_TYPES = [
  { value: 'Batch', label: 'Batch', hint: 'Weights are production quantities for a batch, e.g. 100 packs.' },
  { value: 'Product', label: 'Product', hint: 'Weights are product output quantities or units.' },
  { value: 'ProductionHours', label: 'Production hours', hint: 'Weights are hours worked, e.g. 12 hours.' },
  { value: 'CostCenter', label: 'Cost centre', hint: 'Weights are usage shares per cost centre.' },
  { value: 'FixedPercentage', label: 'Fixed percentage', hint: 'Each item takes a fixed percentage of the expense.' },
]

function emptyRuleForm() {
  return {
    name: '',
    rule_type: 'Batch',
    description: '',
    items: [{ target_name: '', weight: '', percentage: '' }],
  }
}

function ruleTypeLabel(type) {
  const found = RULE_TYPES.find((option) => option.value === type)
  return found ? found.label : type
}

function itemShareLabel(ruleType, item) {
  if (ruleType === 'FixedPercentage') {
    return `${formatNumber(toNumber(item.percentage), 2)}%`
  }
  return `weight ${formatNumber(toNumber(item.weight))}`
}

export default function Allocation() {
  const [expMonth, setExpMonth] = useState(currentMonth())
  const [intMonth, setIntMonth] = useState(currentMonth())

  const [expenseId, setExpenseId] = useState('')
  const [ruleId, setRuleId] = useState('')
  const [runBy, setRunBy] = useState('')

  const [viewRun, setViewRun] = useState(null)
  const [running, setRunning] = useState(false)
  const [message, setMessage] = useState('')
  const [runError, setRunError] = useState('')

  const [showRuleForm, setShowRuleForm] = useState(false)
  const [ruleForm, setRuleForm] = useState(emptyRuleForm)
  const [ruleError, setRuleError] = useState('')
  const [savingRule, setSavingRule] = useState(false)

  const loadRules = useCallback(async () => (await getRules()).data || [], [])
  const rulesState = useAsyncData(loadRules, 'allocation-rules')

  const loadRuns = useCallback(async () => (await getRuns()).data || [], [])
  const runsState = useAsyncData(loadRuns, 'allocation-runs')

  const loadUsers = useCallback(() => getUsers(), [])
  const usersState = useAsyncData(loadUsers, 'allocation-users')

  const loadExpenses = useCallback(
    async () => (await listExpenses({ month: expMonth })).data || [],
    [expMonth]
  )
  const expensesState = useAsyncData(loadExpenses, expMonth)

  const loadMonthlyAllocations = useCallback(
    async () => (await getAllocations(intMonth)).data || [],
    [intMonth]
  )
  const allocationsState = useAsyncData(loadMonthlyAllocations, intMonth)

  const rules = useMemo(() => rulesState.data || [], [rulesState.data])
  const runs = runsState.data || []
  const users = usersState.data || []
  const expenses = expensesState.data || []
  const monthlyAllocations = allocationsState.data || []

  const effectiveRuleId = ruleId || (rules[0] ? String(rules[0].id) : '')
  const effectiveRunBy = runBy || (users[0] ? String(users[0].id) : '')
  const effectiveExpenseId = expenseId || (expenses[0] ? String(expenses[0].id) : '')

  const selectedRule = rules.find((rule) => String(rule.id) === String(effectiveRuleId)) || null
  const selectedExpense =
    expenses.find((expense) => String(expense.id) === String(effectiveExpenseId)) || null

  const selectedRuleType = RULE_TYPES.some((option) => option.value === ruleForm.rule_type)
    ? ruleForm.rule_type
    : 'Batch'
  const selectedTypeHint = RULE_TYPES.find((option) => option.value === selectedRuleType)?.hint || ''

  const viewRule = useMemo(
    () => (viewRun ? rules.find((rule) => String(rule.id) === String(viewRun.rule_id)) || null : null),
    [viewRun, rules]
  )

  const unitLines = useMemo(() => {
    if (!viewRun || !viewRule || viewRule.rule_type === 'FixedPercentage') return []
    return viewRun.snapshots
      .map((snapshot) => {
        const item = (viewRule.items || []).find((it) => it.target_name === snapshot.target_name)
        const weight = item ? toNumber(item.weight) : 0
        if (!(weight > 0)) return null
        return {
          target: snapshot.target_name,
          allocated: snapshot.allocated_amount,
          weight,
          unit: snapshot.allocated_amount / weight,
        }
      })
      .filter(Boolean)
  }, [viewRun, viewRule])

  function ruleName(id) {
    const found = rules.find((rule) => String(rule.id) === String(id))
    return found ? found.name : `Rule #${id}`
  }

  function snapshotShare(snapshot) {
    if (!viewRule) return '-'
    const item = (viewRule.items || []).find((it) => it.target_name === snapshot.target_name)
    if (!item) return '-'
    if (viewRule.rule_type === 'FixedPercentage') {
      return `${formatNumber(toNumber(item.percentage), 2)}%`
    }
    return formatNumber(toNumber(item.weight))
  }

  async function handleRun() {
    if (!effectiveExpenseId || !effectiveRuleId) return
    setRunning(true)
    setRunError('')
    setMessage('')
    try {
      const res = await runAllocation({
        expense_id: Number(effectiveExpenseId),
        rule_id: Number(effectiveRuleId),
        run_by: effectiveRunBy ? Number(effectiveRunBy) : null,
      })
      const total = toNumber(res.total_amount)
      setViewRun({
        run_id: res.run_id,
        expense_id: res.expense_id,
        rule_id: res.rule_id,
        total_amount: total,
        run_at: null,
        snapshots: (res.snapshots || []).map((snapshot) => ({
          target_name: snapshot.target_name,
          allocated_amount: toNumber(snapshot.allocated_amount),
        })),
      })
      setMessage(`Allocation run #${res.run_id} completed - ${formatRM(total)} allocated.`)
      runsState.reload()
      allocationsState.reload()
    } catch (err) {
      setRunError(err.message || 'Could not run the allocation.')
    } finally {
      setRunning(false)
    }
  }

  function viewHistoryRun(run) {
    setMessage('')
    setRunError('')
    setViewRun({
      run_id: run.id,
      expense_id: run.expense_id,
      rule_id: run.rule_id,
      total_amount: toNumber(run.total_amount),
      run_at: run.run_at,
      snapshots: (run.snapshots || []).map((snapshot) => ({
        target_name: snapshot.target_name,
        allocated_amount: toNumber(snapshot.allocated_amount),
      })),
    })
  }

  function updateRuleItem(index, field, value) {
    setRuleForm((prev) => ({
      ...prev,
      items: prev.items.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
    }))
  }

  function addRuleItem() {
    setRuleForm((prev) => ({
      ...prev,
      items: [...prev.items, { target_name: '', weight: '', percentage: '' }],
    }))
  }

  function removeRuleItem(index) {
    setRuleForm((prev) => ({
      ...prev,
      items: prev.items.length > 1 ? prev.items.filter((_, i) => i !== index) : prev.items,
    }))
  }

  async function handleCreateRule(event) {
    event.preventDefault()
    setRuleError('')
    const name = ruleForm.name.trim()
    const isPct = ruleForm.rule_type === 'FixedPercentage'
    const items = ruleForm.items
      .map((item) => ({
        target_name: item.target_name.trim(),
        percentage: isPct ? Number(item.percentage) : null,
        weight: isPct ? null : Number(item.weight),
      }))
      .filter((item) => item.target_name)

    if (!name) {
      setRuleError('Rule name is required.')
      return
    }
    if (items.length === 0) {
      setRuleError('Add at least one allocation item.')
      return
    }
    if (isPct && items.some((item) => !(item.percentage > 0))) {
      setRuleError('Each item needs a percentage greater than 0.')
      return
    }
    if (!isPct && items.some((item) => !(item.weight > 0))) {
      setRuleError('Each item needs a weight (quantity or hours) greater than 0.')
      return
    }

    setSavingRule(true)
    try {
      const created = await createRule({
        name,
        rule_type: ruleForm.rule_type,
        description: ruleForm.description.trim() || null,
        created_by: effectiveRunBy ? Number(effectiveRunBy) : null,
        items: items.map((item) => ({
          target_name: item.target_name,
          target_id: null,
          percentage: item.percentage,
          weight: item.weight,
        })),
      })
      if (created && created.id) setRuleId(String(created.id))
      setRuleForm(emptyRuleForm())
      setShowRuleForm(false)
      setMessage(`Rule "${name}" created.`)
      rulesState.reload()
    } catch (err) {
      setRuleError(err.message || 'Could not create the rule.')
    } finally {
      setSavingRule(false)
    }
  }

  return (
    <div className="m4-page">
      <PageHeader
        eyebrow="F05 · Cost Allocation Setup & Calculation"
        title="Cost Allocation"
        subtitle="Allocate shared operating costs to products, batches, production hours or cost centres using allocation rules, and calculate the cost per unit."
      />

      <div className="m4-grid m4-grid-2 m4-section">
        <Panel
          title="Run Allocation"
          subtitle="Pick an expense and a rule; the engine stores a snapshot and an audit entry"
        >
          <div className="m4-form-grid m4-form-grid-2">
            <div className="m4-field">
              <span className="m4-field-label">Expense month</span>
              <MonthNav value={expMonth} onChange={setExpMonth} label="Expense month" />
            </div>
            <label className="m4-field m4-field-wide">
              <span>Expense</span>
              <select
                className="m4-select"
                value={effectiveExpenseId}
                onChange={(event) => setExpenseId(event.target.value)}
                disabled={expensesState.loading || expenses.length === 0}
              >
                {expensesState.loading && <option value="">Loading expenses...</option>}
                {!expensesState.loading && expenses.length === 0 && (
                  <option value="">No expenses in {expMonth}</option>
                )}
                {expenses.map((expense) => (
                  <option key={expense.id} value={expense.id}>
                    #{expense.id} · {expense.description || expense.category_name} ·{' '}
                    {formatRM(expense.amount)}
                  </option>
                ))}
              </select>
            </label>
            <label className="m4-field m4-field-wide">
              <span>Allocation rule</span>
              <select
                className="m4-select"
                value={effectiveRuleId}
                onChange={(event) => setRuleId(event.target.value)}
                disabled={rules.length === 0}
              >
                {rules.length === 0 && <option value="">No rules yet - create one below</option>}
                {rules.map((rule) => (
                  <option key={rule.id} value={rule.id}>
                    {rule.name} ({rule.rule_type})
                  </option>
                ))}
              </select>
            </label>
            <label className="m4-field">
              <span>Run by</span>
              <select
                className="m4-select"
                value={effectiveRunBy}
                onChange={(event) => setRunBy(event.target.value)}
              >
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name} ({user.role})
                  </option>
                ))}
              </select>
            </label>
          </div>

          {expensesState.error && (
            <p className="m4-alert m4-alert-error">Expenses: {expensesState.error}</p>
          )}

          {selectedRule && (
            <div className="m4-rule-preview">
              <span className="m4-field-label">Rule items</span>
              <div className="m4-chip-row">
                {(selectedRule.items || []).map((item) => (
                  <span key={item.id ?? item.target_name} className="m4-chip">
                    {item.target_name} · {itemShareLabel(selectedRule.rule_type, item)}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="m4-form-actions">
            <button
              type="button"
              className="m4-btn"
              onClick={handleRun}
              disabled={running || !effectiveExpenseId || !effectiveRuleId}
            >
              {running ? 'Running...' : 'Run allocation'}
            </button>
            {selectedExpense && (
              <span className="m4-muted">
                Expense amount: <strong>{formatRM(selectedExpense.amount)}</strong>
              </span>
            )}
          </div>

          {message && <p className="m4-alert m4-alert-success">{message}</p>}
          {runError && <p className="m4-alert m4-alert-error">{runError}</p>}
        </Panel>

        <Panel
          title="Allocation Result"
          subtitle={
            viewRun
              ? `Run #${viewRun.run_id}${viewRun.run_at ? ` · ${formatDateTime(viewRun.run_at)}` : ' · just now'}`
              : 'Run an allocation or pick a run from the history below'
          }
        >
          {!viewRun ? (
            <div className="m4-state m4-state-empty">
              No allocation selected yet. Pick an expense and rule on the left, then press &quot;Run
              allocation&quot;.
            </div>
          ) : (
            <>
              <div className="m4-result-hero">
                <div>
                  <span className="m4-stat-label">Total allocated</span>
                  <strong className="m4-result-total">{formatRM(viewRun.total_amount)}</strong>
                </div>
                <div className="m4-result-meta">
                  <span>Expense #{viewRun.expense_id}</span>
                  <span>
                    Rule #{viewRun.rule_id}
                    {viewRule ? ` · ${viewRule.name}` : ''}
                  </span>
                </div>
              </div>

              <div className="m4-table-wrap">
                <table className="m4-table">
                  <thead>
                    <tr>
                      <th>Allocation target</th>
                      <th className="m4-num">Weight / share</th>
                      <th className="m4-num">Allocated amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {viewRun.snapshots.map((snapshot, index) => (
                      <tr key={`${snapshot.target_name}-${index}`}>
                        <td>{snapshot.target_name}</td>
                        <td className="m4-num">{snapshotShare(snapshot)}</td>
                        <td className="m4-num m4-strong">
                          {formatRM(snapshot.allocated_amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {unitLines.length > 0 && (
                <div className="m4-perunit-list">
                  {unitLines.map((line) => (
                    <p key={line.target} className="m4-perunit">
                      <span>
                        {formatRM(line.allocated)} ÷ {formatNumber(line.weight)} units
                      </span>
                      <span className="m4-perunit-eq">=</span>
                      <strong>{formatUnitCost(line.unit)}</strong>
                      <span className="m4-perunit-target">per unit · {line.target}</span>
                    </p>
                  ))}
                </div>
              )}

              <p className="m4-note">
                Rounding: any remainder from the division is assigned to the last item so allocated
                amounts always add up to the expense total exactly.
              </p>
            </>
          )}
        </Panel>
      </div>

      <Panel
        className="m4-section"
        title="Allocation Rules"
        subtitle="Rule-based distribution of shared costs across products, batches, hours or cost centres"
        actions={
          <button
            type="button"
            className="m4-btn m4-btn-secondary m4-btn-sm"
            onClick={() => {
              setShowRuleForm((prev) => !prev)
              setRuleError('')
            }}
          >
            {showRuleForm ? 'Close form' : 'New rule'}
          </button>
        }
      >
        <StateBlock
          loading={rulesState.loading}
          error={rulesState.error}
          onRetry={rulesState.reload}
          empty={rules.length === 0}
          emptyText="No allocation rules yet. Create the first rule with the New rule button."
        >
          <div className="m4-rule-list">
            {rules.map((rule) => (
              <article key={rule.id} className="m4-rule-card">
                <div className="m4-rule-head">
                  <div>
                    <h3 className="m4-rule-name">{rule.name}</h3>
                    {rule.description && <p className="m4-muted">{rule.description}</p>}
                  </div>
                  <span className="m4-badge m4-badge-approved">{ruleTypeLabel(rule.rule_type)}</span>
                </div>
                <div className="m4-chip-row">
                  {(rule.items || []).map((item) => (
                    <span key={item.id ?? item.target_name} className="m4-chip">
                      {item.target_name} · {itemShareLabel(rule.rule_type, item)}
                    </span>
                  ))}
                </div>
                <div className="m4-rule-foot">
                  <button
                    type="button"
                    className="m4-btn m4-btn-ghost m4-btn-sm"
                    onClick={() => setRuleId(String(rule.id))}
                  >
                    Use this rule
                  </button>
                </div>
              </article>
            ))}
          </div>
        </StateBlock>

        {showRuleForm && (
          <form className="m4-rule-form" onSubmit={handleCreateRule}>
            <h3 className="m4-form-title">New allocation rule</h3>
            <div className="m4-form-grid m4-form-grid-3">
              <label className="m4-field">
                <span>Rule name</span>
                <input
                  className="m4-input"
                  type="text"
                  placeholder="e.g. Maruku Batch Allocation"
                  value={ruleForm.name}
                  onChange={(event) =>
                    setRuleForm((prev) => ({ ...prev, name: event.target.value }))
                  }
                />
              </label>
              <label className="m4-field">
                <span>Rule type</span>
                <select
                  className="m4-select"
                  value={selectedRuleType}
                  onChange={(event) =>
                    setRuleForm((prev) => ({ ...prev, rule_type: event.target.value }))
                  }
                >
                  {RULE_TYPES.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="m4-field">
                <span>Description</span>
                <input
                  className="m4-input"
                  type="text"
                  placeholder="Optional short description"
                  value={ruleForm.description}
                  onChange={(event) =>
                    setRuleForm((prev) => ({ ...prev, description: event.target.value }))
                  }
                />
              </label>
            </div>
            <p className="m4-note">{selectedTypeHint}</p>

            <div className="m4-rule-items">
              <span className="m4-field-label">Allocation items</span>
              {ruleForm.items.map((item, index) => (
                <div className="m4-rule-item-row" key={index}>
                  <input
                    className="m4-input m4-rule-item-name"
                    type="text"
                    placeholder="Target name (e.g. Maruku Kacang Peas - Batch 100 packs)"
                    value={item.target_name}
                    onChange={(event) => updateRuleItem(index, 'target_name', event.target.value)}
                  />
                  {selectedRuleType === 'FixedPercentage' ? (
                    <input
                      className="m4-input m4-rule-item-num"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="%"
                      value={item.percentage}
                      onChange={(event) =>
                        updateRuleItem(index, 'percentage', event.target.value)
                      }
                    />
                  ) : (
                    <input
                      className="m4-input m4-rule-item-num"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Weight"
                      value={item.weight}
                      onChange={(event) => updateRuleItem(index, 'weight', event.target.value)}
                    />
                  )}
                  <button
                    type="button"
                    className="m4-btn m4-btn-ghost m4-btn-sm"
                    onClick={() => removeRuleItem(index)}
                    disabled={ruleForm.items.length <= 1}
                  >
                    Remove
                  </button>
                </div>
              ))}
              <button type="button" className="m4-btn m4-btn-ghost m4-btn-sm" onClick={addRuleItem}>
                + Add item
              </button>
            </div>

            <div className="m4-form-actions">
              <button type="submit" className="m4-btn" disabled={savingRule}>
                {savingRule ? 'Saving...' : 'Save rule'}
              </button>
              <button
                type="button"
                className="m4-btn m4-btn-ghost"
                onClick={() => {
                  setShowRuleForm(false)
                  setRuleForm(emptyRuleForm())
                  setRuleError('')
                }}
              >
                Cancel
              </button>
            </div>
            {ruleError && <p className="m4-alert m4-alert-error">{ruleError}</p>}
          </form>
        )}
      </Panel>

      <Panel
        className="m4-section"
        title="Allocation Run History"
        subtitle="Every run stores a snapshot of allocated amounts plus an audit log entry"
        actions={
          <button type="button" className="m4-btn m4-btn-ghost m4-btn-sm" onClick={runsState.reload}>
            Refresh
          </button>
        }
      >
        <StateBlock
          loading={runsState.loading}
          error={runsState.error}
          onRetry={runsState.reload}
          empty={runs.length === 0}
          emptyText="No allocation runs yet."
        >
          <div className="m4-table-wrap">
            <table className="m4-table">
              <thead>
                <tr>
                  <th>Run</th>
                  <th>Run at</th>
                  <th className="m4-num">Expense</th>
                  <th>Rule</th>
                  <th className="m4-num">Total</th>
                  <th className="m4-num">Targets</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {runs.map((run) => (
                  <tr
                    key={run.id}
                    className={viewRun && viewRun.run_id === run.id ? 'm4-row-active' : ''}
                  >
                    <td className="m4-strong">#{run.id}</td>
                    <td>{formatDateTime(run.run_at)}</td>
                    <td className="m4-num">#{run.expense_id}</td>
                    <td>{ruleName(run.rule_id)}</td>
                    <td className="m4-num">{formatRM(run.total_amount)}</td>
                    <td className="m4-num">{(run.snapshots || []).length}</td>
                    <td>
                      <span className="m4-badge m4-badge-paid">{run.status || 'Completed'}</span>
                    </td>
                    <td className="m4-num">
                      <button
                        type="button"
                        className="m4-btn m4-btn-secondary m4-btn-sm"
                        onClick={() => viewHistoryRun(run)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </StateBlock>
      </Panel>

      <Panel
        className="m4-section"
        title="Allocations by Month - Integration View"
        subtitle="Shared with Module 1 (Product Costing) and Module 7 via GET /api/v1/allocations?month=YYYY-MM"
        actions={<MonthNav value={intMonth} onChange={setIntMonth} label="Allocations month" />}
      >
        <StateBlock
          loading={allocationsState.loading}
          error={allocationsState.error}
          onRetry={allocationsState.reload}
          empty={monthlyAllocations.length === 0}
          emptyText={`No completed allocations recorded for ${intMonth}.`}
        >
          <div className="m4-table-wrap">
            <table className="m4-table">
              <thead>
                <tr>
                  <th>Run</th>
                  <th className="m4-num">Expense</th>
                  <th>Allocation target</th>
                  <th className="m4-num">Allocated cost</th>
                  <th>Currency</th>
                  <th>Month</th>
                  <th>Run at</th>
                </tr>
              </thead>
              <tbody>
                {monthlyAllocations.map((row, index) => (
                  <tr key={`${row.run_id}-${row.target_name}-${index}`}>
                    <td className="m4-strong">#{row.run_id}</td>
                    <td className="m4-num">#{row.expense_id}</td>
                    <td>{row.target_name}</td>
                    <td className="m4-num m4-strong">{formatRM(row.allocated_cost)}</td>
                    <td>{row.currency || 'MYR'}</td>
                    <td>{row.month}</td>
                    <td>{formatDateTime(row.run_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </StateBlock>
      </Panel>
    </div>
  )
}
