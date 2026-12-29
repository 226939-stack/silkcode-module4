const TONES = {
  Paid: 'paid',
  'Partially Paid': 'partial',
  Pending: 'pending',
  Approved: 'approved',
  Overdue: 'overdue',
  Completed: 'paid',
  Active: 'paid',
  Inactive: 'neutral',
}

export default function StatusBadge({ status, tone }) {
  const key = status || 'Unknown'
  const cls = tone || TONES[key] || 'neutral'
  return <span className={`m4-badge m4-badge-${cls}`}>{key}</span>
}
