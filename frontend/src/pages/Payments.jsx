import { useEffect, useState } from 'react'
import { request } from '../api/client'

export default function Payments() {
  const [reminders, setReminders] = useState({ upcoming: [], overdue: [] })
  const [message, setMessage] = useState('')

  async function load() {
    try {
      const r = await request('/v1/reminders')
      setReminders(r)
    } catch (e) {
      setMessage(e.message)
    }
  }

  useEffect(() => { load() }, [])

  return (
    <div>
      <h1>Payments & Reminders</h1>
      {message && <p style={{ color: 'red' }}>{message}</p>}
      <h2>Upcoming</h2>
      <pre>{JSON.stringify(reminders.upcoming, null, 2)}</pre>
      <h2>Overdue</h2>
      <pre>{JSON.stringify(reminders.overdue, null, 2)}</pre>
    </div>
  )
}