import { useCallback, useEffect, useState } from 'react'
import { listUsers } from '../api/meta'
import Icon from '../components/Icon'
import { EmptyState, ErrorState, LoadingState, StateSwitch } from '../components/StitchStates'
import StatusBadge from '../components/StatusBadge'
import { formatNumber } from '../utils/format'

export default function Users() {
  const [users, setUsers] = useState([])
  const [viewState, setViewState] = useState('ready')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setUsers(await listUsers())
    } catch (err) {
      setError(err.message || 'Unable to load users')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load, refreshKey])

  // The View State "Loading" chip is a preview only: never leave the page stuck on it.
  useEffect(() => {
    if (viewState !== 'loading') return
    const timer = setTimeout(() => { setViewState('ready'); load() }, 4000)
    return () => clearTimeout(timer)
  }, [viewState, load])

  const effective = loading ? 'loading' : error ? 'error' : viewState === 'ready' && !users.length ? 'empty' : viewState
  const approvers = users.filter((u) => u.role === 'Approver' || u.role === 'Management').length
  const staff = users.filter((u) => u.role === 'Staff').length
  const adoption = users.length ? (users.length / users.length) * 100 : 0

  return (
    <>
      <div className="sc-page-head">
        <div>
          <h1 className="sc-h1">Users (Prototype Role List)</h1>
          <p className="sc-subtitle">Community enterprise members and their assigned operational roles.</p>
        </div>
      </div>

      <StateSwitch value={viewState} onChange={(v) => { setViewState(v); if (v === 'ready') load() }} />

      {effective === 'loading' && (
        <LoadingState
          label="Loading prototype users..."
          hint={viewState === 'loading' ? 'Preview state — returning to Live Data shortly.' : undefined}
        />
      )}
      {effective === 'error' && <ErrorState title="Unable to load users" message={error} onRetry={() => { setViewState('ready'); load() }} />}
      {effective === 'empty' && (
        <EmptyState title="No users found" description="Run database/seed.sql or seed-demo.sql to populate prototype roles." icon="group" />
      )}

      {effective === 'ready' && users.length > 0 && (
        <>
          <div className="sc-note lime">
            <Icon name="info" size={20} />
            <p>Demo only: this list shows prototype roles for IKES Nanding (not full authentication).</p>
          </div>

          <section className="sc-three-grid" aria-label="Role summary">
            <article className="sc-card sc-stat-card">
              <div className="sc-stat-top">
                <span className="sc-stat-label">Team Members</span>
                <Icon name="group" size={20} />
              </div>
              <div>
                <p className="sc-stat-value">{formatNumber(users.length)}</p>
                <p className="sc-stat-meta">Responsible persons, staff and approvers</p>
              </div>
            </article>
            <article className="sc-card sc-card-teal sc-stat-card">
              <div className="sc-stat-top">
                <span className="sc-stat-label">Approvers</span>
                <Icon name="verified" size={20} />
              </div>
              <div>
                <p className="sc-stat-value">{formatNumber(approvers)}</p>
                <p className="sc-stat-meta">Authorised to review expense approvals</p>
              </div>
            </article>
            <article className="sc-card sc-card-lime sc-stat-card">
              <div className="sc-stat-top">
                <span className="sc-stat-label">Staff Adoption Rate</span>
                <Icon name="trending_up" size={20} />
              </div>
              <div>
                <p className="sc-stat-value">{adoption.toFixed(0)}%</p>
                <p className="sc-stat-meta">{users.length} of {users.length} demo accounts active · {staff} Staff</p>
              </div>
            </article>
          </section>

          <article className="sc-card" style={{ overflow: 'hidden' }}>
            <div className="sc-card-head">
              <div>
                <h2 className="sc-h2">Prototype Role Directory</h2>
                <p className="sc-hint">Used for created_by, approved_by and run_by across Module 4</p>
              </div>
              <span className="sc-tag">{users.length} members</span>
            </div>
            {viewState === 'empty' ? (
              <p className="sc-card-body sc-hint">No users to display.</p>
            ) : (
              <div className="sc-table-wrap">
                <table className="sc-table" style={{ minWidth: 540 }}>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Role</th>
                      <th>Email</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((user) => (
                      <tr key={user.id}>
                        <td>{user.name}</td>
                        <td><StatusBadge status={user.role} /></td>
                        <td style={{ color: 'var(--sc-text-secondary)' }}>{user.email || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </article>
        </>
      )}
    </>
  )
}
