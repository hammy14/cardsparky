// Centralized API configuration
const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3001'

// Denick is the central content hub (announcements, tips, news, affiliate cards).
// Separate origin in production; defaults to API_BASE for local dev.
const DENICK_BASE = import.meta.env.VITE_DENICK_API_URL ?? API_BASE

export const API = {
  BASE: API_BASE,
  AUTH: `${API_BASE}/api/auth`,
  MYCARDS: `${API_BASE}/api/mycards`,
  WISHLIST: `${API_BASE}/api/wishlist`,
  ANALYSIS: `${API_BASE}/api/analysis`,
  PT: `${API_BASE}/api/pt`,

  // Denick public content API + this site's id in the Denick site registry.
  CONTENT: `${DENICK_BASE}/api/content`,
  DENICK: DENICK_BASE, // base for the Learn Hub render package (appends /api/content/learn/…)
  SITE_ID: 1,

  // Helper to build database-specific URLs
  db: (db, table, endpoint) => `${API_BASE}/api/${db}/${endpoint}/${table}`,
}

export default API
