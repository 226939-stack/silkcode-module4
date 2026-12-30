import { useCallback, useEffect, useState } from 'react'
import { request } from '../api/client'
import { listCostCenters } from '../api/meta'
import { getByCostCenter } from '../api/reports'
import Icon from '../components/Icon'
import { EmptyState, ErrorState, LoadingState, StateSwitch } from '../components/StitchStates'
import { usePageState } from '../hooks/usePageState'
import StatusBadge from '../components/StatusBadge'
import { currentMonth, formatNumber, monthLabel } from '../utils/format'

export default function CostCenters() {
  const month = currentMonth()
  const [data, setData] = useState(null)
  const [form, setForm] = useState({ name: '', description: '' })
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [centers, report] = await Promise.all([listCostCenters(), getByCostCenter(month)])
      setData({ centers, spend: report.data || [] })
    } catch (err) {
      setError(err.message || 'Unable to load cost centres')
    } finally {
      setLoading(false)
    }
  }, [month])

  useEffect(() => { load() }, [load, refreshKey])

  async function handleAdd(event) {
    event.preventDefault()
    setNotice('')
    if (!form.name.trim()) {
      setNotice('Cost centre name is required.')
      return
    }
    setSaving(true)
    try {
      await request('/v1/cost-centers', {
        method: 'POST',
        body: { name: form.name.trim(), description: form.description.trim() || null },
      })
      setForm({ name: '', description: '' })
      setNotice(`Cost centre "${form.name.trim()}" added.`)
      load()
    } catch (err) {
      setNotice(err.message || 'Unable to add cost centre')
    } finally {
      setSaving(false)
    }
  }

  const { viewState, setViewState, effective, loadingPreview } = usePageState({
    loading, error, isEmpty: !data?.centers?.length, onRefresh: load
  })
  const spendMap = new Map((data?.spend || []).map((r) => [Number(r.cost_center_id), r]))
  const activeCount = (data?.centers || []).filter((c) => c.is_active !== 0 && c.is_active !== false).length

  return (
    <>
      <div className="sc-page-head">
        <div>
          <h1 className="sc-h1">Cost Centres</h1>
          <p className="sc-subtitle">Operating units across IKES Nanding that track utilities and expenses.</p>
        </div>
      </div>

      <StateSwitch value={viewState} onChange={(v) => { setViewState(v); if (v === 'ready') load() }} />

      {effective === 'loading' && (
        <LoadingState
          label="Loading cost centres..."
          hint={loadingPreview ? 'Preview state — returning to Live Data shortly.' : undefined}
        />
      )}
      {effective === 'error' && <ErrorState title="Unable to load cost centres" message={error} onRetry={() => { setViewState('ready'); load() }} />}
      {effective === 'empty' && (
        <EmptyState title="No cost centres found" description="Add the first operating cost centre below." icon="storefront" />
      )}

      {effective === 'ready' && data && (
        <>
          <div className="sc-note teal">
            <Icon name="storefront" size={20} />
            <p>
              {activeCount} active operating cost centres · Monthly spend shown for {monthLabel(month)} ({month}).
            </p>
          </div>

          <article className="sc-card" style={{ overflow: 'hidden' }}>
            <div className="sc-card-head">
              <div>
                <h2 className="sc-h2">Registered Cost Centres</h2>
                <p className="sc-hint">Used to classify expenses, budgets and shared allocation targets</p>
              </div>
              <span className="sc-tag">{data.centers.length} centres</span>
            </div>
            {viewState === 'empty' ? (
              <p className="sc-card-body sc-hint">No cost centres to display.</p>
            ) : (
              <div className="sc-table-wrap">
                <table className="sc-table" style={{ minWidth: 620 }}>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Description</th>
                      <th className="num">Monthly Spend (MYR)</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.centers.map((center) => {
                      const spend = spendMap.get(Number(center.id))
                      return (
                        <tr key={center.id}>
                          <td>{center.name}</td>
                          <td style={{ color: 'var(--sc-text-secondary)' }}>{center.description || '-'}</td>
                          <td className="num">{formatNumber(spend?.total_amount || 0, 2)}</td>
                          <td><StatusBadge status={center.is_active === 0 || center.is_active === false ? 'Inactive' : 'Active'} /></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </article>

          <article className="sc-card sc-card-pad">
            <h2 className="sc-h2" style={{ marginBottom: 4 }}>Add Cost Centre</h2>
            <p className="sc-hint" style={{ marginBottom: 16 }}>
              New cost centres become available immediately for expense entry and budgets.
            </p>
            <form className="sc-inline-form row" onSubmit={handleAdd}>
              <label className="sc-field" style={{ '--sc-flex': '1 1 200px' }}>
                <span className="sc-label-sm">Name</span>
                <input
                  className="sc-input"
                  type="text"
                  placeholder="e.g. Central Kitchen"
                  value={form.name}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                />
              </label>
              <label className="sc-field" style={{ '--sc-flex': '2 1 260px' }}>
                <span className="sc-label-sm">Description</span>
                <input
                  className="sc-input"
                  type="text"
                  placeholder="e.g. Main food preparation, baking, and packaging facility"
                  value={form.description}
                  onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                />
              </label>
              <button type="submit" className="sc-pill-btn sc-pill-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Add Cost Centre'}
              </button>
            </form>
            {notice && (
              <p className="sc-hint" style={{ marginTop: 12, color: notice.startsWith('Cost centre') ? 'var(--sc-success)' : 'var(--sc-danger)' }}>
                {notice}
              </p>
            )}
          </article>
        </>
      )}
    </>
  )
}
