import { useState, useEffect } from 'react'
import { API } from '../config/api'

// Fetches this site's public content (announcements, tips, news, affiliate cards)
// from the central Denick content hub. One call powers several Home sections.
export function useSiteContent() {
  const [data, setData] = useState({ announcements: [], tips: [], news: [], affiliates: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    setLoading(true)
    fetch(`${API.CONTENT}/public/${API.SITE_ID}`, { signal: controller.signal })
      .then(r => { if (!r.ok) throw new Error(`content ${r.status}`); return r.json() })
      .then(d => {
        if (!active) return
        setData({
          announcements: d.announcements ?? [],
          tips: d.tips ?? [],
          news: d.news ?? [],
          affiliates: d.affiliates ?? [],
        })
        setLoading(false)
      })
      .catch(err => {
        if (active && err.name !== 'AbortError') { setError(err.message); setLoading(false) }
      })
    return () => { active = false; controller.abort() }
  }, [])

  return { ...data, loading, error }
}

export default useSiteContent
