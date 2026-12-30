import { useCallback, useEffect, useMemo, useState } from 'react'
import { getRules, getRuns, runAllocationDetailed } from '../api/allocations'
import { listExpenses } from '../api/expenses'
import { getUsers } from '../api/meta'
import Icon from '../components/Icon'
import { EmptyState, ErrorState, LoadingState, StateSwitch } from '../components/StitchStates'
import { usePageState } from '../hooks/usePageState'
import StatusBadge from '../components/StatusBadge'
import { currency, currentMonth, expenseCode, formatDateTime, formatNumber, toNumber } from '../utils/format'

function runCode(run) {
  if (!run) return '-'
  const year = String(run.run_at || run.transaction_date || '').slice(0, 4) || String(new Date().getFullYear())
  return `RUN-${year}-${String(run.id || run.run_id).padStart(3, '0')}`
}

function ruleCode(id) {
  return `RULE-${String(id).padStart(2, '0')}`
}

function perUnitText(example) {
  if (!example) return ''
  const total = example.quantity * toNumber(example.cost_per_unit)
  const amount = Number.isInteger(total) ? String(total) : total.toFixed(2)
  return `RM${amount} ÷ ${example.quantity} = RM${example.cost_per_unit}/pack`
}

function itemLabel(rule, item) {
  const mode = rule.rule_type === 'FixedPercentage' ? `${item.percentage}%` : `weight ${item.weight}`
  return `${item.target_name} · ${mode}`
}

