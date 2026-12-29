import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import ExpenseEntry from './pages/ExpenseEntry'
import ExpenseList from './pages/ExpenseList'
import Reports from './pages/Reports'
import Allocation from './pages/Allocation'
import Budgets from './pages/Budgets'
import Payments from './pages/Payments'
import CostCenters from './pages/CostCenters'
import Approvals from './pages/Approvals'
import Users from './pages/Users'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/expenses/new" element={<ExpenseEntry />} />
          <Route path="/expenses" element={<ExpenseList />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/allocation" element={<Allocation />} />
          <Route path="/budgets" element={<Budgets />} />
          <Route path="/payments" element={<Payments />} />
          <Route path="/cost-centers" element={<CostCenters />} />
          <Route path="/approvals" element={<Approvals />} />
          <Route path="/users" element={<Users />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}