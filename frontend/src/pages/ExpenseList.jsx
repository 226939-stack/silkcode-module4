import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'

export default function ExpenseList() {
  const [expenses, setExpenses] = useState([])
  const [categories, setCategories] = useState([])
  const [costCenters, setCostCenters] = useState([])
  const [filters, setFilters] = useState({ month: '', category_id: '', cost_center_id: '', payment_status: '', search: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([api.get('/v1/expense-categories'), api.get('/v1/cost-centers')])
      .then(([c, cc]) => { setCategories(c); setCostCenters(cc) })
      .catch((e) => setError(e.message))
  }, [])

  const load = () => {
    setLoading(true)
    setError('')
    const qs = new URLSearchParams()
    Object.entries(filters).forEach(([k, v]) => { if (v) qs.set(k, v) })
    const query = qs.toString()
    api.get(`/v1/expenses${query ? `?${query}` : ''}`)
      .then((res) => setExpenses(res.data || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const onFilterChange = (e) => setFilters((f) => ({ ...f, [e.target.name]: e.target.value }))

  const onDelete = async (id) => {
    if (!window.confirm('Delete this expense?')) return
    try {
      await api.del(`/v1/expenses/${id}`)
      load()
    } catch (e) { setError(e.message) }
  }

  return (
    <div>
      <h1>Expenses</h1>
      <Link to="/expenses/new">+ New Expense</Link>
      {error && <p className="error">{error}</p>}
      <div className="filters">
        <input type="month" name="month" value={filters.month} onChange={onFilterChange} />
        <select name="category_id" value={filters.category_id} onChange={onFilterChange}>
          <option value="">All Categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select name="cost_center_id" value={filters.cost_center_id} onChange={onFilterChange}>
          <option value="">All Cost Centers</option>
          {costCenters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select name="payment_status" value={filters.payment_status} onChange={onFilterChange}>
          <option value="">All Status</option>
          <option>Pending</option><option>Partially Paid</option><option>Paid</option>
        </select>
        <input name="search" placeholder="Search description/supplier" value={filters.search} onChange={onFilterChange} />
        <button type="button" onClick={load}>Filter</button>
      </div>
      {loading ? <p>Loading...</p> : (
        <table>
          <thead>
            <tr><th>Date</th><th>Category</th><th>Cost Center</th><th>Description</th><th>Amount</th><th>Status</th><th>Overdue</th><th>Action</th></tr>
          </thead>
          <tbody>
            {expenses.map((e) => (
              <tr key={e.id}>
                <td>{e.transaction_date}</td>
                <td>{e.category_name}</td>
                <td>{e.cost_center_name}</td>
                <td>{e.description}</td>
                <td>RM {Number(e.amount).toFixed(2)}</td>
                <td>{e.payment_status}</td>
                <td>{e.is_overdue ? 'Yes' : ''}</td>
                <td><button onClick={() => onDelete(e.id)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}