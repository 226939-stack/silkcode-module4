export default function StateBlock({ loading, error, empty, emptyText, onRetry, children }) {
  if (loading) {
    return (
      <div className="m4-state m4-state-loading" role="status">
        <span className="m4-spinner" aria-hidden="true" />
        <span>Loading...</span>
      </div>
    )
  }
  if (error) {
    return (
      <div className="m4-state m4-state-error" role="alert">
        <p className="m4-state-title">Could not load this section</p>
        <p className="m4-state-detail">{error}</p>
        {onRetry && (
          <button type="button" className="m4-btn m4-btn-secondary m4-btn-sm" onClick={onRetry}>
            Try again
          </button>
        )}
      </div>
    )
  }
  if (empty) {
    return <div className="m4-state m4-state-empty">{emptyText || 'Nothing to show yet.'}</div>
  }
  return children
}
