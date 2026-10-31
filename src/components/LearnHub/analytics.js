// Lightweight Learn Hub analytics client (fire-and-forget).
import { API } from '../../config/api'

export function trackLearnEvent(section, event = 'view', owner = '') {
  if (!section) return
  try {
    fetch(`${API.BASE}/api/learn/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ section, event, owner }),
      keepalive: true,
    }).catch(() => {})
  } catch {}
}

export async function fetchPopular() {
  try {
    const res = await fetch(`${API.BASE}/api/learn/popular`)
    const data = await res.json()
    return data.rows || []
  } catch { return [] }
}
