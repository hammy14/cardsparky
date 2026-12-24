import { useState, useEffect } from 'react'
import { API } from '../config/api'
// Public list of new & recent sets from the catalog's latest release years.
// Optional `sport` filters server-side; the unfiltered call also returns the
// list of available sports for the picklist (#2563).
export function useNewReleases(sport = '') {
  const [releases, setReleases] = useState([])
  const [sports, setSports] = useState([])
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    const controller = new AbortController()
    let active = true
    setLoading(true)
    const q = sport ? `?sport=${encodeURIComponent(sport)}` : ''
    fetch(`${API.BASE}/api/public/releases${q}`, { signal: controller.signal })
      .then(r => { if (!r.ok) throw new Error(`releases ${r.status}`); return r.json() })
      .then(d => {
        if (!active) return
        setReleases(d.releases ?? [])
        // Only the unfiltered response carries the sports list; keep the prior
        // list on filtered fetches so the picklist stays populated.
        if (Array.isArray(d.sports)) setSports(d.sports)
        setLoading(false)
      })
      .catch(err => { if (active && err.name !== 'AbortError') setLoading(false) })
    return () => { active = false; controller.abort() }
  }, [sport])
  return { releases, sports, loading }
}
export default useNewReleases
