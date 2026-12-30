import { API_BASE, request } from './client'

export const getRules = () => request('/v1/allocation-rules')
export const createRule = (payload) => request('/v1/allocation-rules', { method: 'POST', body: payload })
export const runAllocation = (payload) => request('/v1/allocations/run', { method: 'POST', body: payload })
export const getRuns = () => request('/v1/allocations/runs')
export const getAllocations = (month) => request(`/v1/allocations?month=${encodeURIComponent(month)}`)

// Returns HTTP status and parsed body even on 409 so the UI can show the
// existing run and explain why duplicate runs are blocked.
export async function runAllocationDetailed(payload) {
  const res = await fetch(`${API_BASE}/v1/allocations/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  let body = {}
  try {
    body = await res.json()
  } catch {
    body = { error: `HTTP ${res.status}` }
  }
  return { status: res.status, ok: res.ok, body }
}
