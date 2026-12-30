import { useCallback, useState } from 'react'
import PageHeader from '../components/PageHeader'
import Panel from '../components/Panel'
import StateBlock from '../components/StateBlock'
import StatusBadge from '../components/StatusBadge'
import { useAsyncData } from '../hooks/useAsyncData'
import { listCostCenters, listExpenseCategories } from '../api/meta'
import { request } from '../api/client'
import '../styles/m4.css'

export default function CostCenters() {
  const [form, setForm] = useState({ name: '', description: '' })
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')

  const loadCenters = useCallback(() => listCostCenters(), [])
  const centersState = useAsyncData(loadCenters, 'cost-centers')

  const loadCategories = useCallback(() => listExpenseCategories(), [])
  const categoriesState = useAsyncData(loadCategories, 'expense-categories')

  const centers = centersState.data || []
  const categories = categoriesState.data || []
  const activeCount = centers.filter((center) => center.is_active !== 0 && center.is_active !== false).length

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    setNotice('')
    const name = form.name.trim()
    if (!name) {
      setFormError('Cost centre name is required.')
      return
    }
    setSaving(true)
    try {
      await request('/v1/cost-centers', {
        method: 'POST',
        body: { name, description: form.description.trim() || null },
      })
      setNotice(`Cost centre "${name}" added.`)
      setForm({ name: '', description: '' })
      centersState.reload()
    } catch (err) {
      setFormError(err.message || 'Could not add the cost centre.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="m4-page">
      <PageHeader
        eyebrow="F10 · Cost Centre Management"
        title="Cost Centres"
        subtitle="Maintain the cost centres used to classify expenses and allocate shared costs: Central Kitchen, MyKiosk, Catering, Community Programmes and General Administration."
      />

      <div className="m4-grid m4-grid-2 m4-section">
        <Panel
          title={`Registered Cost Centres (${centers.length})`}
          subtitle={`${activeCount} active cost centre(s) available for expenses and budgets`}
          actions={
            <button type="button" className="m4-btn m4-btn-ghost m4-btn-sm" onClick={centersState.reload}>
              Refresh
            </button>
          }
        >
          <StateBlock
            loading={centersState.loading}
            error={centersState.error}
            onRetry={centersState.reload}
            empty={centers.length === 0}
            emptyText="No cost centres found."
          >
            <div className="m4-cc-grid">
              {centers.map((center) => (
                <article key={center.id} className="m4-cc-card">
                  <div className="m4-cc-head">
                    <span className="m4-cc-id">CC-{String(center.id).padStart(2, '0')}</span>
                    <StatusBadge status={center.is_active === 0 || center.is_active === false ? 'Inactive' : 'Active'} />
                  </div>
                  <h3 className="m4-cc-name">{center.name}</h3>
                  <p className="m4-muted">{center.description || 'No description provided.'}</p>
                </article>
              ))}
            </div>
          </StateBlock>
        </Panel>

        <Panel
          title="Add Cost Centre"
          subtitle="New cost centres become available immediately for expense entry and budgets"
        >
          <form className="m4-form" onSubmit={handleSubmit}>
            <div className="m4-form-grid">
              <label className="m4-field">
                <span>Cost centre name</span>
                <input
                  className="m4-input"
                  type="text"
                  placeholder="e.g. Central Kitchen"
                  value={form.name}
                  onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
                />
              </label>
              <label className="m4-field">
                <span>Description</span>
                <input
                  className="m4-input"
                  type="text"
                  placeholder="e.g. Food and snack production"
                  value={form.description}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, description: event.target.value }))
                  }
                />
              </label>
            </div>
            <div className="m4-form-actions">
              <button type="submit" className="m4-btn" disabled={saving}>
                {saving ? 'Saving...' : 'Add cost centre'}
              </button>
            </div>
          </form>
          {formError && <p className="m4-alert m4-alert-error">{formError}</p>}
          {notice && <p className="m4-alert m4-alert-success">{notice}</p>}
        </Panel>
      </div>

      <Panel
        className="m4-section"
        title={`Expense Categories (${categories.length})`}
        subtitle="Read-only reference list of expense categories grouped by parent group"
      >
        <StateBlock
          loading={categoriesState.loading}
          error={categoriesState.error}
          onRetry={categoriesState.reload}
          empty={categories.length === 0}
          emptyText="No expense categories found."
        >
          <div className="m4-table-wrap">
            <table className="m4-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Parent group</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((category) => (
                  <tr key={category.id}>
                    <td className="m4-strong">{category.name}</td>
                    <td>
                      <span className="m4-badge m4-badge-neutral">{category.parent_group}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </StateBlock>
      </Panel>
    </div>
  )
}
