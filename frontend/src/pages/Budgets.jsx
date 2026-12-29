import { useEffect, useState } from 'react'
import { request } from '../api/client'

export default function Budgets() {
  const [month, setMonth] = useState('2026-12')
  const [budgets, setBudgets] = useState([])
  const [variance, setVariance] = useState([])

  async function load() {
    const b = await request(`/v1/budgets?month=${month}`)
    setBudgets(b.data || [])
    const v = await request(`/v1/budgets/variance?month=${month}`)
    setVariance(v.data || [])
  }

  useEffect(() => { load() }, [])

  return (
    <div>
      <h1>Budgets</h1>
      <input value={month} onChange={(e) => setMonth(e.target.value)} />
      <button onClick={load}>Load</button>
      <h2>Budgets</h2>
      <pre>{JSON.stringify(budgets, null, 2)}</pre>
      <h2>Variance</h2>
      <pre>{JSON.stringify(variance, null, 2)}</pre>
    </div>
  )
}