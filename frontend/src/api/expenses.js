import { request } from './client'

export function listExpenses(params = {}) {
  const query = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.set(key, value)
  })
  const qs = query.toString()
  return request(`/v1/expenses${qs ? `?${qs}` : ''}`)
}

export function updatePayment(expenseId, payload) {
  return request(`/v1/expenses/${expenseId}/payment`, { method: 'PATCH', body: payload })
}
