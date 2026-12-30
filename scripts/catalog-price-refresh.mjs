#!/usr/bin/env node
/**
 * Catalog-driven price refresh + per-user value cache (Project 141 · #2749).
 *
 * Runs on the host scheduler, same pattern as scheduled-price-refresh.mjs
 * ("point your host's scheduler at this script"). Two phases:
 *
 *  1) PRICES — refresh current SCP/PC prices on the Cards catalog, once per set
 *     (not per owned copy), for every catalogued set (catalog_status<>'none').
 *     One refresh covers every owner of that card. Writes catalog_price_history.
 *
 *  2) VALUE CACHE — recompute each owner's total collection value from the
 *     catalog where a card is linked (the price tier matching its grade) and
 *     from the stored UngradedPrice where it isn't, into portfolio_value_cache
 *     for fast portfolio/dashboard reads.
 *
 * Price history is written change-only (a point only when a card's loose price
 * actually moved) and pruned to ~2 years, so the time-series stays small even
 * at millions of cards. Runs WEEKLY (prices don't swing day-to-day, and it's
 * ~7x less API + storage than nightly; the on-demand per-card check covers
 * anything you want live).
 *
 * Flags: --skip-prices (cache only), --skip-cache (prices only).
 * Cron example (weekly, Sunday 3am):
 *   0 3 * * 0  cd /home/USER/cardsparky-app && node scripts/catalog-price-refresh.mjs >> logs/catalog-refresh.log 2>&1
 */
const HISTORY_RETENTION_DAYS = 730 // ~2 years
import mysql from 'mysql2/promise'
import dotenv from 'dotenv'
import { SPORT_MAP } from '../src/config/sports.js'
import { refreshSetPrices } from '../routes/catalogImport.js'

dotenv.config({ path: process.env.ENV_PATH || '.env' })
dotenv.config({ path: '.env.development' })
const base = { host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, port: process.env.DB_PORT || 3306, connectTimeout: 15000 }
const SKIP_PRICES = process.argv.includes('--skip-prices')
const SKIP_CACHE = process.argv.includes('--skip-cache')
const log = (...a) => console.log(new Date().toISOString(), ...a)

// Grade→catalog-tier SQL, matching catalogValueForGrade() in server.js.
const TIER_SQL = (cc, cv) => `CASE
  WHEN ${cv}.Grade IS NULL OR ${cv}.Grade = '' THEN ${cc}.loose_price
  WHEN CAST(${cv}.Grade AS DECIMAL(4,1)) >= 10 THEN CASE
    WHEN UPPER(${cv}.GradingCompany) LIKE '%BGS%' THEN ${cc}.bgs10_price
    WHEN UPPER(${cv}.GradingCompany) LIKE '%CGC%' THEN ${cc}.cgc10_price
    WHEN UPPER(${cv}.GradingCompany) LIKE '%SGC%' THEN ${cc}.sgc10_price
    ELSE ${cc}.psa10_price END
  WHEN CAST(${cv}.Grade AS DECIMAL(4,1)) >= 9.5 THEN ${cc}.grade95_price
  WHEN CAST(${cv}.Grade AS DECIMAL(4,1)) >= 9 THEN ${cc}.grade9_price
  WHEN CAST(${cv}.Grade AS DECIMAL(4,1)) >= 8 THEN ${cc}.grade8_price
  WHEN CAST(${cv}.Grade AS DECIMAL(4,1)) >= 7 THEN ${cc}.grade7_price
  ELSE ${cc}.loose_price END`

