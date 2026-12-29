import { request } from './client'

// Master-data endpoints are provided by the backend meta module. These fallbacks
// mirror database/seed.sql so pages stay usable when the meta routes are not merged yet.
export const FALLBACK_COST_CENTERS = [
  { id: 1, name: 'Central Kitchen' },
  { id: 2, name: 'MyKiosk' },
  { id: 3, name: 'Catering' },
  { id: 4, name: 'Community Programmes' },
  { id: 5, name: 'General Administration' },
]

export const FALLBACK_CATEGORIES = [
  { id: 1, name: 'Electricity', parent_group: 'Utilities' },
  { id: 2, name: 'Water', parent_group: 'Utilities' },
  { id: 3, name: 'Cooking Gas', parent_group: 'Utilities' },
  { id: 4, name: 'Internet & Telephone', parent_group: 'Utilities' },
  { id: 5, name: 'Premises Rental', parent_group: 'Premises' },
  { id: 6, name: 'Cleaning Supplies', parent_group: 'Premises' },
  { id: 7, name: 'Equipment Maintenance', parent_group: 'Equipment' },
  { id: 8, name: 'Equipment Depreciation', parent_group: 'Equipment' },
  { id: 9, name: 'Manpower & Wages', parent_group: 'Manpower & Admin' },
  { id: 10, name: 'Printing & Stationery', parent_group: 'Manpower & Admin' },
  { id: 11, name: 'Fuel & Delivery', parent_group: 'Transportation' },
  { id: 12, name: 'Marketing', parent_group: 'Other' },
]

export const FALLBACK_USERS = [
  { id: 1, name: 'Pei YiLan', role: 'Admin' },
  { id: 2, name: 'Ding Zihan', role: 'Approver' },
  { id: 3, name: 'Zhou Mo', role: 'Staff' },
  { id: 4, name: 'Li Xuan', role: 'Staff' },
  { id: 5, name: 'Zhao Fangxuan', role: 'Staff' },
]

export function toList(res) {
  if (Array.isArray(res)) return res
  if (res && Array.isArray(res.data)) return res.data
  return []
}

// Throwing variants (used by pages that edit master data and must show real errors).
export async function listCostCenters() {
  return toList(await request('/v1/cost-centers'))
}

export async function listExpenseCategories() {
  return toList(await request('/v1/expense-categories'))
}

export async function listUsers() {
  return toList(await request('/v1/users'))
}

// Tolerant variants (used to populate form selects).
export async function getCostCenters() {
  try {
    return await listCostCenters()
  } catch {
    return FALLBACK_COST_CENTERS
  }
}

export async function getExpenseCategories() {
  try {
    return await listExpenseCategories()
  } catch {
    return FALLBACK_CATEGORIES
  }
}

export async function getUsers() {
  try {
    return await listUsers()
  } catch {
    return FALLBACK_USERS
  }
}
