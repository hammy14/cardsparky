import { useState } from 'react'
import { API } from '../config/api'

const RECENT_KEY = 'cs_recently_viewed'
const FAVS_KEY = 'cs_favorites'
const TOKEN_KEY = 'cs_token'
const MAX_RECENT = 5

function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback }
  catch { return fallback }
}

export function useUserPrefs() {
  const [recentlyViewed, setRecentlyViewed] = useState(() => load(RECENT_KEY, []))
  const [favorites, setFavorites] = useState(() => load(FAVS_KEY, []))

  function addRecent(sportKey) {
    setRecentlyViewed(prev => {
      const updated = [sportKey, ...prev.filter(k => k !== sportKey)].slice(0, MAX_RECENT)
      localStorage.setItem(RECENT_KEY, JSON.stringify(updated))
      return updated
    })
    // Persist server-side for signed-in users (token attached by the global
    // fetch interceptor). Fire-and-forget; guests are skipped.
    try {
      if (localStorage.getItem(TOKEN_KEY)) {
        fetch(`${API.BASE}/api/mycards/recent-views`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ item_type: 'sport', item_key: sportKey }),
        }).catch(() => {})
      }
    } catch { /* ignore */ }
  }

  function toggleFavorite(sportKey) {
    setFavorites(prev => {
      const updated = prev.includes(sportKey)
        ? prev.filter(k => k !== sportKey)
        : [...prev, sportKey]
      localStorage.setItem(FAVS_KEY, JSON.stringify(updated))
      return updated
    })
  }

  return { recentlyViewed, favorites, addRecent, toggleFavorite }
}
