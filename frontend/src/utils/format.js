// Shared formatting helpers for Module 4 pages (owner: Zhao Fangxuan).

export const CHART_COLORS = [
  '#0e6b50', '#2f8f6f', '#7bb89f', '#c98a2b', '#b4552d', '#5b7f9e',
  '#8a6bb8', '#6b7c75', '#a3b18a', '#d4a373', '#4f6d7a', '#9c6644',
]

export function toNumber(value) {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

export function formatRM(value, digits = 2) {
  const n = toNumber(value)
  const sign = n < 0 ? '-' : ''
  const abs = Math.abs(n).toLocaleString('en-MY', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
  return `${sign}RM ${abs}`
}

export const currency = formatRM

export function formatSignedRM(value) {
  const n = toNumber(value)
  if (n === 0) return 'RM 0.00'
  return `${n > 0 ? '+' : '-'}${formatRM(Math.abs(n))}`
}

export function formatNumber(value, digits = 0) {
  return toNumber(value).toLocaleString('en-MY', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
}

// Unit costs such as RM 0.35 per pack; keeps 4 decimals only for very small values.
export function formatUnitCost(value) {
  const n = toNumber(value)
  if (n !== 0 && Math.abs(n) < 0.01) return formatRM(n, 4)
  return formatRM(n, 2)
}

export function currentMonth() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function isValidMonth(value) {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value || '')
}

export function shiftMonth(month, delta) {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function monthLabel(month) {
  if (!isValidMonth(month)) return month
  const [y, m] = month.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
}

function utcDay(dateStr) {
  const [y, m, d] = String(dateStr).slice(0, 10).split('-').map(Number)
  return Date.UTC(y, (m || 1) - 1, d || 1)
}

export function todayISO() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// Whole days from today to dateStr (negative = in the past).
export function daysFromToday(dateStr) {
  return Math.round((utcDay(dateStr) - utcDay(todayISO())) / 86400000)
}

export function formatDate(dateStr) {
  if (!dateStr) return '-'
  const [y, m, d] = String(dateStr).slice(0, 10).split('-').map(Number)
  if (!y || !m || !d) return String(dateStr)
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

// MySQL DATETIME strings arrive as "YYYY-MM-DD HH:MM:SS" (dateStrings: true).
export function formatDateTime(value) {
  if (!value) return '-'
  return String(value).replace('T', ' ').slice(0, 16)
}

// Stable human-readable expense reference shown across the UI (EXP-YYYY-NNN).
export function expenseCode(id, transactionDate) {
  if (!id) return '-'
  const year = transactionDate ? String(transactionDate).slice(0, 4) : ''
  return `EXP-${year}-${String(id).padStart(3, '0')}`
}
