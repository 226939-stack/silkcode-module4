import { useEffect, useState } from 'react'
import { api } from '../api/client'

export default function Dashboard() {
  const [expenses, setExpenses] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/v1/expenses')
      .then((res) => setExpenses(res.data || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <p>Loading...</p>
  if (error) return <p className="error">Error: {error}</p>

  const total = expenses.reduce((s, e) => s + Number(e.amount), 0)
  const paid = expenses.filter((e) => e.payment_status === 'Paid').length
  const pending = expenses.filter((e) => e.payment_status === 'Pending').length
  const overdue = expenses.filter((e) => e.is_overdue).length

  const byCategory = expenses.reduce((acc, e) => {
    acc[e.category_name] = (acc[e.category_name] || 0) + Number(e.amount)
    return acc
  }, {})

  return (
    <div>
      <h1>Dashboard</h1>
      <div className="cards">
        <div className="card"><h3>Total Expenses</h3><p>RM {total.toFixed(2)}</p></div>
        <div className="card"><h3>Records</h3><p>{expenses.length}</p></div>
        <div className="card"><h3>Paid</h3><p>{paid}</p></div>
        <div className="card"><h3>Pending</h3><p>{pending}</p></div>
        <div className="card"><h3>Overdue</h3><p>{overdue}</p></div>
      </div>
      <h2>By Category</h2>
      <ul>
        {Object.entries(byCategory).map(([name, amt]) => (
          <li key={name}>{name}: RM {amt.toFixed(2)}</li>
        ))}
      </ul>
    </div>
  )
}