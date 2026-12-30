import { API_BASE, request } from './client'

const monthQuery = (month) => `month=${encodeURIComponent(month)}`

export const getMonthlyReport = (month) => request(`/v1/reports/monthly?${monthQuery(month)}`)
export const getByCategory = (month) => request(`/v1/reports/by-category?${monthQuery(month)}`)
export const getByCostCenter = (month) => request(`/v1/reports/by-cost-center?${monthQuery(month)}`)

export const exportPdfUrl = (month) => `${API_BASE}/v1/export/pdf?${monthQuery(month)}`
export const exportExcelUrl = (month) => `${API_BASE}/v1/export/excel?${monthQuery(month)}`
export const exportCsvUrl = (month) => `${API_BASE}/v1/export/csv?${monthQuery(month)}`

// Fetch the generated file so failed exports show an inline error instead of a blank tab.
export async function downloadExport(kind, month) {
  const url = kind === 'pdf' ? exportPdfUrl(month)
    : kind === 'excel' ? exportExcelUrl(month)
      : exportCsvUrl(month)
  const res = await fetch(url)
  if (!res.ok) {
    throw new Error(`Export ${kind.toUpperCase()} failed (HTTP ${res.status})`)
  }
  const blob = await res.blob()
  const disposition = res.headers.get('Content-Disposition') || ''
  const match = disposition.match(/filename="?([^";]+)"?/)
  const filename = match ? match[1] : `expenses-${month || 'all'}.${kind === 'excel' ? 'xlsx' : kind}`
  const objectUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(objectUrl), 2000)
  return filename
}
