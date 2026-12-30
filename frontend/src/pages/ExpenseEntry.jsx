import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'

const emptyForm = {
  transaction_date: new Date().toISOString().slice(0, 10),
  category_id: '',
  cost_center_id: '',
  description: '',
  amount: '',
  supplier: '',
  payment_method: 'Bank Transfer',
  payment_status: 'Pending',
  amount_paid: 0,
  due_date: '',
  created_by: 1,
}

export default function ExpenseEntry() {
  const navigate = useNavigate()
  const [categories, setCategories] = useState([])
  const [costCenters, setCostCenters] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [file, setFile] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    Promise.all([api.get('/v1/expense-categories'), api.get('/v1/cost-centers')])
      .then(([c, cc]) => { setCategories(c); setCostCenters(cc) })
      .catch((e) => setError(e.message))
  }, [])

  const onChange = (e) => {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      const payload = {
        ...form,
        category_id: Number(form.category_id),
        cost_center_id: Number(form.cost_center_id),
        amount: Number(form.amount),
        amount_paid: Number(form.amount_paid || 0),
        created_by: Number(form.created_by),
        receipt_url: null,
      }
      const created = await api.post('/v1/expenses', payload)
      const id = created.id || created.expense_id
      if (file && id) {
        const fd = new FormData()
        fd.append('receipt', file)
        await api.upload(`/v1/expenses/${id}/receipt`, fd)
      }
      navigate('/expenses')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <h1>New Expense</h1>
      {error && <p className="error">{error}</p>}
      <form onSubmit={onSubmit}>
        <div><label>Date<input type="date" name="transaction_date" value={form.transaction_date} onChange={onChange} required /></label></div>
        <div><label>Category
          <select name="category_id" value={form.category_id} onChange={onChange} required>
            <option value="">Select...</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label></div>
        <div><label>Cost Center
          <select name="cost_center_id" value={form.cost_center_id} onChange={onChange} required>
            <option value="">Select...</option>
            {costCenters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label></div>
        <div><label>Description<input name="description" value={form.description} onChange={onChange} required /></label></div>
        <div><label>Amount (MYR)<input type="number" step="0.01" name="amount" value={form.amount} onChange={onChange} required /></label></div>
        <div><label>Supplier<input name="supplier" value={form.supplier} onChange={onChange} /></label></div>
        <div><label>Payment Method
          <select name="payment_method" value={form.payment_method} onChange={onChange}>
            <option>Bank Transfer</option><option>Cash</option><option>Credit Card</option><option>E-Wallet</option>
          </select>
        </label></div>
        <div><label>Payment Status
          <select name="payment_status" value={form.payment_status} onChange={onChange}>
            <option>Pending</option><option>Partially Paid</option><option>Paid</option>
          </select>
        </label></div>
        <div><label>Amount Paid<input type="number" step="0.01" name="amount_paid" value={form.amount_paid} onChange={onChange} /></label></div>
        <div><label>Due Date<input type="date" name="due_date" value={form.due_date} onChange={onChange} /></label></div>
        <div><label>Receipt (jpg/png/pdf, max 5MB)
          <input type="file" accept=".jpg,.jpeg,.png,.pdf" onChange={(e) => setFile(e.target.files[0] || null)} />
        </label></div>
        <button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Expense'}</button>
      </form>
    </div>
  )
}