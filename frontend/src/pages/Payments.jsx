import { Fragment, useCallback, useState } from 'react'
import PageHeader from '../components/PageHeader'
import Panel from '../components/Panel'
import StatCard from '../components/StatCard'
import StateBlock from '../components/StateBlock'
import StatusBadge from '../components/StatusBadge'
import { useAsyncData } from '../hooks/useAsyncData'
import { getReminders } from '../api/payments'
import { updatePayment } from '../api/expenses'
import { daysFromToday, formatDate, formatRM, toNumber } from '../utils/format'
import '../styles/m4.css'

const DAY_OPTIONS = [3, 7, 14, 30]

function BillTable({
  bills,
  busyId,
  editState,
  emptyText,
  onOpenEdit,
  onCancelEdit,
  onEditChange,
  onSaveEdit,
  onMarkPaid,
}) {
  if (bills.length === 0) {
    return <div className="m4-state m4-state-empty">{emptyText}</div>
  }
  return (
    <div className="m4-table-wrap">
      <table className="m4-table">
        <thead>
          <tr>
            <th>Due date</th>
            <th>Bill</th>
            <th>Cost centre</th>
            <th>Status</th>
            <th className="m4-num">Amount</th>
            <th className="m4-num">Outstanding</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {bills.map((bill) => {
            const amount = toNumber(bill.amount)
            const paid = toNumber(bill.amount_paid)
            const outstanding = Math.max(amount - paid, 0)
            const delta = daysFromToday(bill.due_date)
            const timing = delta < 0 ? `${Math.abs(delta)} day(s) overdue` : delta === 0 ? 'Due today' : `Due in ${delta} day(s)`
            const editing = editState && editState.id === bill.id
            return (
              <Fragment key={bill.id}>
                <tr>
                  <td>
                    <div className="m4-strong">{formatDate(bill.due_date)}</div>
                    <div className={delta < 0 ? 'm4-timing m4-timing-late' : 'm4-timing'}>
                      {timing}
                    </div>
                  </td>
                  <td>
                    <div className="m4-strong">{bill.description || '(no description)'}</div>
                    <div className="m4-muted">
                      {bill.supplier || 'No supplier'} · {bill.category_name || 'Uncategorised'}
                    </div>
                  </td>
                  <td>{bill.cost_center_name || '-'}</td>
                  <td>
                    <StatusBadge status={bill.is_overdue ? 'Overdue' : bill.payment_status} />
                  </td>
                  <td className="m4-num">{formatRM(amount)}</td>
                  <td className="m4-num m4-strong">{formatRM(outstanding)}</td>
                  <td>
                    <div className="m4-row-actions">
                      <button
                        type="button"
                        className="m4-btn m4-btn-sm"
                        disabled={busyId === bill.id}
                        onClick={() => onMarkPaid(bill)}
                      >
                        Mark as paid
                      </button>
                      <button
                        type="button"
                        className="m4-btn m4-btn-secondary m4-btn-sm"
                        disabled={busyId === bill.id}
                        onClick={() => onOpenEdit(bill)}
                      >
                        Partial / other...
                      </button>
                    </div>
                  </td>
                </tr>
                {editing && (
                  <tr className="m4-edit-row">
                    <td colSpan={7}>
                      <div className="m4-inline-editor">
                        <label className="m4-field">
                          <span>Amount paid (RM)</span>
                          <input
                            className="m4-input"
                            type="number"
                            min="0"
                            step="0.01"
                            value={editState.amount_paid}
                            onChange={(event) =>
                              onEditChange({ ...editState, amount_paid: event.target.value })
                            }
                          />
                        </label>
                        <label className="m4-field">
                          <span>New payment status</span>
                          <select
                            className="m4-select"
                            value={editState.payment_status}
                            onChange={(event) =>
                              onEditChange({ ...editState, payment_status: event.target.value })
                            }
                          >
                            <option value="Partially Paid">Partially Paid</option>
                            <option value="Paid">Paid</option>
                            <option value="Approved">Approved</option>
                            <option value="Pending">Pending</option>
                          </select>
                        </label>
                        <button
                          type="button"
                          className="m4-btn m4-btn-sm"
                          disabled={busyId === bill.id}
                          onClick={() => onSaveEdit(bill)}
                        >
                          Save payment
                        </button>
                        <button
                          type="button"
                          className="m4-btn m4-btn-ghost m4-btn-sm"
                          onClick={onCancelEdit}
                        >
                          Cancel
                        </button>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export default function Payments() {
  const [days, setDays] = useState(7)
  const [busyId, setBusyId] = useState(null)
  const [editState, setEditState] = useState(null)
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')

  const loadReminders = useCallback(async () => {
    const res = await getReminders(days)
    return { upcoming: res.upcoming || [], overdue: res.overdue || [] }
  }, [days])
  const { loading, error, data, reload } = useAsyncData(loadReminders, `reminders-${days}`)

  const overdue = data?.overdue || []
  const upcoming = data?.upcoming || []

  const outstandingOf = (bill) => Math.max(toNumber(bill.amount) - toNumber(bill.amount_paid), 0)
  const overdueTotal = overdue.reduce((sum, bill) => sum + outstandingOf(bill), 0)
  const upcomingTotal = upcoming.reduce((sum, bill) => sum + outstandingOf(bill), 0)
  const outstandingTotal = overdueTotal + upcomingTotal

  async function markPaid(bill) {
    setNotice('')
    setActionError('')
    setBusyId(bill.id)
    try {
      await updatePayment(bill.id, {
        payment_status: 'Paid',
        amount_paid: Number(bill.amount),
      })
      setNotice(`"${bill.description || 'Bill'}" marked as paid.`)
      if (editState && editState.id === bill.id) setEditState(null)
      reload()
    } catch (err) {
      setActionError(err.message || 'Could not update the payment.')
    } finally {
      setBusyId(null)
    }
  }

  function openEdit(bill) {
    setNotice('')
    setActionError('')
    setEditState({
      id: bill.id,
      amount_paid: String(bill.amount_paid ?? 0),
      payment_status:
        bill.payment_status === 'Paid' ? 'Partially Paid' : bill.payment_status || 'Partially Paid',
    })
  }

  async function saveEdit(bill) {
    setNotice('')
    setActionError('')
    const paid = Number(editState.amount_paid)
    if (editState.amount_paid === '' || !Number.isFinite(paid) || paid < 0) {
      setActionError('Enter a valid amount paid (0 or more).')
      return
    }
    if (editState.payment_status === 'Partially Paid' && paid <= 0) {
      setActionError('A partial payment needs an amount greater than 0.')
      return
    }
    const status = editState.payment_status
    const amountPaid = status === 'Paid' ? Number(bill.amount) : paid
    setBusyId(bill.id)
    try {
      await updatePayment(bill.id, { payment_status: status, amount_paid: amountPaid })
      setNotice(`Payment for "${bill.description || 'Bill'}" updated.`)
      setEditState(null)
      reload()
    } catch (err) {
      setActionError(err.message || 'Could not update the payment.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="m4-page">
      <PageHeader
        eyebrow="F07 · Payment Status & Reminders"
        title="Payments & Reminders"
        subtitle="Track bills that are overdue or becoming due, and record payments as they are made."
        actions={
          <div className="m4-toolbar">
            <label className="m4-inline-field">
              <span>Due within</span>
              <select
                className="m4-select"
                value={days}
                onChange={(event) => setDays(Number(event.target.value))}
              >
                {DAY_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option} days
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="m4-btn m4-btn-secondary" onClick={reload}>
              Refresh
            </button>
          </div>
        }
      />

      <StateBlock loading={loading} error={error} onRetry={reload}>
        {data && (
          <>
            <div className="m4-grid m4-grid-3 m4-section">
              <StatCard
                label="Overdue bills"
                value={formatRM(overdueTotal)}
                hint={`${overdue.length} bill(s) past their due date`}
                tone={overdue.length > 0 ? 'danger' : 'good'}
              />
              <StatCard
                label={`Due within ${days} days`}
                value={formatRM(upcomingTotal)}
                hint={`${upcoming.length} bill(s) coming up`}
                tone={upcoming.length > 0 ? 'warn' : 'default'}
              />
              <StatCard
                label="Total outstanding"
                value={formatRM(outstandingTotal)}
                hint="Unpaid balance across bills with a due date"
              />
            </div>

            {notice && <p className="m4-alert m4-alert-success">{notice}</p>}
            {actionError && <p className="m4-alert m4-alert-error">{actionError}</p>}

            <Panel
              className="m4-section m4-panel-danger"
              title={`Overdue Bills (${overdue.length})`}
              subtitle="Bills past their due date that are not fully paid"
            >
              <BillTable
                bills={overdue}
                busyId={busyId}
                editState={editState}
                emptyText="No overdue bills. All bills are paid or still within their due date."
                onOpenEdit={openEdit}
                onCancelEdit={() => setEditState(null)}
                onEditChange={setEditState}
                onSaveEdit={saveEdit}
                onMarkPaid={markPaid}
              />
            </Panel>

            <Panel
              className="m4-section"
              title={`Upcoming Bills (${upcoming.length})`}
              subtitle={`Unpaid bills due in the next ${days} days`}
            >
              <BillTable
                bills={upcoming}
                busyId={busyId}
                editState={editState}
                emptyText={`No bills are due within the next ${days} days.`}
                onOpenEdit={openEdit}
                onCancelEdit={() => setEditState(null)}
                onEditChange={setEditState}
                onSaveEdit={saveEdit}
                onMarkPaid={markPaid}
              />
            </Panel>

            <p className="m4-note">
              Overdue is calculated dynamically: due date has passed, the bill is not fully paid, and the
              status is not Paid. Use &quot;Partial / other...&quot; to record partial payments or change the
              status.
            </p>
          </>
        )}
      </StateBlock>
    </div>
  )
}
