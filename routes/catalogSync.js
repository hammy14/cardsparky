/**
 * Set Catalog Sync (Project 141 · #2739) — Admin › Research.
 *
 * Keeps the master set list current by reconciling the per-sport <Sport>Sets
 * tables against the set universe discovered from SportsCardsPro / PriceCharting
 * `console-name` values (the #2737 spike showed Beckett/TCDB are Cloudflare-
 * gated and not scrapable, and that SCP/PC search is capped at 100/no-paging —
 * so we harvest console-names, not full checklists). Beckett/TCDB remain manual
 * reference links only.
 *
 * Endpoints (all admin-guarded at mount):
 *   GET  /api/catalog-sync/reconcile?sport=<key>&year=<year>
 *        → harvest console-names + diff vs <Sport>Sets/set_source_map.
 *   POST /api/catalog-sync/confirm   { sport, action: 'link'|'add', ... }
 *        → link an existing Sets row to a console, or add a new Sets row.
 */
import express from 'express'
import { SPORT_MAP } from '../src/config/sports.js'

const SPORTS_CARDPRO = ['Baseball', 'Basketball', 'Football', 'Soccer', 'Hockey', 'UFC', 'Wrestling', 'Racing', 'Formula 1', 'Boxing', 'Golf', 'Tennis']

// Brand seeds for the year×brand harvest queries. Sub-brands (Prizm, Optic,
// Chrome, Heritage, …) surface inside the console-names these return, so we
// don't need to enumerate them.
const SCP_BRANDS = ['Topps', 'Bowman', 'Panini', 'Donruss', 'Upper Deck', 'Fleer', 'Leaf', 'Score']
const MAX_QUERIES = 12
const THROTTLE_MS = 150
const HARVEST_CAP = 100 // provider hard cap per query (no pagination)

// Keywords that mark a console-name as belonging to a sport (search is fuzzy
// and returns cross-sport rows we must drop). Defaults to the label token.
const SPORT_KEYWORDS = {
  ufc: ['ufc', 'mma'], formula1: ['formula 1', 'f1', 'formula'], racing: ['racing', 'nascar', 'f1'],
  wrestling: ['wrestling', 'wwe', 'aew'], pokemon: ['pokemon'], magic: ['magic', 'mtg'],
  yugioh: ['yu-gi-oh', 'yugioh'], funko: ['funko'], gaming: ['gaming', 'video game'],
  nonsports: ['non-sport', 'nonsport'], multiSport: ['multi-sport', 'multi sport'], miscSports: [],
}

const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const sleep = ms => new Promise(r => setTimeout(r, ms))

function keywordsFor(sport) {
  return SPORT_KEYWORDS[sport.key] || [sport.label.toLowerCase()]
}
function consoleMatchesSport(consoleName, sport) {
  const kws = keywordsFor(sport)
  if (kws.length === 0) return true // no filter (e.g. misc)
  const cn = String(consoleName || '').toLowerCase()
  return kws.some(k => cn.includes(k))
}
// "Baseball Cards 2019 Topps" → "2019 Topps"; "Pokemon Base Set" → "Base Set".
function stripSportPrefix(consoleName, sport) {
  let s = String(consoleName || '')
  const pats = [new RegExp(`^${sport.label}\\s+cards\\s+`, 'i'), new RegExp(`^${sport.label}\\s+`, 'i')]
  for (const p of pats) if (p.test(s)) { s = s.replace(p, ''); break }
  return s
}

async function fetchProducts(base, q) {
  const url = `${base.url}/api/products?t=${base.key}&q=${encodeURIComponent(q)}`
  try {
    const r = await fetch(url)
    const j = await r.json().catch(() => ({}))
    return Array.isArray(j.products) ? j.products : []
  } catch { return [] }
}

// Harvest distinct console-names for a sport (+optional year), bounded/throttled.
async function harvestConsoles(sport, year) {
  const useScp = SPORTS_CARDPRO.includes(sport.label)
  const base = useScp
    ? { key: process.env.SPORTSCARDSPRO_API_KEY, url: process.env.SPORTSCARDSPRO_API_URL || 'https://www.sportscardspro.com', provider: 'sportscardspro' }
    : { key: process.env.PRICECHARTING_API_KEY, url: process.env.PRICECHARTING_API_URL || 'https://www.pricecharting.com', provider: 'pricecharting' }
  if (!base.key) return { error: `${useScp ? 'SportsCardsPro' : 'PriceCharting'} API key not configured`, provider: base.provider, consoles: [] }

  const seeds = []
  const brands = useScp ? SCP_BRANDS : keywordsFor(sport)
  if (year) {
    for (const b of brands) seeds.push(`${year} ${b}`)
    seeds.push(`${year} ${sport.label}`)
  } else {
    for (const b of brands) seeds.push(b)
    seeds.push(sport.label)
  }
  const queries = [...new Set(seeds)].slice(0, MAX_QUERIES)

  const map = new Map()
  let capped = false
  for (const q of queries) {
    const list = await fetchProducts(base, q)
    if (list.length >= HARVEST_CAP) capped = true
    for (const p of list) {
      const cn = p['console-name']
      if (!cn || !consoleMatchesSport(cn, sport)) continue
      const e = map.get(cn) || { console: cn, count: 0, sampleId: p.id, releaseDate: p['release-date'] || null, genre: p.genre || null }
      e.count++
      map.set(cn, e)
    }
    await sleep(THROTTLE_MS)
  }
  return { provider: base.provider, queries, capped, consoles: [...map.values()].sort((a, b) => a.console.localeCompare(b.console)) }
}

