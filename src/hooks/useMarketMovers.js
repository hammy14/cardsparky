import { useState, useEffect } from 'react'
import { API } from '../config/api'

// Public, anonymized trending data for the Home Market Movers widget.
export function useMarketMovers() {
  const [data, setData] = useState({ mostAdded: [], gainers: [], losers: [], asOf: null })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    setLoading(true)
    fetch(`${API.BASE}/api/public/movers`, { signal: controller.signal })
      .then(r => { if (!r.ok) throw new Error(`movers ${r.status}`); return r.json() })
      .then(d => {
        if (!active) return
        setData({ mostAdded: d.mostAdded ?? [], gainers: d.gainers ?? [], losers: d.losers ?? [], asOf: d.asOf ?? null })
        setLoading(false)
      })
      .catch(err => { if (active && err.name !== 'AbortError') { setError(err.message); setLoading(false) } })
    return () => { active = false; controller.abort() }
  }, [])

  return { ...data, loading, error }
}

export default useMarketMovers