export default function Allocation() {
  const [rules, setRules] = useState([])
  const [runs, setRuns] = useState([])
  const [expenses, setExpenses] = useState([])
  const [users, setUsers] = useState([])
  const [selectedExpenseId, setSelectedExpenseId] = useState('')
  const [selectedRuleId, setSelectedRuleId] = useState('')
  const [selectedRun, setSelectedRun] = useState(null)
  const [notice, setNotice] = useState('')
  const [conflict, setConflict] = useState(null)
  const [running, setRunning] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [rulesRes, runsRes, expensesRes, usersRes] = await Promise.all([
        getRules(),
        getRuns(),
        listExpenses({ month: currentMonth() }),
        getUsers(),
      ])
      const ruleList = rulesRes.data || []
      const runList = runsRes.data || []
      const expenseList = expensesRes.data || []
      const userList = usersRes || []
      setRules(ruleList)
      setRuns(runList)
      setExpenses(expenseList)
      setUsers(userList)
      setSelectedRuleId((prev) => prev || (ruleList[0] ? String(ruleList[0].id) : ''))
      setSelectedExpenseId((prev) => {
        if (prev && expenseList.some((e) => String(e.id) === String(prev))) return prev
        const unallocated = expenseList.find((e) => !runList.some((r) => Number(r.expense_id) === Number(e.id)))
        return String((unallocated || expenseList[0])?.id || '')
      })
      setSelectedRun((prev) => prev || runList.find((r) => r.per_unit_example) || runList[0] || null)
    } catch (err) {
      setError(err.message || 'Unable to load allocation data')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load, refreshKey])

  const roleUser = useMemo(() => {
    try {
      const role = localStorage.getItem('silkcode_demo_role') || 'Admin'
      return users.find((u) => u.role === role) || users[0] || null
    } catch {
      return users[0] || null
    }
  }, [users])

  const selectedExpense = expenses.find((e) => String(e.id) === String(selectedExpenseId)) || null
  const selectedRule = rules.find((r) => String(r.id) === String(selectedRuleId)) || null

  async function handleRun() {
    if (!selectedExpenseId || !selectedRuleId) return
    setRunning(true)
    setNotice('')
    setConflict(null)
    try {
      const { status, ok, body } = await runAllocationDetailed({
        expense_id: Number(selectedExpenseId),
        rule_id: Number(selectedRuleId),
        run_by: roleUser ? Number(roleUser.id) : null,
      })
      if (ok) {
        const total = toNumber(body.total_amount)
        const newRun = {
          id: body.run_id,
          run_id: body.run_id,
          expense_id: body.expense_id,
          expense_code: expenseCode(body.expense_id, selectedExpense?.transaction_date),
          rule_id: body.rule_id,
          rule_name: body.rule_name,
          run_by_name: roleUser?.name || '-',
          total_amount: body.total_amount,
          run_at: new Date().toISOString().slice(0, 16).replace('T', ' '),
          status: 'Completed',
          per_unit_example: body.per_unit_example,
          snapshots: (body.snapshots || []).map((s) => ({
            ...s,
            share_percentage: total > 0 ? Number(((toNumber(s.allocated_amount) / total) * 100).toFixed(2)) : 0,
          })),
        }
        setSelectedRun(newRun)
        setNotice(`Allocation ${runCode(newRun)} completed · ${currency(total)} allocated.`)
        await load()
      } else if (status === 409) {
        setConflict({
          message: body.error || 'Duplicate allocation run blocked for this expense.',
          run_id: body.run_id,
          expense_code: body.expense_code,
          run_by_name: body.run_by_name,
          per_unit_example: body.per_unit_example,
          share_percentage: body.share_percentage || [],
        })
        if (body.existing_run) {
          setSelectedRun({ ...body.existing_run, id: body.existing_run.id || body.run_id })
        }
      } else {
        setNotice(body.error || `Unable to run allocation (HTTP ${status}).`)
      }
    } catch (err) {
      setNotice(err.message || 'Unable to run allocation')
    } finally {
      setRunning(false)
    }
  }

  const { viewState, setViewState, effective, loadingPreview } = usePageState({
    loading, error, isEmpty: !runs.length, onRefresh: load
  })

  return (
    <>
      <div className="sc-page-head">
        <div>
          <h1 className="sc-h1">Cost Allocation</h1>
          <p className="sc-subtitle">Split shared utility bills across product batches or cost centres with full audit snapshots.</p>
        </div>
      </div>

      <StateSwitch value={viewState} onChange={(v) => { setViewState(v); if (v === 'ready') load() }} />

      {effective === 'loading' && (
        <LoadingState
          label="Loading allocation rules and runs..."
          hint={loadingPreview ? 'Preview state — returning to Live Data shortly.' : undefined}
        />
      )}
      {effective === 'error' && <ErrorState title="Unable to load cost allocation" message={error} onRetry={() => { setViewState('ready'); load() }} />}
      {effective === 'empty' && (
        <EmptyState
          title="No allocation runs recorded yet"
          description="Select an expense and an allocation rule below to create the first audited snapshot."
          icon="account_tree"
        />
      )}

      {effective === 'ready' && (
        <>
          <div className="sc-half-grid">
            <article className="sc-card sc-card-pad">
              <div className="sc-stat-top" style={{ marginBottom: 16 }}>
                <h2 className="sc-h2">Allocation Rules</h2>
                <StatusBadge status="Active" />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {rules.map((rule, idx) => (
                  <div key={rule.id} className={`sc-rule-item ${idx % 2 === 0 ? 'teal' : 'pink'}`}>
                    <div className="sc-rule-head">
                      <span className="sc-rule-name">{ruleCode(rule.id)} · {rule.name}</span>
                      <span className="sc-rule-type">{rule.rule_type}</span>
                    </div>
                    {rule.description && <p className="sc-rule-desc">{rule.description}</p>}
                    <div className="sc-rule-items">
                      {(rule.items || []).map((item) => (
                        <span className="sc-tag" key={item.id || item.target_name}>{itemLabel(rule, item)}</span>
                      ))}
                    </div>
                  </div>
                ))}
                {!rules.length && <p className="sc-hint">No active allocation rules found.</p>}
              </div>
            </article>

            <article className="sc-card sc-card-pad">
              <h2 className="sc-h2" style={{ marginBottom: 16 }}>Run Cost Allocation</h2>
              <div className="sc-grid-2" style={{ marginBottom: 16 }}>
                <label className="sc-field">
                  <span className="sc-label-sm">Expense *</span>
                  <select
                    className="sc-select"
                    aria-label="Expense to allocate"
                    value={selectedExpenseId}
                    onChange={(e) => { setSelectedExpenseId(e.target.value); setConflict(null); setNotice('') }}
                  >
                    {expenses.map((exp) => (
                      <option key={exp.id} value={exp.id}>
                        {expenseCode(exp.id, exp.transaction_date)} · {exp.description || exp.category_name} · {currency(exp.amount)}
                      </option>
                    ))}
                    {!expenses.length && <option value="">No expenses this month</option>}
                  </select>
                </label>
                <label className="sc-field">
                  <span className="sc-label-sm">Rule ID *</span>
                  <select
                    className="sc-select"
                    aria-label="Allocation rule"
                    value={selectedRuleId}
                    onChange={(e) => { setSelectedRuleId(e.target.value); setConflict(null); setNotice('') }}
                  >
                    {rules.map((rule) => (
                      <option key={rule.id} value={rule.id}>
                        {ruleCode(rule.id)} · {rule.name}
                      </option>
                    ))}
                    {!rules.length && <option value="">No rules available</option>}
                  </select>
                </label>
              </div>
              <button
                type="button"
                className="sc-pill-btn sc-pill-primary"
                disabled={running || !selectedExpenseId || !selectedRuleId}
                onClick={handleRun}
              >
                <Icon name="play_arrow" size={18} />
                <span>{running ? 'Running...' : 'Run Allocation'}</span>
              </button>
              <p className="sc-hint" style={{ marginTop: 12 }}>
                Audit hint: Each run creates immutable snapshot rows; duplicate runs for the same expense are blocked.
              </p>
              {notice && (
                <div className={`sc-note ${notice.startsWith('Allocation RUN') ? 'success' : 'danger'}`} style={{ marginTop: 12 }}>
                  <Icon name={notice.startsWith('Allocation RUN') ? 'check_circle' : 'error'} size={20} />
                  <p>{notice}</p>
                </div>
              )}
              {conflict && (
                <div className="sc-note danger" style={{ marginTop: 12 }} role="alert">
                  <Icon name="warning" size={20} />
                  <div>
                    <p><strong>Duplicate run blocked (409)</strong> — {conflict.message}</p>
                    <p className="sc-hint" style={{ marginTop: 6 }}>
                      Existing {conflict.run_id ? runCode({ id: conflict.run_id }) : 'run'}
                      {conflict.expense_code ? ` · ${conflict.expense_code}` : ''}
                      {conflict.run_by_name ? ` · Run by ${conflict.run_by_name}` : ''}
                      {conflict.per_unit_example ? ` · ${perUnitText(conflict.per_unit_example)}` : ''}
                      {conflict.share_percentage?.length ? ` · Shares: ${conflict.share_percentage.map((s) => `${s}%`).join(' / ')}` : ''}
                    </p>
                  </div>
                </div>
              )}
            </article>
          </div>

          <article className="sc-card sc-card-pad">
            <div className="sc-stat-top" style={{ alignItems: 'flex-start', marginBottom: 16, flexWrap: 'wrap' }}>
              <div>
                <h2 className="sc-h2">Latest Allocation Result</h2>
                {selectedRun && (
                  <p className="sc-hint">
                    Run ID: <span className="sc-code">{runCode(selectedRun)}</span> · Expense:{' '}
                    <span className="sc-code">{selectedRun.expense_code || expenseCode(selectedRun.expense_id, selectedRun.transaction_date)}</span>
                    {' · '}Total: <strong>{currency(selectedRun.total_amount)}</strong>
                    {selectedRun.run_by_name ? ` · Run by ${selectedRun.run_by_name}` : ''}
                  </p>
                )}
              </div>
              {selectedRun?.per_unit_example && (
                <span className="sc-tag">Per-unit example: {perUnitText(selectedRun.per_unit_example)}</span>
              )}
            </div>
            {selectedRun?.snapshots?.length ? (
              <div className="sc-table-wrap">
                <table className="sc-table" style={{ minWidth: 440 }}>
                  <thead>
                    <tr>
                      <th>Target Name</th>
                      <th className="num">Share</th>
                      <th className="num">Allocated Amount (MYR)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedRun.snapshots.map((s, idx) => (
                      <tr key={`${s.target_name}-${idx}`}>
                        <td>{s.target_name}</td>
                        <td className="num">{s.share_percentage != null ? `${formatNumber(s.share_percentage, 2)}%` : '-'}</td>
                        <td className="num">{formatNumber(s.allocated_amount, 2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="sc-hint">No allocation snapshots selected. Run an allocation or pick a row from Runs History.</p>
            )}
          </article>

          <article className="sc-card" style={{ overflow: 'hidden' }}>
            <div className="sc-card-head">
              <div>
                <h2 className="sc-h2">Runs History &amp; Audit</h2>
                <p className="sc-hint">Immutable snapshots and allocation audit log entries</p>
              </div>
              <span className="sc-tag">{runs.length} run(s)</span>
            </div>
            <div className="sc-table-wrap">
              <table className="sc-table">
                <thead>
                  <tr>
                    <th>Run ID</th>
                    <th>Expense ID</th>
                    <th>Rule ID</th>
                    <th className="num">Total (MYR)</th>
                    <th>Run By</th>
                    <th>Run At</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {runs.map((run) => (
                    <tr key={run.id} className={selectedRun && Number(selectedRun.id) === Number(run.id) ? 'sc-row-over' : ''}>
                      <td className="sc-code">{runCode(run)}</td>
                      <td className="sc-code">{run.expense_code || expenseCode(run.expense_id, run.transaction_date)}</td>
                      <td className="sc-code">{ruleCode(run.rule_id)}</td>
                      <td className="num">{formatNumber(run.total_amount, 2)}</td>
                      <td>{run.run_by_name || '-'}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>{formatDateTime(run.run_at).slice(0, 10)}</td>
                      <td><StatusBadge status={run.status || 'Completed'} /></td>
                      <td>
                        <button
                          type="button"
                          className="sc-text-btn"
                          onClick={() => { setSelectedRun(run); setConflict(null); setNotice('') }}
                        >
                          View
                        </button>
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
