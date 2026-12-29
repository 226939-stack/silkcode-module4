import { useState } from 'react'

export default function Approvals() {
  const [records, setRecords] = useState([])
  return (
    <div>
      <h1>Expense Approvals (Simplified)</h1>
      <p>Approval records will be connected to backend endpoints.</p>
      <pre>{JSON.stringify(records, null, 2)}</pre>
    </div>
  )
}