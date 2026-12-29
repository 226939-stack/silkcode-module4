import { Link, Outlet } from 'react-router-dom'

export default function Layout() {
  return (
    <div className="app-layout">
      <nav className="app-nav">
        <Link to="/">Dashboard</Link>
        <Link to="/expenses/new">New Expense</Link>
        <Link to="/expenses">Expenses</Link>
      </nav>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  )
}