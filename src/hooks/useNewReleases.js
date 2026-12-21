import { useState, useEffect } from 'react'
import { API } from '../config/api'

// Public list of new & recent sets from the catalog's latest release years.
export function useNewReleases() {
  const [releases, setReleases] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    fetch(`${API.BASE}/api/public/releases`, { signal: controller.signal })
      .then(r => { if (!r.ok) throw new Error(`releases ${r.status}`); return r.json() })
      .then(d => { if (active) { setReleases(d.releases ?? []); setLoading(false) } })
      .catch(err => { if (active && err.name !== 'AbortError') setLoading(false) })
    return () => { active = false; controller.abort() }
  }, [])

  return { releases, loading }
}

export default useNewReleases
