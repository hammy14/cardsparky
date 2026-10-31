// Global fetch interceptor — attaches the signed session token to every
// CardSparky API request so we don't have to touch ~190 individual fetch()
// call sites. Imported once, first thing, in src/main.jsx.
//
// It only adds the header for our own API (absolute VITE_API_URL base or a
// relative /api path), never for third-party URLs. On a 401 that signals the
// token is missing/expired, it broadcasts a `cs-auth-expired` event so the
// AuthContext can log the user out and prompt a fresh sign-in.
export const TOKEN_KEY = 'cs_token'
const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3001'

function urlOf(input) {
  if (typeof input === 'string') return input
  if (input && typeof input.url === 'string') return input.url
  try { return String(input) } catch { return '' }
}
function isApiUrl(url) {
  return url.startsWith(`${API_BASE}/api`) || url.startsWith('/api')
}

if (typeof window !== 'undefined' && !window.__csFetchPatched) {
  const origFetch = window.fetch.bind(window)
  window.fetch = async (input, init = {}) => {
    let nextInit = init
    try {
      const url = urlOf(input)
      const token = localStorage.getItem(TOKEN_KEY)
      if (token && isApiUrl(url)) {
        const headers = new Headers(
          (init && init.headers) ||
          (typeof input !== 'string' && input && input.headers) ||
          {}
        )
        if (!headers.has('Authorization')) headers.set('Authorization', `Bearer ${token}`)
        nextInit = { ...init, headers }
      }
    } catch { /* fall through with original init */ }

    const res = await origFetch(input, nextInit)
    if (res.status === 401) {
      try {
        const url = urlOf(input)
        // Only react to our own API's auth failures, and not the login call
        // itself (a bad password is a normal 401, not an expired session).
        if (isApiUrl(url) && !url.includes('/api/auth/login') && localStorage.getItem(TOKEN_KEY)) {
          window.dispatchEvent(new CustomEvent('cs-auth-expired'))
        }
      } catch { /* ignore */ }
    }
    return res
  }
  window.__csFetchPatched = true
}
