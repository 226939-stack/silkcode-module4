import { API_BASE, request } from './client'

const monthQuery = (month) => `month=${encodeURIComponent(month)}`

export const getMonthlyReport = (month) => request(`/v1/reports/monthly?${monthQuery(month)}`)
export const getByCategory = (month) => request(`/v1/reports/by-category?${monthQuery(month)}`)
export const getByCostCenter = (month) => request(`/v1/reports/by-cost-center?${monthQuery(month)}`)

export const exportExcelUrl = (month) => `${API_BASE}/v1/export/excel?${monthQuery(month)}`
export const exportCsvUrl = (month) => `${API_BASE}/v1/export/csv?${monthQuery(month)}`
