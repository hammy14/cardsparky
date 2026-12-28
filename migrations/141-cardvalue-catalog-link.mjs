/**
 * Project 141 · #2745 — CardValue ↔ Cards link.
 *
 * Adds (additive, nullable) catalog_card_id → Cards.id and set_id to CardValue,
 * then backfills by matching each owned card's sportscardspro_id/pricecharting_id
 * to the per-sport Cards catalog where it's populated. Cross-DB (CardValue lives
 * in IndCards, Cards in each sport DB), so there's no FK — just indexed ints.
 * Idempotent: only links rows that aren't linked yet; re-run as the catalog grows.
 *
 * Usage: node migrations/141-cardvalue-catalog-link.mjs [--dry]
 */
import mysql from 'mysql2/promise'
import dotenv from 'dotenv'
import { SPORT_MAP } from '../src/config/sports.js'

dotenv.config({ path: '.env' }); dotenv.config({ path: '.env.development' })
const DRY = process.argv.includes('--dry')
const base = { host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, port: process.env.DB_PORT || 3306, connectTimeout: 10000 }

async function colExists(conn, db, table, col) {
  const [r] = await conn.query(`SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=? AND TABLE_NAME=? AND COLUMN_NAME=? LIMIT 1`, [db, table, col])
  return r.length > 0
}
async function tableExists(conn, db, table) {
  const [r] = await conn.query(`SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA=? AND TABLE_NAME=? LIMIT 1`, [db, table])
  return r.length > 0
}

async function run() {
  const ind = await mysql.createConnection({ ...base, database: 'tex7275_IndCards' })

  // 1) Additive columns on CardValue.
  for (const [col, ddl] of [
    ['catalog_card_id', 'ADD COLUMN catalog_card_id BIGINT NULL'],
    ['set_id', 'ADD COLUMN set_id INT NULL'],
  ]) {
    if (await colExists(ind, 'tex7275_IndCards', 'CardValue', col)) { console.log(`• CardValue.${col} already present`); continue }
    if (DRY) { console.log(`[DRY] ALTER CardValue ${ddl}`); continue }
    await ind.query(`ALTER TABLE CardValue ${ddl}`)
    console.log(`✅ CardValue +${col}`)
  }
  if (!DRY) {
    try { await ind.query('ALTER TABLE CardValue ADD INDEX idx_catalog_card (catalog_card_id)') } catch { /* exists */ }
    try { await ind.query('ALTER TABLE CardValue ADD INDEX idx_set (set_id)') } catch { /* exists */ }
  }

  // 2) Backfill via a single cross-schema UPDATE JOIN per sport (all DBs are on
  // the same server, so we can JOIN CardValue to that sport's Cards in one
  // statement — far faster than per-row updates). Match on a non-empty
  // sportscardspro_id or pricecharting_id; only fill rows not linked yet.
  let totalLinked = 0
  for (const sport of SPORT_MAP) {
    try {
      if (!(await tableExists(ind, sport.db, 'Cards'))) continue
      const [[cnt]] = await ind.query(`SELECT COUNT(*) c FROM \`${sport.db}\`.Cards WHERE (sportscardspro_id IS NOT NULL AND sportscardspro_id<>'') OR (pricecharting_id IS NOT NULL AND pricecharting_id<>'')`)
      if (!cnt.c) continue
      if (DRY) { console.log(`[DRY] ${sport.label}: catalog has ${cnt.c} priced cards → would backfill via UPDATE JOIN`); continue }
      const [r] = await ind.query(
        `UPDATE CardValue cv
           JOIN \`${sport.db}\`.Cards c
             ON ((c.sportscardspro_id IS NOT NULL AND c.sportscardspro_id<>'' AND cv.sportscardspro_id = c.sportscardspro_id)
              OR (c.pricecharting_id IS NOT NULL AND c.pricecharting_id<>'' AND cv.pricecharting_id = c.pricecharting_id))
          SET cv.catalog_card_id = c.id, cv.set_id = c.set_id
          WHERE LOWER(cv.Sport) = LOWER(?) AND cv.catalog_card_id IS NULL`,
        [sport.label]
      )
      if (r.affectedRows) console.log(`${sport.label}: linked ${r.affectedRows} owned CardValue rows (catalog ${cnt.c} priced cards)`)
      totalLinked += r.affectedRows || 0
    } catch (e) {
      console.warn(`${sport.label}: ${e.message}`)
    }
  }
  await ind.end()
  console.log(`\nDone. Linked ${totalLinked} owned cards to the catalog${DRY ? ' (dry run)' : ''}.`)
}
run().catch(e => { console.error('migration failed:', e.message); process.exit(1) })
