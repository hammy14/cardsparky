/**
 * Set-card Importer (Project 141 · #2740 staging model, #2741 pull, #2742
 * review + commit). Admin › Research.
 *
 * Flow: pick a set → pull its checklist from SportsCardsPro/PriceCharting (the
 * #2737 spike's reality: one /api/products console query, ≤100, no paging) into
 * a per-sport `card_import_staging` holding table under an import batch → an
 * admin reviews/edits/includes rows in a grid (and can add ones the source
 * missed) → commit upserts only approved rows into the per-sport `Cards`
 * catalog and flips the set's catalog_status. Nothing reaches `Cards` until
 * approved.
 *
 * Tables are created on demand per sport DB (cloned from Baseball's canonical
 * schema) so we don't pre-create 22 empty tables — population is demand-driven.
 */
import express from 'express'
import { SPORT_MAP } from '../src/config/sports.js'

const SPORTS_CARDPRO = ['Baseball', 'Basketball', 'Football', 'Soccer', 'Hockey', 'UFC', 'Wrestling', 'Racing', 'Formula 1', 'Boxing', 'Golf', 'Tennis']
const HARVEST_CAP = 100
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

// ── Canonical DDLs (created on demand per sport DB) ─────────────────────────
// Cards: cloned from Baseball's schema, minus the sport-specific FK (set_id is
// just an indexed int here, so we skip the cross-table constraint for safety).
function cardsDdl() {
  return `CREATE TABLE IF NOT EXISTS Cards (
    id BIGINT NOT NULL AUTO_INCREMENT,
    set_id INT UNSIGNED DEFAULT NULL,
    SetName VARCHAR(255) DEFAULT '',
    Year VARCHAR(16) DEFAULT '',
    Number VARCHAR(32) DEFAULT '',
    Name VARCHAR(191) DEFAULT '',
    Team VARCHAR(191) DEFAULT '',
    CardType VARCHAR(16) DEFAULT 'Base',
    Variation VARCHAR(191) DEFAULT '',
    InsertName VARCHAR(191) DEFAULT '',
    RookieCard TINYINT(1) DEFAULT 0,
    SerialTo INT DEFAULT NULL,
    release_date DATE DEFAULT NULL,
    pricecharting_id VARCHAR(32) DEFAULT NULL,
    sportscardspro_id VARCHAR(32) DEFAULT NULL,
    epid VARCHAR(32) DEFAULT '',
    upc VARCHAR(32) DEFAULT '',
    loose_price DECIMAL(12,2) DEFAULT NULL,
    grade7_price DECIMAL(12,2) DEFAULT NULL,
    grade8_price DECIMAL(12,2) DEFAULT NULL,
    grade9_price DECIMAL(12,2) DEFAULT NULL,
    grade95_price DECIMAL(12,2) DEFAULT NULL,
    psa10_price DECIMAL(12,2) DEFAULT NULL,
    bgs10_price DECIMAL(12,2) DEFAULT NULL,
    cgc10_price DECIMAL(12,2) DEFAULT NULL,
    sgc10_price DECIMAL(12,2) DEFAULT NULL,
    retail_loose_buy DECIMAL(12,2) DEFAULT NULL,
    retail_cib_buy DECIMAL(12,2) DEFAULT NULL,
    retail_new_buy DECIMAL(12,2) DEFAULT NULL,
    retail_loose_sell DECIMAL(12,2) DEFAULT NULL,
    retail_cib_sell DECIMAL(12,2) DEFAULT NULL,
    retail_new_sell DECIMAL(12,2) DEFAULT NULL,
    sales_volume INT DEFAULT NULL,
    ebay_avg_price DECIMAL(12,2) DEFAULT NULL,
    ebay_median_price DECIMAL(12,2) DEFAULT NULL,
    ebay_active_count INT DEFAULT NULL,
    ebay_checked_at TIMESTAMP NULL DEFAULT NULL,
    price_updated_at TIMESTAMP NULL DEFAULT NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_pc (pricecharting_id),
    UNIQUE KEY uq_scp (sportscardspro_id),
    KEY idx_set (set_id), KEY idx_name (Name), KEY idx_num (Number), KEY idx_year (Year),
    UNIQUE KEY uq_setnumvar (set_id, Number, Variation)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci`
}
function stagingDdl() {
  return `CREATE TABLE IF NOT EXISTS card_import_staging (
    id BIGINT NOT NULL AUTO_INCREMENT,
    import_batch_id VARCHAR(64) NOT NULL,
    set_id INT UNSIGNED DEFAULT NULL,
    source_provider VARCHAR(16) DEFAULT NULL,
    source_product_id VARCHAR(32) DEFAULT NULL,
    console_name VARCHAR(255) DEFAULT NULL,
    SetName VARCHAR(255) DEFAULT '',
    Year VARCHAR(16) DEFAULT '',
    Number VARCHAR(32) DEFAULT '',
    Name VARCHAR(191) DEFAULT '',
    Team VARCHAR(191) DEFAULT '',
    CardType VARCHAR(16) DEFAULT 'Base',
    Variation VARCHAR(191) DEFAULT '',
    loose_price DECIMAL(12,2) DEFAULT NULL,
    grade9_price DECIMAL(12,2) DEFAULT NULL,
    psa10_price DECIMAL(12,2) DEFAULT NULL,
    sales_volume INT DEFAULT NULL,
    epid VARCHAR(32) DEFAULT '',
    in_scp TINYINT(1) DEFAULT 0,
    in_pc TINYINT(1) DEFAULT 0,
    in_tcdb TINYINT(1) DEFAULT NULL,
    recon_flag VARCHAR(32) DEFAULT NULL,
    recon_note VARCHAR(255) DEFAULT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'included',
    is_manual TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_batch (import_batch_id),
    KEY idx_set (set_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci`
}
function batchesDdl() {
  return `CREATE TABLE IF NOT EXISTS card_import_batches (
    import_batch_id VARCHAR(64) NOT NULL,
    set_id INT UNSIGNED DEFAULT NULL,
    set_name VARCHAR(255) DEFAULT '',
    provider VARCHAR(16) DEFAULT NULL,
    console_name VARCHAR(255) DEFAULT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'open',
    pulled INT DEFAULT 0,
    committed INT DEFAULT 0,
    capped TINYINT(1) DEFAULT 0,
    created_by VARCHAR(191) DEFAULT NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    committed_at TIMESTAMP NULL DEFAULT NULL,
    PRIMARY KEY (import_batch_id),
    KEY idx_set (set_id), KEY idx_status (status)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci`
}

