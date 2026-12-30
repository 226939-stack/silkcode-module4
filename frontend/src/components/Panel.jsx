export default function Panel({ title, subtitle, actions, children, className = '' }) {
  return (
    <section className={`m4-panel ${className}`}>
      {(title || actions) && (
        <div className="m4-panel-head">
          <div className="m4-panel-heading">
            {title && <h2 className="m4-panel-title">{title}</h2>}
            {subtitle && <p className="m4-panel-sub">{subtitle}</p>}
          </div>
          {actions && <div className="m4-panel-actions">{actions}</div>}
        </div>
      )}
      <div className="m4-panel-body">{children}</div>
    </section>
  )
}
