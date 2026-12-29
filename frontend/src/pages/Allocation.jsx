import { useEffect, useState } from 'react'
import { request } from '../api/client'

export default function Allocation() {
  const [rules, setRules] = useState([])
  const [runs, setRuns] = useState([])
  const [expenseId, setExpenseId] = useState('2')
  const [ruleId, setRuleId] = useState('1')
  const [message, setMessage] = useState('')

  async function load() {
    try {
      const r = await request('/v1/allocation-rules')
      setRules(r.data || [])
      const rr = await request('/v1/allocations/runs')
      setRuns(rr.data || [])
    } catch (e) {
      setMessage(e.message)
    }
  }

  useEffect(() => { load() }, [])

  async function runAllocation() {
    try {
      setMessage('')
      const res = await request('/v1/allocations/run', {
        method: 'POST',
        body: { expense_id: Number(expenseId), rule_id: Number(ruleId), run_by: 1 }
      })
      setMessage(`Allocation run #${res.run_id}: total RM${res.total_amount}`)
      load()
    } catch (e) {
      setMessage(e.message)
    }
  }

  return (
    <div>
      <h1>Cost Allocation</h1>
      <div>
        <label>Expense ID: <input value={expenseId} onChange={(e) => setExpenseId(e.target.value)} /></label>
        <label>Rule ID: <input value={ruleId} onChange={(e) => setRuleId(e.target.value)} /></label>
        <button onClick={runAllocation}>Run Allocation</button>
      </div>
      {message && <p>{message}</p>}

      <h2>Rules</h2>
      <pre>{JSON.stringify(rules, null, 2)}</pre>

      <h2>Runs</h2>
      <pre>{JSON.stringify(runs, null, 2)}</pre>
    </div>
  )
}