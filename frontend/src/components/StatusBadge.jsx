const TONES = {
  Paid: 'sc-badge-paid',
  'Partially Paid': 'sc-badge-partial',
  Pending: 'sc-badge-pending',
  Approved: 'sc-badge-approved',
  Overdue: 'sc-badge-overdue',
  Completed: 'sc-badge-paid',
  Active: 'sc-badge-paid',
  Inactive: 'sc-badge-teal',
  Rejected: 'sc-badge-overdue',
  Submitted: 'sc-badge-pending',
  Upcoming: 'sc-badge-pending',
  Admin: 'sc-badge-approved',
  Staff: 'sc-badge-teal',
  Approver: 'sc-badge-paid',
  Management: 'sc-badge-info',
  neutral: 'sc-badge-teal',
}

export default function StatusBadge({ status, tone }) {
  const key = status || 'Unknown'
  const cls = tone || TONES[key] || 'sc-badge-teal'
  return <span className={`sc-badge ${cls}`}>{key}</span>
}

// Matches the status pill logic used on Expenses and Dashboard.
export function PaymentBadge({ expense }) {
  if (expense.is_overdue) return <span className="sc-badge sc-badge-overdue">Overdue</span>
  const status = expense.payment_status || 'Pending'
  return <span className={`sc-badge ${TONES[status] || 'sc-badge-pending'}`}>{status}</span>
}
