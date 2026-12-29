import { useCallback, useState } from 'react'
import PageHeader from '../components/PageHeader'
import Panel from '../components/Panel'
import StatCard from '../components/StatCard'
import StateBlock from '../components/StateBlock'
import StatusBadge from '../components/StatusBadge'
import { useAsyncData } from '../hooks/useAsyncData'
import { listExpenses, updatePayment } from '../api/expenses'
import { formatDate, formatRM, toNumber } from '../utils/format'
import '../styles/m4.css'

const TABS = [
  { key: 'Pending', label: 'Pending approval' },
  { key: 'Approved', label: 'Approved - awaiting payment' },
]

export default function Approvals() {
  const [tab, setTab] = useState('Pending')
  const [busyId, setBusyId] = useState(null)
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')

  const loadQueue = useCallback(async () => {
    const [pending, approved] = await Promise.all([
      listExpenses({ payment_status: 'Pending' }),
      listExpenses({ payment_status: 'Approved' }),
    ])
    return { Pending: pending.data || [], Approved: approved.data || [] }
  }, [])
  const { loading, error, data, reload } = useAsyncData(loadQueue, 'approval-queue')

  const pending = data?.Pending || []
  const approved = data?.Approved || []
  const bills = tab === 'Pending' ? pending : approved
  const pendingTotal = pending.reduce((sum, row) => sum + toNumber(row.amount), 0)
  const approvedTotal = approved.reduce((sum, row) => sum + toNumber(row.amount), 0)

  async function changeStatus(expense, status) {
    setNotice('')
    setActionError('')
    setBusyId(expense.id)
    try {
      await updatePayment(expense.id, {
        payment_status: status,
        amount_paid: toNumber(expense.amount_paid),
      })
      setNotice(
        status === 'Approved'
          ? `Expense #${expense.id} approved and ready for payment.`
          : `Expense #${expense.id} returned to Pending.`
      )
      reload()
    } catch (err) {
      setActionError(err.message || 'Could not update the approval status.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="m4-page">
      <PageHeader
        eyebrow="F12 · Expense Approval Record (simplified)"
        title="Expense Approvals"
        subtitle="Authorised staff review pending expenses and approve them before payment. Approved expenses then move to the payment workflow."
      />

      <div className="m4-grid m4-grid-2 m4-section">
        <StatCard
          label="Pending approval"
          value={`${pending.length} expense(s)`}
          hint={`Total ${formatRM(pendingTotal)} waiting for review`}
          tone={pending.length > 0 ? 'warn' : 'good'}
        />
        <StatCard
          label="Approved - awaiting payment"
          value={`${approved.length} expense(s)`}
          hint={`Total ${formatRM(approvedTotal)} ready to be paid`}
        />
      </div>

      {notice && <p className="m4-alert m4-alert-success">{notice}</p>}
      {actionError && <p className="m4-alert m4-alert-error">{actionError}</p>}

      <Panel className="m4-section">
        <div className="m4-tabs" role="tablist">
          {TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={tab === item.key}
              className={`m4-tab ${tab === item.key ? 'm4-tab-active' : ''}`}
              onClick={() => setTab(item.key)}
            >
              {item.label}
              <span className="m4-tab-count">
                {item.key === 'Pending' ? pending.length : approved.length}
              </span>
            </button>
          ))}
        </div>

        <StateBlock loading={loading} error={error} onRetry={reload}>
          {bills.length === 0 ? (
            <div className="m4-state m4-state-empty">
              {tab === 'Pending'
                ? 'No expenses are waiting for approval.'
                : 'No approved expenses are awaiting payment.'}
            </div>
          ) : (
            <div className="m4-table-wrap">
              <table className="m4-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Expense</th>
                    <th>Category</th>
                    <th>Cost centre</th>
                    <th>Recorded by</th>
                    <th>Status</th>
                    <th className="m4-num">Amount</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {bills.map((expense) => (
                    <tr key={expense.id}>
                      <td>{formatDate(expense.transaction_date)}</td>
                      <td>
                        <div className="m4-strong">
                          #{expense.id} · {expense.description || '(no description)'}
                        </div>
                        <div className="m4-muted">{expense.supplier || 'No supplier'}</div>
                      </td>
                      <td>{expense.category_name || '-'}</td>
                      <td>{expense.cost_center_name || '-'}</td>
                      <td>{expense.created_by_name || '-'}</td>
                      <td>
                        <StatusBadge status={expense.payment_status} />
                      </td>
                      <td className="m4-num m4-strong">{formatRM(expense.amount)}</td>
                      <td>
                        {tab === 'Pending' ? (
                          <button
                            type="button"
                            className="m4-btn m4-btn-sm"
                            disabled={busyId === expense.id}
                            onClick={() => changeStatus(expense, 'Approved')}
                          >
                            Approve
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="m4-btn m4-btn-secondary m4-btn-sm"
                            disabled={busyId === expense.id}
                            onClick={() => changeStatus(expense, 'Pending')}
                          >
                            Return to pending
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </StateBlock>
      </Panel>

      <p className="m4-note">
        Prototype scope (F12 simplified): approvals are recorded through the expense payment status
        (Pending → Approved → Paid). The approval_records audit table is reserved for a future release
        with a dedicated approvals endpoint.
      </p>
    </div>
  )
}
