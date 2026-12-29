import { useEffect, useState } from 'react'
import { request } from '../api/client'

export default function Users() {
  const [users, setUsers] = useState([])

  useEffect(() => {
    request('/v1/users').then((r) => setUsers(r.data || [])).catch(console.error)
  }, [])

  return (
    <div>
      <h1>Users (Prototype Role List)</h1>
      <pre>{JSON.stringify(users, null, 2)}</pre>
    </div>
  )
}