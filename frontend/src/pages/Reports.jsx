import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, Legend } from 'recharts'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { request } from '../api/client'

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8']

export default function Reports() {
  const [month, setMonth] = useState('2026-12')
  const [monthly, setMonthly] = useState(null)
  const [byCategory, setByCategory] = useState([])
  const [byCostCenter, setByCostCenter] = useState([])
  const [error, setError] = useState('')

  async function load() {
    try {
      setError('')
      const [m, c, cc] = await Promise.all([
        request(`/v1/reports/monthly?month=${month}`),
        request(`/v1/reports/by-category?month=${month}`),
        request(`/v1/reports/by-cost-center?month=${month}`)
      ])
      setMonthly(m)
      setByCategory(c.data || c || [])
      setByCostCenter(cc.data || cc || [])
    } catch (e) {
      setError(e.message || 'Failed to load reports')
    }
  }

  useEffect(() => { load() }, [])

  function exportPdf() {
    const doc = new jsPDF()
    doc.text('SilkCode Module 4 — Monthly Report', 14, 16)
    doc.text(`Month: ${month}`, 14, 22)

    const rows = byCategory.map((r) => [
      r.category_name || '',
      r.total_amount || ''
    ])

    autoTable(doc, {
      startY: 28,
      head: [['Category', 'Total Amount (MYR)']],
      body: rows
    })

    doc.save(`silkcode-monthly-report-${month}.pdf`)
  }

  return (
    <div>
      <h1>Reports</h1>
      <div>
        <input value={month} onChange={(e) => setMonth(e.target.value)} placeholder="YYYY-MM" />
        <button onClick={load}>Load</button>
        <button onClick={exportPdf}>Export PDF</button>
      </div>
      {error && <p style={{ color: 'red' }}>{error}</p>}

      <h2>Monthly Summary</h2>
      <pre>{JSON.stringify(monthly, null, 2)}</pre>

      <h2>By Category</h2>
      <BarChart width={600} height={300} data={byCategory}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="category_name" />
        <YAxis />
        <Tooltip />
        <Bar dataKey="total_amount" fill="#0088FE" />
      </BarChart>

      <h2>By Cost Centre</h2>
      <PieChart width={500} height={300}>
        <Pie data={byCostCenter} dataKey="total_amount" nameKey="cost_center_name" cx="50%" cy="50%" outerRadius={100} label>
          {byCostCenter.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
        </Pie>
        <Tooltip />
        <Legend />
      </PieChart>
    </div>
  )
}