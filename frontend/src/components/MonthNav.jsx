import { currentMonth, isValidMonth, shiftMonth } from '../utils/format'

export default function MonthNav({ value, onChange, label = 'Month' }) {
  function handleInput(event) {
    const next = event.target.value
    if (isValidMonth(next)) onChange(next)
  }

  return (
    <div className="m4-monthnav" role="group" aria-label={label}>
      <button
        type="button"
        className="m4-monthnav-btn"
        onClick={() => onChange(shiftMonth(value, -1))}
        aria-label="Previous month"
      >
        &lsaquo;
      </button>
      <input
        className="m4-monthnav-input"
        type="month"
        value={value}
        onChange={handleInput}
        aria-label={label}
      />
      <button
        type="button"
        className="m4-monthnav-btn"
        onClick={() => onChange(shiftMonth(value, 1))}
        aria-label="Next month"
      >
        &rsaquo;
      </button>
      {value !== currentMonth() && (
        <button
          type="button"
          className="m4-monthnav-today"
          onClick={() => onChange(currentMonth())}
        >
          This month
        </button>
      )}
    </div>
  )
}
