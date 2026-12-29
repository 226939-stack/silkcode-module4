import { request } from './client'

export const getRules = () => request('/v1/allocation-rules')
export const createRule = (payload) => request('/v1/allocation-rules', { method: 'POST', body: payload })
export const runAllocation = (payload) => request('/v1/allocations/run', { method: 'POST', body: payload })
export const getRuns = () => request('/v1/allocations/runs')
export const getAllocations = (month) => request(`/v1/allocations?month=${encodeURIComponent(month)}`)
