export default function StatCard({ label, value, hint, tone = 'default' }) {
  return (
    <div className={`m4-stat m4-stat-${tone}`}>
      <span className="m4-stat-label">{label}</span>
      <strong className="m4-stat-value">{value}</strong>
      {hint && <span className="m4-stat-hint">{hint}</span>}
    </div>
  )
}
