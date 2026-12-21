import { useState, useEffect } from 'react'
import { API } from '../config/api'

// Public, anonymized community activity stats for the Home widget.
export function useCommunityActivity() {
  const [data, setData] = useState({ totalCards: 0, collectors: 0, addedThisWeek: 0, trendingPlayers: [] })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    fetch(`${API.BASE}/api/public/community`, { signal: controller.signal })
      .then(r => { if (!r.ok) throw new Error(`community ${r.status}`); return r.json() })
      .then(d => { if (active) { setData(d); setLoading(false) } })
      .catch(err => { if (active && err.name !== 'AbortError') setLoading(false) })
    return () => { active = false; controller.abort() }
  }, [])

  return { ...data, loading }
}

export default useCommunityActivity
