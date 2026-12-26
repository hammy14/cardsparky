/**
 * Affiliate link builders.
 *
 * The tracking IDs are managed centrally in the Denick Admin Portal (the single
 * source of truth) and fetched at runtime from /api/affiliate/config, so they
 * can be changed in one place with no rebuild. The build-time VITE_* values are
 * kept only as an initial fallback until the runtime config loads (or if Denick
 * is unreachable). All public tracking tags, not secrets.
 */
const q = (s) => encodeURIComponent(s)

const TCG_CATEGORY = { pokemon: 'pokemon', mtg: 'magic', yugioh: 'yugioh', starwars: 'star-wars-unlimited', lorcana: 'disney-lorcana' }

// Mutable runtime config, seeded with build-time env as a fallback default.
const config = {
  amazon: import.meta.env.VITE_AMAZON_TAG || '',
  ebay: import.meta.env.VITE_EBAY_CAMPID || '',
  tcgplayer: import.meta.env.VITE_TCGPLAYER_IMPACT_URL || '',
}
let loaded = false

/** Load central affiliate IDs from the backend (once). Safe to call at startup. */
export async function loadAffiliateConfig() {
  if (loaded) return config
  try {
    const r = await fetch('/api/affiliate/config')
    if (r.ok) {
      const d = await r.json()
      if (d && typeof d === 'object') {
        if (d.amazon !== undefined) config.amazon = d.amazon || ''
        if (d.ebay !== undefined) config.ebay = d.ebay || ''
        if (d.tcgplayer !== undefined) config.tcgplayer = d.tcgplayer || ''
      }
      loaded = true
    }
  } catch { /* keep fallback defaults */ }
  return config
}

export function tcgplayerLink(query, game) {
  const cat = TCG_CATEGORY[game] || 'all'
  const dest = `https://www.tcgplayer.com/search/${cat}/product?q=${q(query)}`
  const impact = config.tcgplayer
  // Impact wraps the destination as a `u=` param on the tracking domain.
  return impact ? `${impact}${impact.includes('?') ? '&' : '?'}u=${encodeURIComponent(dest)}` : dest
}

// EPN rover tracking params for a campid (+ optional customid for segmentation).
function ebayParams(campid, customid) {
  const base = `mkcid=1&mkrid=711-53200-19255-0&siteid=0&campid=${encodeURIComponent(campid)}&toolid=10001&mkevt=1`
  return customid ? `${base}&customid=${encodeURIComponent(customid)}` : base
}

// Resolve the configured eBay value to a bare campid. Tolerates a full eBay/EPN
// URL pasted into the setting (extracts the campid) as well as a plain numeric id.
function resolveCampid() {
  const raw = (config.ebay || '').trim()
  if (!raw) return ''
  if (/^\d+$/.test(raw)) return raw
  try { return new URL(raw).searchParams.get('campid') || '' } catch { return raw }
}

export function ebayLink(query, customId) {
  const base = `https://www.ebay.com/sch/i.html?_nkw=${q(query)}`
  const campid = resolveCampid()
  return campid ? `${base}&${ebayParams(campid, customId)}` : base
}

// Append EPN affiliate tracking to an existing eBay URL (e.g. an item page from
// the Browse API). Returns the URL unchanged if no campid is configured.
export function ebayAffiliateUrl(url, customId) {
  const campid = resolveCampid()
  if (!url || !campid) return url
  return `${url}${url.includes('?') ? '&' : '?'}${ebayParams(campid, customId)}`
}

export function amazonLink(query) {
  const tag = config.amazon
  return `https://www.amazon.com/s?k=${q(query)}${tag ? `&tag=${tag}` : ''}`
}
