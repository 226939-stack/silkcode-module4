import { useEffect, useState } from 'react'
import { request } from '../api/client'

export default function CostCenters() {
  const [items, setItems] = useState([])

  useEffect(() => {
    request('/v1/cost-centers').then((r) => setItems(r.data || [])).catch(console.error)
  }, [])

  return (
    <div>
      <h1>Cost Centres</h1>
      <pre>{JSON.stringify(items, null, 2)}</pre>
    </div>
  )
}