async function ensureImportTables(conn) {
  await conn.query(stagingDdl())
  await conn.query(batchesDdl())
}
async function ensureCardsTable(conn) {
  await conn.query(cardsDdl())
  // Older Baseball Cards table pre-dates uq_setnumvar + the eBay columns; add
  // them if missing so the commit upsert key and #2744 pricing work everywhere.
  try { await conn.query('ALTER TABLE Cards ADD UNIQUE KEY uq_setnumvar (set_id, Number, Variation)') } catch { /* exists */ }
  for (const c of [
    'ADD COLUMN IF NOT EXISTS ebay_avg_price DECIMAL(12,2) DEFAULT NULL',
    'ADD COLUMN IF NOT EXISTS ebay_median_price DECIMAL(12,2) DEFAULT NULL',
    'ADD COLUMN IF NOT EXISTS ebay_active_count INT DEFAULT NULL',
    'ADD COLUMN IF NOT EXISTS ebay_checked_at TIMESTAMP NULL DEFAULT NULL',
    // Manufacturer/Brand were never read or written by any catalog path — Brand
    // lives on the Set. Drop them from older tables (no-op if already gone).
    'DROP COLUMN IF EXISTS Manufacturer',
    'DROP COLUMN IF EXISTS Brand',
  ]) { try { await conn.query(`ALTER TABLE Cards ${c}`) } catch { /* exists */ } }
}

