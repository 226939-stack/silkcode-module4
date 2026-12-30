import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import Icon from './Icon'

const NAV = [
  { to: '/', label: 'Dashboard', icon: 'dashboard', end: true },
  { to: '/expenses/new', label: 'New Expense', icon: 'add_circle', end: true },
  { to: '/expenses', label: 'Expenses', icon: 'list_alt', end: true },
  { to: '/reports', label: 'Reports', icon: 'bar_chart', end: true },
  { to: '/allocation', label: 'Allocation', icon: 'account_tree', end: true },
  { to: '/budgets', label: 'Budgets', icon: 'savings', end: true },
  { to: '/payments', label: 'Payments', icon: 'notifications_active', end: true },
  { to: '/cost-centers', label: 'Cost Centres', icon: 'storefront', end: true },
  { to: '/approvals', label: 'Approvals', icon: 'verified', end: true },
  { to: '/users', label: 'Users', icon: 'group', end: true },
]

export const DEMO_USERS = {
  Admin: { id: 1, name: 'Puan Aminah', initials: 'PA' },
  Staff: { id: 2, name: 'Encik Razak', initials: 'ER' },
  Approver: { id: 3, name: 'Hajah Zaleha', initials: 'HZ' },
}

export default function Layout() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [role, setRole] = useState(() => {
    try { return localStorage.getItem('silkcode_demo_role') || 'Admin' } catch { return 'Admin' }
  })
  const location = useLocation()
  const user = DEMO_USERS[role] || DEMO_USERS.Admin

  function switchRole(next) {
    setRole(next)
    try { localStorage.setItem('silkcode_demo_role', next) } catch { /* ignore */ }
  }

  const navLinks = (onNavigate) => NAV.map((item) => (
    <NavLink
      key={item.to}
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      className={({ isActive }) => `sc-nav-link ${isActive ? 'active' : ''}`}
    >
      <Icon name={item.icon} size={20} />
      <span>{item.label}</span>
    </NavLink>
  ))

  return (
    <div className="sc-app">
      <div className="sc-shell">
        {/* Desktop frosted sidebar */}
        <aside className="sc-sidebar" aria-label="Main navigation">
          <div className="sc-sidebar-brand">
            <div className="sc-brand-avatar"><Icon name="receipt_long" size={20} /></div>
            <div>
              <p className="sc-brand-title">SilkCode</p>
              <p className="sc-brand-sub">IKES Nanding · Mod 4</p>
            </div>
          </div>
          <nav className="sc-nav">{navLinks()}</nav>
          <div className="sc-sidebar-footer">
            <div className="sc-user-row">
              <div className="sc-user-id">
                <span className="sc-user-avatar">{user.initials}</span>
                <span className="sc-user-name" id="current-user-name">{user.name}</span>
              </div>
              <select
                aria-label="Demo role switcher"
                className="sc-role-select"
                value={role}
                onChange={(e) => switchRole(e.target.value)}
              >
                <option value="Admin">Admin</option>
                <option value="Staff">Staff</option>
                <option value="Approver">Approver</option>
              </select>
            </div>
            <p className="sc-brand-sub">Utilities &amp; Operating Expenses</p>
          </div>
        </aside>

        {/* 375px mobile navigation drawer */}
        {drawerOpen && (
          <div className="sc-drawer-backdrop" role="dialog" aria-modal="true" aria-label="Navigation menu">
            <div className="sc-drawer" onClick={(e) => e.stopPropagation()}>
              <div className="sc-drawer-head">
                <div className="sc-user-id">
                  <span className="sc-brand-avatar"><Icon name="receipt_long" size={18} /></span>
                  <span className="sc-brand-title">SilkCode</span>
                </div>
                <button type="button" className="sc-icon-btn" aria-label="Close navigation menu" onClick={() => setDrawerOpen(false)}>
                  <Icon name="close" size={20} />
                </button>
              </div>
              <nav className="sc-nav" aria-label="Mobile navigation">
                {navLinks(() => setDrawerOpen(false))}
              </nav>
              <div className="sc-sidebar-footer">
                <div className="sc-user-row">
                  <span className="sc-label-sm">Role</span>
                  <select
                    aria-label="Mobile role switcher"
                    className="sc-role-select"
                    value={role}
                    onChange={(e) => switchRole(e.target.value)}
                  >
                    <option value="Admin">Admin</option>
                    <option value="Staff">Staff</option>
                    <option value="Approver">Approver</option>
                  </select>
                </div>
                <p className="sc-brand-sub">{user.name} · Utilities &amp; Operating Expenses</p>
              </div>
            </div>
          </div>
        )}

        <div className="sc-main-col">
          <header className="sc-topbar">
            <div className="sc-topbar-mobile">
              <button type="button" className="sc-menu-btn" aria-label="Open navigation menu" onClick={() => setDrawerOpen(true)}>
                <Icon name="menu" size={20} />
              </button>
              <span className="sc-brand-title">SilkCode</span>
              <span className="sc-brand-sub">IKES Nanding</span>
            </div>
            <p className="sc-topbar-desktop">IKES Nanding Community Food Enterprise</p>
          </header>
          <main className="sc-page" key={location.pathname}>
            <Outlet context={{ role, currentUser: user }} />
          </main>
        </div>
      </div>
    </div>
  )
}