export function createCatalogSyncRouter(pools) {
  const router = express.Router()
  const sportFor = key => SPORT_MAP.find(s => s.key === key || s.label.toLowerCase() === String(key || '').toLowerCase())
  const poolFor = sport => pools[sport.db] || pools[sport.db.replace(/^tex7275_/, '')]

  // Reconcile: harvest + diff against <Sport>Sets and set_source_map.
  router.get('/reconcile', async (req, res) => {
    const sport = sportFor(req.query.sport)
    const year = (req.query.year || '').toString().trim().slice(0, 9) || null
    if (!sport) return res.status(400).json({ error: 'Unknown sport' })
    const pool = poolFor(sport)
    if (!pool) return res.status(400).json({ error: `DB not configured for ${sport.label}` })

    const harvest = await harvestConsoles(sport, year)
    if (harvest.error) return res.status(500).json({ error: harvest.error })

    try {
      // Match against the FULL set list (all years): the fuzzy harvest returns
      // consoles across many years even for a single-year seed, so a year-scoped
      // match index would mislabel existing older sets as "new". `year` only
      // seeds the harvest queries.
      const [setRows] = await pool.query(
        `SELECT id, SetName, Name, Year, catalog_status FROM \`${sport.table}\` ORDER BY id`
      )
      const [mapRows] = await pool.query(
        `SELECT set_id, scp_console, pc_console FROM set_source_map`
      )
      const mappedConsoles = new Set()
      mapRows.forEach(m => { if (m.scp_console) mappedConsoles.add(norm(m.scp_console)); if (m.pc_console) mappedConsoles.add(norm(m.pc_console)) })

      // Index existing sets: exact normalized names + per-year token sets (for
      // near-match detection, since naming drifts e.g. "1985 Leaf" in the
      // pricing source vs "1985 Leaf/Donruss" in the catalog).
      const yearOf = s => (norm(s).match(/\b(19|20)\d{2}\b/) || [])[0] || ''
      const tokunk = s => new Set(norm(s).split(' ').filter(Boolean))
      const byName = new Map()
      const byYear = new Map() // year token -> [{row, tokens}]
      setRows.forEach(r => {
        const names = [r.SetName, `${r.Year || ''} ${r.Name || ''}`, r.Name]
        names.forEach(n => { const k = norm(n); if (k && !byName.has(k)) byName.set(k, r) })
        const y = yearOf(r.SetName) || norm(r.Year)
        const entry = { row: r, tokens: tokunk(r.SetName) }
        if (!byYear.has(y)) byYear.set(y, [])
        byYear.get(y).push(entry)
      })
      const jaccard = (a, b) => { let i = 0; a.forEach(t => { if (b.has(t)) i++ }); return i / (a.size + b.size - i || 1) }

      const newSets = [], matched = [], linked = [], conflicts = []
      for (const c of harvest.consoles) {
        const stripped = stripSportPrefix(c.console, sport)
        const nConsole = norm(c.console)
        const nStripped = norm(stripped)
        if (mappedConsoles.has(nConsole) || mappedConsoles.has(nStripped)) {
          linked.push({ ...c, stripped }); continue
        }
        const hit = byName.get(nStripped) || byName.get(nConsole)
        if (hit) { matched.push({ ...c, stripped, setId: hit.id, setName: hit.SetName, setYear: hit.Year }); continue }
        // Near-match: same year + strong token overlap (subset or Jaccard ≥ .55).
        const y = yearOf(stripped)
        const toks = tokunk(stripped)
        const pool2 = y && byYear.has(y) ? byYear.get(y) : []
        const cands = pool2
          .map(e => {
            const subset = [...toks].every(t => e.tokens.has(t)) || [...e.tokens].every(t => toks.has(t))
            const j = jaccard(toks, e.tokens)
            return { score: subset ? Math.max(j, 0.8) : j, row: e.row }
          })
          .filter(x => x.score >= 0.55)
          .sort((a, b) => b.score - a.score)
          .slice(0, 3)
        if (cands.length) {
          conflicts.push({ ...c, stripped, candidates: cands.map(x => ({ setId: x.row.id, setName: x.row.SetName, setYear: x.row.Year, score: Math.round(x.score * 100) })) })
        } else {
          newSets.push({ ...c, stripped, suggestedYear: y || year || (c.releaseDate ? String(c.releaseDate).slice(0, 4) : '') })
        }
      }

      const [[cov]] = await pool.query(
        `SELECT COUNT(*) AS total, SUM(catalog_status <> 'none') AS withCatalog FROM \`${sport.table}\``
      )
      res.json({
        sport: sport.label, sportKey: sport.key, provider: harvest.provider, year,
        queriesRun: harvest.queries, capped: harvest.capped,
        consolesFound: harvest.consoles.length,
        newSets, matched, linked, conflicts,
        coverage: { totalSets: Number(cov.total || 0), withCatalog: Number(cov.withCatalog || 0) },
      })
    } catch (err) {
      res.status(500).json({ error: err.message })
    }
  })

  // Confirm: link an existing set to a console, or add a new set row.
  router.post('/confirm', async (req, res) => {
    const sport = sportFor(req.body?.sport)
    const { action } = req.body || {}
    if (!sport) return res.status(400).json({ error: 'Unknown sport' })
    const pool = poolFor(sport)
    if (!pool) return res.status(400).json({ error: `DB not configured for ${sport.label}` })
    const provider = SPORTS_CARDPRO.includes(sport.label) ? 'sportscardspro' : 'pricecharting'
    const who = req.auth?.owner || req.auth?.name || 'Set Catalog Sync'

    try {
      if (action === 'link') {
        const setId = parseInt(req.body.setId, 10)
        const consoleName = String(req.body.console || '').slice(0, 255)
        if (!Number.isInteger(setId) || !consoleName) return res.status(400).json({ error: 'setId and console required' })
        const col = provider === 'sportscardspro' ? 'scp_console' : 'pc_console'
        await pool.query(
          `INSERT INTO set_source_map (set_id, source_provider, ${col}, normalized_name, confirmed_by, confirmed_at)
           VALUES (?, ?, ?, ?, ?, NOW())
           ON DUPLICATE KEY UPDATE source_provider=VALUES(source_provider), ${col}=VALUES(${col}),
             normalized_name=VALUES(normalized_name), confirmed_by=VALUES(confirmed_by), confirmed_at=NOW()`,
          [setId, provider, consoleName, norm(stripSportPrefix(consoleName, sport)), who]
        )
        // Mark the set as at least base-catalogued once it's sourced.
        await pool.query(`UPDATE \`${sport.table}\` SET catalog_status = IF(catalog_status='none','base',catalog_status) WHERE id = ?`, [setId])
        return res.json({ ok: true, action: 'link', setId })
      }

      if (action === 'add') {
        const consoleName = String(req.body.console || '').slice(0, 255)
        const setName = String(req.body.setName || stripSportPrefix(consoleName, sport)).slice(0, 255)
        const year = String(req.body.year || '').slice(0, 50)
        if (!setName) return res.status(400).json({ error: 'setName required' })

        // Build a schema-safe INSERT: supply our known values + a type-correct
        // fallback for every other NOT NULL column that has no default.
        const [cols] = await pool.query(
          `SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, COLUMN_DEFAULT, EXTRA
             FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?`,
          [sport.db, sport.table]
        )
        const known = { SetName: setName, Name: setName, Year: year, Brand: String(req.body.brand || '').slice(0, 255) || null, catalog_status: 'base', UpdatedBy: who, PassFail: '' }
        const vals = {}
        for (const c of cols) {
          const name = c.COLUMN_NAME
          if (/auto_increment/i.test(c.EXTRA || '')) continue
          if (name in known && known[name] != null) { vals[name] = known[name]; continue }
          if (c.IS_NULLABLE === 'NO' && c.COLUMN_DEFAULT == null && !/on update|current_timestamp/i.test(c.EXTRA || '')) {
            // Required with no default and not provided → type-safe fallback.
            const numeric = /int|decimal|double|float|bit/i.test(c.DATA_TYPE)
            vals[name] = numeric ? 0 : (/date|time/i.test(c.DATA_TYPE) ? null : '')
          }
        }
        const names = Object.keys(vals)
        const placeholders = names.map(() => '?').join(', ')
        const [ins] = await pool.query(
          `INSERT INTO \`${sport.table}\` (${names.map(n => `\`${n}\``).join(', ')}) VALUES (${placeholders})`,
          names.map(n => vals[n])
        )
        const setId = ins.insertId
        const col = provider === 'sportscardspro' ? 'scp_console' : 'pc_console'
        await pool.query(
          `INSERT INTO set_source_map (set_id, source_provider, ${col}, normalized_name, confirmed_by, confirmed_at)
           VALUES (?, ?, ?, ?, ?, NOW())
           ON DUPLICATE KEY UPDATE ${col}=VALUES(${col}), confirmed_by=VALUES(confirmed_by), confirmed_at=NOW()`,
          [setId, provider, consoleName || null, norm(setName), who]
        )
        return res.json({ ok: true, action: 'add', setId, setName })
      }

      res.status(400).json({ error: 'Unknown action' })
    } catch (err) {
      res.status(500).json({ error: err.message })
    }
  })

  return router
}

export default createCatalogSyncRouter
