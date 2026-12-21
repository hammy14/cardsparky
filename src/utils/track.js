// Thin wrapper around the GTM dataLayer. Pushes a named event (plus optional
// params) so Google Tag Manager can turn it into a GA4 event / conversion.
// Safe to call anywhere — no-ops if the dataLayer isn't present.
export function track(event, params = {}) {
  try {
    if (typeof window === 'undefined') return
    window.dataLayer = window.dataLayer || []
    window.dataLayer.push({ event, ...params })
  } catch { /* analytics must never break the app */ }
}

export default track