// Catalog price-history: one point per card per refresh (per-sport DB), so the
// catalog has its own series independent of any owner (#2744/#2749).
function catalogPriceHistoryDdl() {
  return `CREATE TABLE IF NOT EXISTS catalog_price_history (
    id BIGINT NOT NULL AUTO_INCREMENT,
    catalog_card_id BIGINT NOT NULL,
    set_id INT UNSIGNED DEFAULT NULL,
    loose_price DECIMAL(12,2) DEFAULT NULL,
    recorded_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_card (catalog_card_id),
    KEY idx_recorded (recorded_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
}

// Map a SCP/PC /api/product response (cents) to Cards price columns (dollars).
function productToPrices(d) {
  const c = v => (v == null || v === '' || isNaN(Number(v))) ? null : Number(v) / 100
  return {
    loose_price: c(d['loose-price']), grade7_price: c(d['cib-price']), grade8_price: c(d['new-price']),
    grade9_price: c(d['graded-price']), grade95_price: c(d['box-only-price']), psa10_price: c(d['manual-only-price']),
    bgs10_price: c(d['bgs-10-price']), cgc10_price: c(d['condition-17-price']), sgc10_price: c(d['condition-18-price']),
    retail_loose_buy: c(d['retail-loose-buy']), retail_loose_sell: c(d['retail-loose-sell']),
    retail_cib_buy: c(d['retail-cib-buy']), retail_cib_sell: c(d['retail-cib-sell']),
    retail_new_buy: c(d['retail-new-buy']), retail_new_sell: c(d['retail-new-sell']),
    sales_volume: d['sales-volume'] ?? null,
  }
}

async function fetchProduct(base, id) {
  try {
    const r = await fetch(`${base.url}/api/product?t=${base.key}&id=${encodeURIComponent(id)}`)
    const j = await r.json().catch(() => ({}))
    if (!r.ok || j.status === 'error') return null
    return j
  } catch { return null }
}

// Refresh current SCP/PC prices for every priced card in a set, update Cards,
// and write a catalog_price_history point. Reused by the per-set endpoint
// (#2744) and the bulk/nightly refresh (#2749). Throttled to respect quota.
export async function refreshSetPrices(conn, sport, setId, { throttleMs = 120 } = {}) {
  const useScp = SPORTS_CARDPRO.includes(sport.label)
  const base = useScp
    ? { key: process.env.SPORTSCARDSPRO_API_KEY, url: process.env.SPORTSCARDSPRO_API_URL || 'https://www.sportscardspro.com' }
    : { key: process.env.PRICECHARTING_API_KEY, url: process.env.PRICECHARTING_API_URL || 'https://www.pricecharting.com' }
  if (!base.key) return { error: 'price API key not configured', updated: 0 }
  await conn.query(catalogPriceHistoryDdl())
  const idCol = useScp ? 'sportscardspro_id' : 'pricecharting_id'
  const [cards] = await conn.query(
    `SELECT id, ${idCol} AS pid, loose_price AS oldLoose FROM Cards WHERE set_id = ? AND ${idCol} IS NOT NULL AND ${idCol} <> ''`, [setId]
  )
  let updated = 0, historyWritten = 0
  for (const card of cards) {
    const d = await fetchProduct(base, card.pid)
    if (d) {
      const p = productToPrices(d)
      await conn.query(
        `UPDATE Cards SET loose_price=?, grade7_price=?, grade8_price=?, grade9_price=?, grade95_price=?,
           psa10_price=?, bgs10_price=?, cgc10_price=?, sgc10_price=?,
           retail_loose_buy=?, retail_loose_sell=?, retail_cib_buy=?, retail_cib_sell=?, retail_new_buy=?, retail_new_sell=?,
           sales_volume=?, price_updated_at=NOW() WHERE id=?`,
        [p.loose_price, p.grade7_price, p.grade8_price, p.grade9_price, p.grade95_price, p.psa10_price,
         p.bgs10_price, p.cgc10_price, p.sgc10_price, p.retail_loose_buy, p.retail_loose_sell,
         p.retail_cib_buy, p.retail_cib_sell, p.retail_new_buy, p.retail_new_sell, p.sales_volume, card.id]
      )
      // Change-only history: only record a point when the loose price actually
      // moved since last refresh. Most cards don't change week to week, so this
      // keeps catalog_price_history tiny regardless of catalog size.
      const oldN = card.oldLoose == null ? null : Number(card.oldLoose)
      const newN = p.loose_price == null ? null : Number(p.loose_price)
      if (newN != null && newN !== oldN) {
        await conn.query(`INSERT INTO catalog_price_history (catalog_card_id, set_id, loose_price) VALUES (?, ?, ?)`, [card.id, setId, p.loose_price])
        historyWritten++
      }
      updated++
    }
    if (throttleMs) await new Promise(r => setTimeout(r, throttleMs))
  }
  return { updated, total: cards.length, historyWritten }
}

// Refresh one catalog card's prices from SCP/PriceCharting (whichever serves the
// sport) and return the refreshed price columns so the caller can update the row
// in place. Mirrors refreshSetPrices' change-only history behaviour.
export async function refreshCatalogCard(conn, sport, cardId) {
  const useScp = SPORTS_CARDPRO.includes(sport.label)
  const base = useScp
    ? { key: process.env.SPORTSCARDSPRO_API_KEY, url: process.env.SPORTSCARDSPRO_API_URL || 'https://www.sportscardspro.com' }
    : { key: process.env.PRICECHARTING_API_KEY, url: process.env.PRICECHARTING_API_URL || 'https://www.pricecharting.com' }
  if (!base.key) return { error: 'Price API key not configured' }
  const idCol = useScp ? 'sportscardspro_id' : 'pricecharting_id'
  const [[card]] = await conn.query(
    `SELECT id, set_id, ${idCol} AS pid, loose_price AS oldLoose FROM Cards WHERE id = ?`, [cardId])
  if (!card) return { error: 'Card not found' }
  if (!card.pid) return { error: `This card has no ${idCol} to look up` }
  const d = await fetchProduct(base, card.pid)
  if (!d) return { error: 'No price data returned for this product id' }
  const p = productToPrices(d)
  await conn.query(
    `UPDATE Cards SET loose_price=?, grade7_price=?, grade8_price=?, grade9_price=?, grade95_price=?,
       psa10_price=?, bgs10_price=?, cgc10_price=?, sgc10_price=?,
       retail_loose_buy=?, retail_loose_sell=?, retail_cib_buy=?, retail_cib_sell=?, retail_new_buy=?, retail_new_sell=?,
       sales_volume=?, price_updated_at=NOW() WHERE id=?`,
    [p.loose_price, p.grade7_price, p.grade8_price, p.grade9_price, p.grade95_price, p.psa10_price,
     p.bgs10_price, p.cgc10_price, p.sgc10_price, p.retail_loose_buy, p.retail_loose_sell,
     p.retail_cib_buy, p.retail_cib_sell, p.retail_new_buy, p.retail_new_sell, p.sales_volume, card.id])
  const oldN = card.oldLoose == null ? null : Number(card.oldLoose)
  const newN = p.loose_price == null ? null : Number(p.loose_price)
  if (newN != null && newN !== oldN) {
    await conn.query(catalogPriceHistoryDdl())
    await conn.query(`INSERT INTO catalog_price_history (catalog_card_id, set_id, loose_price) VALUES (?, ?, ?)`, [card.id, card.set_id, p.loose_price])
  }
  const [[fresh]] = await conn.query(
    `SELECT id, loose_price, grade7_price, grade8_price, grade9_price, psa10_price,
            retail_loose_buy, retail_loose_sell, sales_volume, price_updated_at FROM Cards WHERE id = ?`, [card.id])
  return { ok: true, card: fresh }
}

async function fetchProducts(base, q) {
  try {
    const r = await fetch(`${base.url}/api/products?t=${base.key}&q=${encodeURIComponent(q)}`)
    const j = await r.json().catch(() => ({}))
    return Array.isArray(j.products) ? j.products : []
  } catch { return [] }
}
// product-name like "Mike Trout [Gold] #1" → { name:'Mike Trout', number:'1',
// variation:'Gold' }. The bracketed/parenthesised token is the parallel/variation
// (base cards have none), so (number + variation) distinguishes inline parallels
// that share a card number. Handles either order of #number vs [variation].
function parseProductName(pn) {
  let s = String(pn || '').trim()
  let variation = ''
  const vm = s.match(/[[(]([^\])]+)[\])]/)
  if (vm) { variation = vm[1].trim(); s = (s.slice(0, vm.index) + s.slice(vm.index + vm[0].length)).trim() }
  let number = ''
  const nm = s.match(/#([A-Za-z0-9\-]+)\s*$/)
  if (nm) { number = nm[1].trim(); s = s.slice(0, nm.index).trim() }
  return { name: s.replace(/\s{2,}/g, ' ').trim(), number, variation }
}
const centsToDollars = v => (v == null || v === '' || isNaN(Number(v))) ? null : Number(v) / 100

// Parse a pasted/uploaded checklist (#2789). Tolerates the common shapes you'd
// copy from Beckett / TCDB or a CSV, one card per line:
//   "150 Mike Trout"  ·  "#150 Mike Trout"  ·  "150\tMike Trout\tGold"
//   "150,Mike Trout,Gold"  ·  "150 Mike Trout - Gold"  ·  "150 Mike Trout (Gold)"
// Returns { Number, Name, Variation } rows; junk/header lines fall through to
// the review grid where the admin can exclude them.
function parseChecklistText(text) {
  const rows = []
  for (const raw of String(text || '').split(/\r?\n/)) {
    let line = raw.trim()
    if (!line) continue
    let number = '', name = '', variation = ''
    if (line.includes('\t') || line.includes(',')) {
      const parts = line.split(/\t|,/).map(s => s.trim())
      number = (parts[0] || '').replace(/^#/, ''); name = parts[1] || ''; variation = parts[2] || ''
    } else {
      line = line.replace(/^#/, '')
      const m = line.match(/^(\S+)\s+(.*)$/)
      if (m) { number = m[1]; name = m[2] } else { name = line }
    }
    if (!variation && name) {
      const vb = name.match(/[[(]([^\])]+)[\])]\s*$/)
      const vd = name.match(/\s[-\u2013]\s(.+)$/)
      if (vb) { variation = vb[1].trim(); name = name.slice(0, vb.index).trim() }
      else if (vd) { variation = vd[1].trim(); name = name.slice(0, vd.index).trim() }
    }
    name = name.trim()
    // Skip a line that parsed to nothing usable, or an obvious header row.
    if (!number && !name) continue
    if (/^(card\s*#?|number|no\.?|name|player)\b/i.test(number + ' ' + name) && !/\d/.test(number)) continue
    rows.push({ Number: number, Name: name, Variation: variation })
  }
  return rows
}

// #2743 — demand-driven backfill queue (central, in IndCards): the owned sets
// that aren't catalogued yet, so the importer is pointed at what people actually
// collect (~2,845 across 15 sports) rather than the ~500k set universe.
function queueDdl() {
  return `CREATE TABLE IF NOT EXISTS catalog_import_queue (
    id BIGINT NOT NULL AUTO_INCREMENT,
    sport VARCHAR(32) NOT NULL,
    set_id INT NOT NULL,
    set_name VARCHAR(255) DEFAULT '',
    owned_count INT DEFAULT 0,
    status VARCHAR(16) NOT NULL DEFAULT 'queued',
    source VARCHAR(16) DEFAULT 'backfill',
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_sport_set (sport, set_id),
    KEY idx_status (status)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
}

export function createCatalogImportRouter(pools) {
  const router = express.Router()
  const sportFor = k => SPORT_MAP.find(s => s.key === k || s.label.toLowerCase() === String(k || '').toLowerCase())
  const poolFor = sport => pools[sport.db]
  const ind = () => pools['IndCards']

  // List the backfill queue (highest owned-count first).
  router.get('/queue', async (req, res) => {
    try {
      await ind().query(queueDdl())
      const [rows] = await ind().query(
        `SELECT id, sport, set_id, set_name, owned_count, status, source, updated_at
           FROM catalog_import_queue WHERE status = 'queued' ORDER BY owned_count DESC, sport LIMIT 300`
      )
      const [[agg]] = await ind().query(`SELECT COUNT(*) AS queued, COALESCE(SUM(owned_count),0) AS owned FROM catalog_import_queue WHERE status='queued'`)
      res.json({ queued: Number(agg.queued), ownedCards: Number(agg.owned), rows })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  // Mark a queue entry done/skipped (the importer flips it after a commit, or
  // an admin dismisses it).
  router.post('/queue/:id/status', async (req, res) => {
    const st = ['queued', 'done', 'skipped'].includes(req.body?.status) ? req.body.status : null
    if (!st) return res.status(400).json({ error: 'bad status' })
    try {
      await ind().query(queueDdl())
      await ind().query(`UPDATE catalog_import_queue SET status=? WHERE id=?`, [st, parseInt(req.params.id, 10)])
      res.json({ ok: true })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  // Set picker for the importer UI: search a sport's sets by name.
  router.get('/sets', async (req, res) => {
    const sport = sportFor(req.query.sport)
    if (!sport) return res.status(400).json({ error: 'Unknown sport' })
    const pool = poolFor(sport)
    if (!pool) return res.status(400).json({ error: 'DB not configured' })
    const q = `%${String(req.query.q || '').trim()}%`
    try {
      const [rows] = await pool.query(
        `SELECT id, SetName, Year, catalog_status FROM \`${sport.table}\`
          WHERE SetName LIKE ? ORDER BY (catalog_status<>'none') DESC, Year DESC, SetName LIMIT 40`, [q]
      )
      res.json(rows)
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  // #2741 — pull a set's checklist into staging under a new batch.
  router.post('/pull', async (req, res) => {
    const sport = sportFor(req.body?.sport)
    const setId = parseInt(req.body?.setId, 10)
    if (!sport) return res.status(400).json({ error: 'Unknown sport' })
    if (!Number.isInteger(setId)) return res.status(400).json({ error: 'setId required' })
    const pool = poolFor(sport)
    if (!pool) return res.status(400).json({ error: `DB not configured for ${sport.label}` })
    const useScp = SPORTS_CARDPRO.includes(sport.label)
    const base = useScp
      ? { key: process.env.SPORTSCARDSPRO_API_KEY, url: process.env.SPORTSCARDSPRO_API_URL || 'https://www.sportscardspro.com', provider: 'sportscardspro' }
      : { key: process.env.PRICECHARTING_API_KEY, url: process.env.PRICECHARTING_API_URL || 'https://www.pricecharting.com', provider: 'pricecharting' }
    if (!base.key) return res.status(500).json({ error: `${base.provider} API key not configured` })

    const conn = await pool.getConnection()
    try {
      await ensureImportTables(conn)
      // Resolve the console-name: prefer the confirmed set_source_map, else build
      // it from the set name (SCP consoles look like "<Sport> Cards <SetName>").
      const [[setRow]] = await conn.query(`SELECT id, SetName, Year FROM \`${sport.table}\` WHERE id = ?`, [setId])
      if (!setRow) return res.status(404).json({ error: 'Set not found' })
      let consoleName = null
      try {
        const [[m]] = await conn.query(`SELECT scp_console, pc_console FROM set_source_map WHERE set_id = ?`, [setId])
        consoleName = useScp ? m?.scp_console : m?.pc_console
      } catch { /* map table may not exist yet */ }
      if (!consoleName) consoleName = useScp ? `${sport.label} Cards ${setRow.SetName}` : setRow.SetName
      const nConsole = norm(consoleName)

      // Pull via the console query, keep only exact-console products, dedup by id.
      const products = await fetchProducts(base, consoleName)
      const capped = products.length >= HARVEST_CAP
      const seen = new Set()
      const rows = []
      for (const p of products) {
        if (norm(p['console-name']) !== nConsole) continue
        if (seen.has(p.id)) continue
        seen.add(p.id)
        const { name, number, variation } = parseProductName(p['product-name'])
        rows.push({
          source_product_id: String(p.id), console_name: p['console-name'],
          Name: name, Number: number, Year: setRow.Year || '',
          SetName: setRow.SetName, CardType: variation ? 'Parallel' : 'Base', Variation: variation,
          loose_price: centsToDollars(p['loose-price']), grade9_price: centsToDollars(p['graded-price']),
          psa10_price: centsToDollars(p['manual-only-price']), sales_volume: p['sales-volume'] ?? null,
          epid: p.epid || '', recon_flag: number ? null : 'no_number',
        })
      }

      const batchId = `${sport.key}-${setId}-${Date.now().toString(36)}`
      await conn.query(
        `INSERT INTO card_import_batches (import_batch_id, set_id, set_name, provider, console_name, status, pulled, capped, created_by)
         VALUES (?, ?, ?, ?, ?, 'open', ?, ?, ?)`,
        [batchId, setId, setRow.SetName, base.provider, consoleName, rows.length, capped ? 1 : 0, req.auth?.owner || 'admin']
      )
      for (const r of rows) {
        // Rows with no parseable card number are usually non-cards (boxes, packs,
        // checklists) or parse misses — default them to excluded so they don't
        // collapse on the (set_id, Number, Variation) key or pollute the
        // checklist. The admin can re-include any in the review grid.
        const rowStatus = r.recon_flag === 'no_number' ? 'excluded' : 'included'
        await conn.query(
          `INSERT INTO card_import_staging
             (import_batch_id, set_id, source_provider, source_product_id, console_name, SetName, Year, Number, Name, CardType, Variation, loose_price, grade9_price, psa10_price, sales_volume, epid, ${useScp ? 'in_scp' : 'in_pc'}, recon_flag, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
          [batchId, setId, base.provider, r.source_product_id, r.console_name, r.SetName, r.Year, r.Number, r.Name, r.CardType, r.Variation, r.loose_price, r.grade9_price, r.psa10_price, r.sales_volume, r.epid, r.recon_flag, rowStatus]
        )
      }
      res.json({ batchId, setId, setName: setRow.SetName, provider: base.provider, console: consoleName, pulled: rows.length, capped })
    } catch (err) {
      res.status(500).json({ error: err.message })
    } finally {
      conn.release()
    }
  })

  // #2789 — manual checklist paste/upload. SCP/PC caps at 100 cards/set, so big
  // sets import partial; let the admin paste a full checklist copied from Beckett
  // or TCDB (or a CSV) and merge it into the SAME staging grid, deduped against
  // the SCP/PC pull by (Number, Variation). Creates a batch if none is given.
  router.post('/paste', async (req, res) => {
    const sport = sportFor(req.body?.sport)
    const setId = parseInt(req.body?.setId, 10)
    const text = String(req.body?.text || '')
    if (!sport || !Number.isInteger(setId)) return res.status(400).json({ error: 'sport and setId required' })
    if (!text.trim()) return res.status(400).json({ error: 'Paste a checklist first' })
    const pool = poolFor(sport)
    if (!pool) return res.status(400).json({ error: 'DB not configured' })
    const conn = await pool.getConnection()
    try {
      await ensureImportTables(conn)
      const [[setRow]] = await conn.query(`SELECT id, SetName, Year FROM \`${sport.table}\` WHERE id = ?`, [setId])
      if (!setRow) return res.status(404).json({ error: 'Set not found' })

      let batchId = req.body?.batchId
      if (batchId) {
        const [[b]] = await conn.query(`SELECT import_batch_id FROM card_import_batches WHERE import_batch_id=? AND set_id=?`, [batchId, setId])
        if (!b) batchId = null
      }
      if (!batchId) {
        batchId = `${sport.key}-${setId}-${Date.now().toString(36)}`
        await conn.query(
          `INSERT INTO card_import_batches (import_batch_id, set_id, set_name, provider, console_name, status, pulled, capped, created_by)
           VALUES (?, ?, ?, 'manual', NULL, 'open', 0, 0, ?)`,
          [batchId, setId, setRow.SetName, req.auth?.owner || 'admin']
        )
      }

      // Dedupe against what's already staged for this batch.
      const [existing] = await conn.query(`SELECT Number, Variation FROM card_import_staging WHERE import_batch_id=?`, [batchId])
      const seen = new Set(existing.map(r => `${norm(r.Number)}|${norm(r.Variation)}`))

      const parsed = parseChecklistText(text)
      let added = 0, skipped = 0
      for (const r of parsed) {
        const key = `${norm(r.Number)}|${norm(r.Variation)}`
        if (seen.has(key)) { skipped++; continue }
        seen.add(key)
        await conn.query(
          `INSERT INTO card_import_staging (import_batch_id, set_id, SetName, Year, Number, Name, CardType, Variation, in_tcdb, recon_flag, status, is_manual)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 'included', 1)`,
          [batchId, setId, setRow.SetName, setRow.Year || '', r.Number, r.Name, r.Variation ? 'Parallel' : 'Base', r.Variation, r.Number ? null : 'no_number']
        )
        added++
      }
      await conn.query(`UPDATE card_import_batches SET pulled = pulled + ? WHERE import_batch_id=?`, [added, batchId])
      res.json({ batchId, setName: setRow.SetName, parsed: parsed.length, added, skipped })
    } catch (err) {
      res.status(500).json({ error: err.message })
    } finally { conn.release() }
  })

  // #2742 — review: list a batch's staging rows.
  router.get('/batch/:batchId', async (req, res) => {
    const sport = sportFor(req.query.sport)
    if (!sport) return res.status(400).json({ error: 'Unknown sport' })
    const pool = poolFor(sport)
    if (!pool) return res.status(400).json({ error: 'DB not configured' })
    try {
      await ensureImportTables(pool)
      const [[batch]] = await pool.query(`SELECT * FROM card_import_batches WHERE import_batch_id = ?`, [req.params.batchId])
      if (!batch) return res.status(404).json({ error: 'Batch not found' })
      const [rows] = await pool.query(
        `SELECT id, source_product_id, Number, Name, Team, CardType, Variation, loose_price, grade9_price, psa10_price, sales_volume, in_scp, in_pc, in_tcdb, recon_flag, status, is_manual
           FROM card_import_staging WHERE import_batch_id = ? ORDER BY CAST(Number AS SIGNED), Number, Name`,
        [req.params.batchId]
      )
      res.json({ batch, rows })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  // #2742 — edit a staging row (any field) / include-exclude.
  router.put('/staging/:id', async (req, res) => {
    const sport = sportFor(req.body?.sport)
    if (!sport) return res.status(400).json({ error: 'Unknown sport' })
    const pool = poolFor(sport)
    if (!pool) return res.status(400).json({ error: 'DB not configured' })
    const allowed = ['Number', 'Name', 'Team', 'CardType', 'Variation', 'loose_price', 'status']
    const sets = [], vals = []
    for (const k of allowed) if (k in (req.body || {})) { sets.push(`\`${k}\` = ?`); vals.push(req.body[k]) }
    if (!sets.length) return res.status(400).json({ error: 'No editable fields' })
    vals.push(parseInt(req.params.id, 10))
    try {
      await pool.query(`UPDATE card_import_staging SET ${sets.join(', ')} WHERE id = ?`, vals)
      res.json({ ok: true })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  // #2742 — add a card the source missed (manual staging row).
  router.post('/staging', async (req, res) => {
    const sport = sportFor(req.body?.sport)
    if (!sport) return res.status(400).json({ error: 'Unknown sport' })
    const pool = poolFor(sport)
    const { batchId, setId } = req.body || {}
    if (!batchId || !setId) return res.status(400).json({ error: 'batchId and setId required' })
    try {
      await ensureImportTables(pool)
      await pool.query(
        `INSERT INTO card_import_staging (import_batch_id, set_id, Number, Name, Team, CardType, Variation, loose_price, is_manual, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 'included')`,
        [batchId, setId, req.body.Number || '', req.body.Name || '', req.body.Team || '', req.body.CardType || 'Base', req.body.Variation || '', req.body.loose_price ?? null]
      )
      res.json({ ok: true })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  // #2744 — refresh a set's catalog prices once (not per owned copy).
  router.post('/refresh', async (req, res) => {
    const sport = sportFor(req.body?.sport)
    const setId = parseInt(req.body?.setId, 10)
    if (!sport || !Number.isInteger(setId)) return res.status(400).json({ error: 'sport and setId required' })
    const pool = poolFor(sport)
    if (!pool) return res.status(400).json({ error: 'DB not configured' })
    const conn = await pool.getConnection()
    try {
      await ensureCardsTable(conn)
      const r = await refreshSetPrices(conn, sport, setId)
      if (r.error) return res.status(500).json(r)
      res.json({ ok: true, ...r })
    } catch (err) {
      res.status(500).json({ error: err.message })
    } finally { conn.release() }
  })

  // #2742 — commit: upsert included rows into Cards, flip the set's status.
  router.post('/commit', async (req, res) => {
    const sport = sportFor(req.body?.sport)
    const batchId = req.body?.batchId
    if (!sport || !batchId) return res.status(400).json({ error: 'sport and batchId required' })
    const pool = poolFor(sport)
    if (!pool) return res.status(400).json({ error: 'DB not configured' })
    const conn = await pool.getConnection()
    try {
      await ensureImportTables(conn)
      await ensureCardsTable(conn)
      const [[batch]] = await conn.query(`SELECT * FROM card_import_batches WHERE import_batch_id = ?`, [batchId])
      if (!batch) return res.status(404).json({ error: 'Batch not found' })
      const [rows] = await conn.query(
        `SELECT * FROM card_import_staging WHERE import_batch_id = ? AND status = 'included'`, [batchId]
      )
      let committed = 0
      for (const r of rows) {
        await conn.query(
          `INSERT INTO Cards (set_id, SetName, Year, Number, Name, Team, CardType, Variation, sportscardspro_id, pricecharting_id, epid, loose_price, grade9_price, psa10_price, sales_volume, price_updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
           ON DUPLICATE KEY UPDATE Name=VALUES(Name), Team=VALUES(Team), CardType=VALUES(CardType),
             sportscardspro_id=COALESCE(VALUES(sportscardspro_id), sportscardspro_id),
             pricecharting_id=COALESCE(VALUES(pricecharting_id), pricecharting_id),
             epid=VALUES(epid), loose_price=VALUES(loose_price), grade9_price=VALUES(grade9_price),
             psa10_price=VALUES(psa10_price), sales_volume=VALUES(sales_volume), price_updated_at=NOW()`,
          [r.set_id, r.SetName, r.Year, r.Number, r.Name, r.Team, r.CardType, r.Variation,
           r.source_provider === 'sportscardspro' ? r.source_product_id : null,
           r.source_provider === 'pricecharting' ? r.source_product_id : null,
           r.epid || '', r.loose_price, r.grade9_price, r.psa10_price, r.sales_volume]
        )
        committed++
      }
      // Flip the set's catalog_status: full if we committed a decent checklist
      // and it wasn't capped, else base.
      const status = (!batch.capped && committed >= 10) ? 'full' : 'base'
      await conn.query(`UPDATE \`${sport.table}\` SET catalog_status = ? WHERE id = ?`, [status, batch.set_id])
      await conn.query(`UPDATE card_import_batches SET status='committed', committed=?, committed_at=NOW() WHERE import_batch_id=?`, [committed, batchId])
      // Clear this set from the backfill queue now that it's catalogued (#2743).
      try { await ind().query(queueDdl()); await ind().query(`UPDATE catalog_import_queue SET status='done' WHERE sport=? AND set_id=?`, [sport.key, batch.set_id]) } catch { /* queue optional */ }
      res.json({ ok: true, committed, catalogStatus: status })
    } catch (err) {
      res.status(500).json({ error: err.message })
    } finally {
      conn.release()
    }
  })

  // ── Price-guide import ──────────────────────────────────────────────────────
  // Direct per-sport catalog build from a PriceCharting price-guide export. The
  // browser parses the raw CSV, generates a review XLSX (admin fills in `set_id`
  // per row), then posts the reviewed rows here. We upsert them into that
  // sport's Cards table and mark each touched set done: CardList=1 +
  // catalog_status='full' on the `<Sport>Sets` row.
  const num = v => (v == null || v === '' || isNaN(Number(v))) ? null : Number(v)
  const str = v => (v == null ? '' : String(v)).trim()
  // Accept YYYY-MM-DD, M/D/YY, M/D/YYYY → DATE string, else null.
  function toDate(v) {
    const s = str(v)
    if (!s) return null
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s
    const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/)
    if (m) {
      let [, mo, d, y] = m
      if (y.length === 2) y = (Number(y) >= 70 ? '19' : '20') + y
      return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    }
    const t = Date.parse(s)
    return isNaN(t) ? null : new Date(t).toISOString().slice(0, 10)
  }

  router.post('/price-guide', async (req, res) => {
    const sport = sportFor(req.body?.sport)
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : null
    if (!sport) return res.status(400).json({ error: 'Unknown sport' })
    if (!rows) return res.status(400).json({ error: 'rows[] required' })
    const pool = poolFor(sport)
    if (!pool) return res.status(400).json({ error: 'DB not configured' })
    const conn = await pool.getConnection()
    try {
      await ensureCardsTable(conn)
      // The price-guide `id` is a product id on whichever site serves this sport:
      // SportsCardsPro for the SPORTS_CARDPRO list, PriceCharting for everyone
      // else (Pokemon, Magic, Yu-Gi-Oh, gaming, …). Store it in the column the
      // weekly refresh reads, or it won't auto-update.
      const useScp = SPORTS_CARDPRO.includes(sport.label)
      let committed = 0
      const skipped = { noSetId: 0, noNumber: 0 }
      const setIds = new Set()
      for (const r of rows) {
        const setId = parseInt(r.set_id, 10)
        if (!setId) { skipped.noSetId++; continue }
        const number = str(r.Number)
        if (!number) { skipped.noNumber++; continue }
        const pid = str(r.sportscardspro_id).slice(0, 32) || null
        const scpId = useScp ? pid : null
        const pcId = useScp ? null : pid
        // set-type is a review-only column in the template — not stored on Cards.
        // Each set-type group is expected to map to its own set_id, so (set_id,
        // Number) is the identity and Variation stays at its default.
        await conn.query(
          `INSERT INTO Cards (set_id, Number, Name, sportscardspro_id, pricecharting_id,
                              loose_price, psa10_price, sales_volume,
                              retail_loose_buy, retail_loose_sell, release_date, price_updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
           ON DUPLICATE KEY UPDATE Name=VALUES(Name),
             sportscardspro_id=COALESCE(VALUES(sportscardspro_id), sportscardspro_id),
             pricecharting_id=COALESCE(VALUES(pricecharting_id), pricecharting_id),
             loose_price=VALUES(loose_price), psa10_price=VALUES(psa10_price),
             sales_volume=VALUES(sales_volume), retail_loose_buy=VALUES(retail_loose_buy),
             retail_loose_sell=VALUES(retail_loose_sell), release_date=VALUES(release_date),
             price_updated_at=NOW()`,
          [setId, number.slice(0, 32), str(r.Name).slice(0, 191), scpId, pcId,
           num(r.loose_price), num(r.graded_price), num(r.sales_volume),
           num(r.retail_loose_buy), num(r.retail_loose_sell), toDate(r.release_date)]
        )
        committed++
        setIds.add(setId)
      }
      // Mark every touched set done (user's completion flag + existing indicator).
      if (setIds.size) {
        const ids = [...setIds]
        await conn.query(
          `UPDATE \`${sport.table}\` SET CardList = 1, catalog_status = 'full'
            WHERE id IN (${ids.map(() => '?').join(',')})`, ids)
        // Clear any of these sets from the backfill queue (#2743).
        try {
          await ind().query(queueDdl())
          await ind().query(
            `UPDATE catalog_import_queue SET status='done' WHERE sport=? AND set_id IN (${ids.map(() => '?').join(',')})`,
            [sport.key, ...ids])
        } catch { /* queue optional */ }
      }
      res.json({ ok: true, committed, skipped, setsFlipped: [...setIds] })
    } catch (err) {
      res.status(500).json({ error: err.message })
    } finally {
      conn.release()
    }
  })

  return router
}

export default createCatalogImportRouter