async function refreshPrices(ind) {
  for (const sp of SPORT_MAP) {
    const pool = await mysql.createConnection({ ...base, database: sp.db }).catch(() => null)
    if (!pool) continue
    try {
      const [[has]] = await pool.query(`SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA=? AND TABLE_NAME='Cards' LIMIT 1`, [sp.db])
      if (!has) { await pool.end(); continue }
      const [sets] = await pool.query(
        `SELECT DISTINCT c.set_id FROM Cards c JOIN \`${sp.table}\` s ON s.id=c.set_id WHERE s.catalog_status <> 'none' AND c.set_id IS NOT NULL`
      )
      let totHist = 0
      for (const { set_id } of sets) {
        const r = await refreshSetPrices(pool, sp, set_id, { throttleMs: 120 })
        totHist += r.historyWritten || 0
        log(`prices ${sp.label} set ${set_id}: updated ${r.updated}/${r.total}, history +${r.historyWritten || 0}`)
      }
      // Retention: drop history points older than the cap so the series stays bounded.
      if (sets.length) {
        const [del] = await pool.query(
          `DELETE FROM catalog_price_history WHERE recorded_at < (NOW() - INTERVAL ? DAY)`, [HISTORY_RETENTION_DAYS]
        ).catch(() => [{ affectedRows: 0 }])
        if (del.affectedRows) log(`prices ${sp.label}: pruned ${del.affectedRows} history points older than ${HISTORY_RETENTION_DAYS}d`)
      }
      if (totHist) log(`prices ${sp.label}: ${totHist} changed-price points written`)
    } catch (e) { log(`prices ${sp.label}: ${e.message}`) } finally { await pool.end() }
  }
}

async function rebuildCache(ind) {
  await ind.query(`CREATE TABLE IF NOT EXISTS portfolio_value_cache (
    owner VARCHAR(191) NOT NULL, total_value DECIMAL(16,2) DEFAULT 0, total_cost DECIMAL(16,2) DEFAULT 0,
    card_count INT DEFAULT 0, computed_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (owner)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`)
  const totals = {} // owner -> { v, c, n }
  const add = (o, v, c, n) => { const k = o || ''; totals[k] ||= { v: 0, c: 0, n: 0 }; totals[k].v += Number(v || 0); totals[k].c += Number(c || 0); totals[k].n += Number(n || 0) }

  // Unlinked: use stored UngradedPrice (local mode).
  const [un] = await ind.query(`SELECT Owner, SUM(COALESCE(UngradedPrice,0)) v, SUM(COALESCE(Cost,0)) c, COUNT(*) n FROM CardValue WHERE catalog_card_id IS NULL GROUP BY Owner`)
  un.forEach(r => add(r.Owner, r.v, r.c, r.n))

  // Linked: resolve value from the catalog tier (per sport, cross-schema join).
  for (const sp of SPORT_MAP) {
    try {
      const [[has]] = await ind.query(`SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA=? AND TABLE_NAME='Cards' LIMIT 1`, [sp.db])
      if (!has) continue
      const [rows] = await ind.query(
        `SELECT cv.Owner,
                SUM(COALESCE(${TIER_SQL('cc', 'cv')}, cc.loose_price, cv.UngradedPrice, 0)) v,
                SUM(COALESCE(cv.Cost,0)) c, COUNT(*) n
           FROM CardValue cv JOIN \`${sp.db}\`.Cards cc ON cc.id = cv.catalog_card_id
          WHERE cv.catalog_card_id IS NOT NULL AND LOWER(cv.Sport)=LOWER(?)
          GROUP BY cv.Owner`, [sp.label]
      )
      rows.forEach(r => add(r.Owner, r.v, r.c, r.n))
    } catch (e) { log(`cache ${sp.label}: ${e.message}`) }
  }

  let n = 0
  for (const [owner, t] of Object.entries(totals)) {
    if (!owner) continue
    await ind.query(
      `INSERT INTO portfolio_value_cache (owner, total_value, total_cost, card_count) VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE total_value=VALUES(total_value), total_cost=VALUES(total_cost), card_count=VALUES(card_count)`,
      [owner, t.v.toFixed(2), t.c.toFixed(2), t.n]
    )
    n++
  }
  log(`value cache rebuilt for ${n} owners`)
}

async function main() {
  const ind = await mysql.createConnection({ ...base, database: 'tex7275_IndCards' })
  try {
    if (!SKIP_PRICES) { log('phase 1: catalog price refresh'); await refreshPrices(ind) }
    if (!SKIP_CACHE) { log('phase 2: value cache'); await rebuildCache(ind) }
    log('done')
  } finally { await ind.end() }
}
main().catch(e => { log('failed:', e.message); process.exit(1) })
