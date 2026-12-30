import { Link, Outlet } from 'react-router-dom'

export default function Layout() {
  return (
    <div className="app-layout">
      <nav className="app-nav">
        <Link to="/">Dashboard</Link>
        <Link to="/expenses/new">New Expense</Link>
        <Link to="/expenses">Expenses</Link>
        <Link to="/reports">Reports</Link>
        <Link to="/allocation">Allocation</Link>
        <Link to="/budgets">Budgets</Link>
        <Link to="/payments">Payments</Link>
        <Link to="/cost-centers">Cost Centres</Link>
        <Link to="/approvals">Approvals</Link>
        <Link to="/users">Users</Link>
      </nav>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  )
}