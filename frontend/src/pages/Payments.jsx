import { useCallback, useEffect, useState } from 'react'
import { updatePayment } from '../api/expenses'
import { getReminders } from '../api/payments'
import Icon from '../components/Icon'
import { EmptyState, ErrorState, LoadingState, StateSwitch } from '../components/StitchStates'
import { usePageState } from '../hooks/usePageState'
import { PaymentBadge } from '../components/StatusBadge'
import { currency, daysFromToday, expenseCode, formatDate, formatNumber, toNumber } from '../utils/format'

const outstandingOf = (bill) => Math.max(toNumber(bill.amount) - toNumber(bill.amount_paid), 0)

function BillCards({ bills, tab, busyId, onMarkPaid }) {
  if (!bills.length) {
    return (
      <EmptyState
        title={tab === 'upcoming' ? 'No upcoming bills' : 'No overdue bills'}
        description={tab === 'upcoming'
          ? 'All bills within the selected window are settled.'
          : 'Every bill with a due date is paid or still within its due date.'}
        icon={tab === 'upcoming' ? 'check_circle' : 'verified'}
      />
    )
  }
  return bills.map((bill) => {
    const delta = daysFromToday(bill.due_date)
    const timing = tab === 'overdue'
      ? `${Math.abs(delta)} day(s) overdue`
      : delta === 0 ? 'Due today' : `${delta} day(s) remaining`
    return (
      <article className={`sc-reminder-card ${tab}`} key={bill.id}>
        <div>
          <p className="sc-reminder-title">
            <span className="sc-code">{expenseCode(bill.id, bill.transaction_date)}</span> · {bill.description || bill.category_name}
          </p>
          <p className={`sc-reminder-meta ${tab === 'overdue' ? 'overdue' : ''}`}>
            Due: {formatDate(bill.due_date)} · {timing} · {bill.cost_center_name || '-'}
            {bill.supplier ? ` · ${bill.supplier}` : ''}
          </p>
        </div>
        <div className="sc-reminder-right">
          <span className={`sc-reminder-amount ${tab === 'overdue' ? 'overdue' : ''}`}>
            {currency(outstandingOf(bill))}
          </span>
          <PaymentBadge expense={bill} />
          <button
            type="button"
            className="sc-pill-btn sc-pill-secondary sc-pill-sm"
            disabled={busyId === bill.id}
            onClick={() => onMarkPaid(bill)}
          >
            {busyId === bill.id ? 'Saving...' : 'Mark Paid'}
          </button>
        </div>
      </article>
    )
  })
}

export default function Payments() {
  const [days, setDays] = useState(10)
  const [tab, setTab] = useState('upcoming')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await getReminders(days)
      setData({ upcoming: res.upcoming || [], overdue: res.overdue || [] })
    } catch (err) {
      setError(err.message || 'Unable to load payment reminders')
    } finally {
      setLoading(false)
    }
  }, [days])

  useEffect(() => { load() }, [load, refreshKey])

  async function markPaid(bill) {
    setBusyId(bill.id)
    setNotice('')
    try {
      await updatePayment(bill.id, { payment_status: 'Paid', amount_paid: Number(bill.amount) })
      setNotice(`${expenseCode(bill.id, bill.transaction_date)} marked as Paid.`)
      load()
    } catch (err) {
      setNotice(err.message || 'Unable to update payment')
    } finally {
      setBusyId(null)
    }
  }

  const { viewState, setViewState, effective, loadingPreview } = usePageState({
    loading, error, isEmpty: !data, onRefresh: load
  })
  const upcoming = data?.upcoming || []
  const overdue = data?.overdue || []
  const upcomingTotal = upcoming.reduce((sum, b) => sum + outstandingOf(b), 0)
  const overdueTotal = overdue.reduce((sum, b) => sum + outstandingOf(b), 0)

  return (
    <>
      <div className="sc-page-head">
        <div>
          <h1 className="sc-h1">Payments &amp; Reminders</h1>
          <p className="sc-subtitle">Track upcoming due dates and overdue bills so nothing is missed.</p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <select
            aria-label="Upcoming window"
            className="sc-select"
            style={{ width: 'auto', minWidth: 150 }}
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
          >
            {[7, 10, 14, 30].map((d) => <option key={d} value={d}>Due in {d} days</option>)}
          </select>
        </div>
      </div>

      <StateSwitch value={viewState} onChange={(v) => { setViewState(v); if (v === 'ready') load() }} />

      {effective === 'loading' && (
        <LoadingState
          label="Loading payment reminders..."
          hint={loadingPreview ? 'Preview state — returning to Live Data shortly.' : undefined}
        />
      )}
      {effective === 'error' && <ErrorState title="Unable to load payments" message={error} onRetry={() => { setViewState('ready'); load() }} />}
      {effective === 'empty' && (
        <EmptyState
          title="No bills with due dates"
          description="Set a due date on an expense to see upcoming and overdue reminders here."
          icon="notifications_active"
        />
      )}

      {effective === 'ready' && data && (
        <>
          <section className="sc-three-grid" aria-label="Payment summary">
            <article className="sc-card sc-card-lime sc-stat-card">
              <div className="sc-stat-top">
                <span className="sc-stat-label">Upcoming (MYR)</span>
                <Icon name="schedule" size={20} />
              </div>
              <div>
                <p className="sc-stat-value">{formatNumber(upcomingTotal, 2)}</p>
                <p className="sc-stat-meta">{upcoming.length} bills due in {days} days</p>
              </div>
            </article>
            <article className="sc-card sc-card-pink sc-stat-card">
              <div className="sc-stat-top">
                <span className="sc-stat-label">Overdue (MYR)</span>
                <Icon name="warning" size={20} />
              </div>
              <div>
                <p className="sc-stat-value">{formatNumber(overdueTotal, 2)}</p>
                <p className="sc-stat-meta">{overdue.length} bills past due date</p>
              </div>
            </article>
            <article className="sc-card sc-stat-card">
              <div className="sc-stat-top">
                <span className="sc-stat-label">Total Outstanding (MYR)</span>
                <Icon name="payments" size={20} />
              </div>
              <div>
                <p className="sc-stat-value">{formatNumber(upcomingTotal + overdueTotal, 2)}</p>
                <p className="sc-stat-meta">Unpaid balance on reminders</p>
              </div>
            </article>
          </section>

          {notice && (
            <div className={`sc-note ${notice.includes('marked as Paid') ? 'success' : 'danger'}`}>
              <Icon name={notice.includes('marked as Paid') ? 'check_circle' : 'error'} size={20} />
              <p>{notice}</p>
            </div>
          )}

          <div role="tablist" aria-label="Payment reminders" className="sc-tabs">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'upcoming'}
              className={`sc-tab ${tab === 'upcoming' ? 'active' : ''}`}
              onClick={() => setTab('upcoming')}
            >
              Upcoming ({upcoming.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'overdue'}
              className={`sc-tab ${tab === 'overdue' ? 'active' : ''}`}
              onClick={() => setTab('overdue')}
            >
              Overdue ({overdue.length})
            </button>
          </div>

          <div role="tabpanel" className="sc-tab-panel">
            {viewState === 'empty' ? (
              <EmptyState title="No payment reminders" description="No upcoming or overdue expenses to display." icon="inbox" />
            ) : (
              <BillCards bills={tab === 'upcoming' ? upcoming : overdue} tab={tab} busyId={busyId} onMarkPaid={markPaid} />
            )}
          </div>

          <p className="sc-hint">
            Overdue is calculated dynamically: the due date has passed, the bill is not fully paid, and the status is not Paid.
          </p>
        </>
      )}
    </>
  )
}
