import { useCallback } from 'react'
import PageHeader from '../components/PageHeader'
import Panel from '../components/Panel'
import StateBlock from '../components/StateBlock'
import StatusBadge from '../components/StatusBadge'
import { useAsyncData } from '../hooks/useAsyncData'
import { listUsers } from '../api/meta'
import '../styles/m4.css'

const ROLE_TONES = {
  Admin: 'paid',
  Approver: 'approved',
  Management: 'partial',
  Staff: 'pending',
}

const ROLE_GUIDE = [
  { role: 'Admin', text: 'Maintains master data: cost centres, categories, users and budgets.' },
  { role: 'Approver', text: 'Reviews and approves pending expenses before payment (F12).' },
  { role: 'Management', text: 'Reads dashboards, monthly reports and exports for decision making.' },
  { role: 'Staff', text: 'Records day-to-day expenses and receipts (F02 / F04).' },
]

export default function Users() {
  const loadUsers = useCallback(() => listUsers(), [])
  const { loading, error, data, reload } = useAsyncData(loadUsers, 'users')
  const users = data || []

  return (
    <div className="m4-page">
      <PageHeader
        eyebrow="F15 · Staff / Responsible Person Management (simplified)"
        title="Team & Roles"
        subtitle="Prototype directory of the people who record expenses, run allocations and approve payments. Full authentication is a shared system-level module; this page is a lightweight role list for the demo."
      />

      <div className="m4-grid m4-grid-4 m4-section">
        {ROLE_GUIDE.map((item) => (
          <div key={item.role} className="m4-panel m4-role-card">
            <StatusBadge status={item.role} tone={ROLE_TONES[item.role] || 'neutral'} />
            <p className="m4-muted">{item.text}</p>
          </div>
        ))}
      </div>

      <Panel
        className="m4-section"
        title={`Team Members (${users.length})`}
        subtitle="Used as the responsible person (created_by), allocator (run_by) and approver in the prototype"
        actions={
          <button type="button" className="m4-btn m4-btn-ghost m4-btn-sm" onClick={reload}>
            Refresh
          </button>
        }
      >
        <StateBlock
          loading={loading}
          error={error}
          onRetry={reload}
          empty={users.length === 0}
          emptyText="No users found."
        >
          <div className="m4-table-wrap">
            <table className="m4-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Email</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>{user.id}</td>
                    <td className="m4-strong">{user.name}</td>
                    <td>
                      <span className={`m4-badge m4-badge-${ROLE_TONES[user.role] || 'neutral'}`}>
                        {user.role}
                      </span>
                    </td>
                    <td>{user.email || '-'}</td>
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
