import { request } from './client'

export const getReminders = (days = 7) => request(`/v1/reminders?days=${encodeURIComponent(days)}`)
