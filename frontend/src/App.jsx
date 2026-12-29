import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import ExpenseEntry from './pages/ExpenseEntry'
import ExpenseList from './pages/ExpenseList'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/expenses/new" element={<ExpenseEntry />} />
          <Route path="/expenses" element={<ExpenseList />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}