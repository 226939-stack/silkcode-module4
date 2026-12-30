import { request } from './client'

export const getBudgets = (month) => request(`/v1/budgets?month=${encodeURIComponent(month)}`)
export const getBudgetSummary = (month) => request(`/v1/budgets/summary?month=${encodeURIComponent(month)}`)
export const getBudgetVariance = (month) => request(`/v1/budgets/variance?month=${encodeURIComponent(month)}`)
export const saveBudget = (payload) => request('/v1/budgets', { method: 'POST', body: payload })
