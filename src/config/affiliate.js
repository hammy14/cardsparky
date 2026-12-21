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

export function ebayLink(query) {
  const base = `https://www.ebay.com/sch/i.html?_nkw=${q(query)}`
  const campid = config.ebay
  return campid ? `${base}&mkcid=1&mkrid=711-53200-19255-0&campid=${campid}&toolid=10001&mkevt=1` : base
}

export function amazonLink(query) {
  const tag = config.amazon
  return `https://www.amazon.com/s?k=${q(query)}${tag ? `&tag=${tag}` : ''}`
}
