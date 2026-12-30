import Icon from './Icon'

export function LoadingState({ label = 'Loading data...', hint }) {
  return (
    <div className="sc-card sc-state" role="status">
      <div className="sc-spinner" />
      <p className="sc-state-title">{label}</p>
      {hint && <p className="sc-subtitle">{hint}</p>}
    </div>
  )
}

export function EmptyState({ title, description, icon = 'inbox', action }) {
  return (
    <div className="sc-card sc-state">
      <Icon name={icon} size={36} />
      <div>
        <p className="sc-state-title">{title}</p>
        {description && <p className="sc-subtitle">{description}</p>}
      </div>
      {action}
    </div>
  )
}

export function ErrorState({ title = 'Unable to load data', message, onRetry }) {
  return (
    <div className="sc-error-box" role="alert">
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <Icon name="error" size={24} />
        <div>
          <p className="sc-state-title">{title}</p>
          <p className="sc-subtitle">{message || 'Please check your connection and try again.'}</p>
        </div>
      </div>
      {onRetry && (
        <button type="button" className="sc-pill-btn sc-pill-danger" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  )
}

export function StateSwitch({ value, onChange }) {
  const options = [
    { key: 'ready', label: 'Live Data' },
    { key: 'loading', label: 'Loading' },
    { key: 'empty', label: 'Empty' },
    { key: 'error', label: 'Error' },
  ]
  return (
    <div className="sc-card sc-state-switch">
      <span className="sc-state-switch-label">View State:</span>
      <div className="sc-state-switch-btns">
        {options.map((opt) => (
          <button
            key={opt.key}
            type="button"
            className={`sc-state-chip ${value === opt.key ? 'active' : ''} ${opt.key === 'error' ? 'danger' : ''}`}
            onClick={() => onChange(opt.key)}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  )
}
