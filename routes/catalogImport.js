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
    Manufacturer VARCHAR(64) DEFAULT '',
    Brand VARCHAR(64) DEFAULT '',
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
  // Older Baseball Cards table pre-dates uq_setnumvar; add it if missing so the
  // commit upsert key works everywhere. Ignore if it already exists.
  try { await conn.query('ALTER TABLE Cards ADD UNIQUE KEY uq_setnumvar (set_id, Number, Variation)') } catch { /* exists */ }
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

export function createCatalogImportRouter(pools) {
  const router = express.Router()
  const sportFor = k => SPORT_MAP.find(s => s.key === k || s.label.toLowerCase() === String(k || '').toLowerCase())
  const poolFor = sport => pools[sport.db]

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
      res.json({ ok: true, committed, catalogStatus: status })
    } catch (err) {
      res.status(500).json({ error: err.message })
    } finally {
      conn.release()
    }
  })

  return router
}

export default createCatalogImportRouter
