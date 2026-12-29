export default function PageHeader({ eyebrow, title, subtitle, actions }) {
  return (
    <header className="m4-header">
      <div className="m4-header-text">
        {eyebrow && <p className="m4-eyebrow">{eyebrow}</p>}
        <h1 className="m4-title">{title}</h1>
        {subtitle && <p className="m4-sub">{subtitle}</p>}
      </div>
      {actions && <div className="m4-header-actions">{actions}</div>}
    </header>
  )
}
