/**
 * Project 141 · #2743 — build the demand-driven import queue.
 *
 * Populates catalog_import_queue (IndCards) with the sets users actually own
 * that aren't catalogued yet (catalog_status='none'), so the Set-card Importer
 * is pointed at real demand (~2,845 sets) not the ~500k set universe. Owned
 * sets are found by the CardValue→Sets link (cv.set_id) and, for unlinked rows,
 * by matching SetName+Year. All DBs share one server so we use a cross-schema
 * join. Idempotent: upserts owned_count; never clobbers a 'done' entry.
 *
 * Usage: node migrations/141-build-import-queue.mjs
 */
import mysql from 'mysql2/promise'
import dotenv from 'dotenv'
import { SPORT_MAP } from '../src/config/sports.js'

dotenv.config({ path: '.env' }); dotenv.config({ path: '.env.development' })
const base = { host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, port: process.env.DB_PORT || 3306, connectTimeout: 15000 }

async function run() {
  const ind = await mysql.createConnection({ ...base, database: 'tex7275_IndCards' })
  await ind.query(`CREATE TABLE IF NOT EXISTS catalog_import_queue (
    id BIGINT NOT NULL AUTO_INCREMENT, sport VARCHAR(32) NOT NULL, set_id INT NOT NULL,
    set_name VARCHAR(255) DEFAULT '', owned_count INT DEFAULT 0, status VARCHAR(16) NOT NULL DEFAULT 'queued',
    source VARCHAR(16) DEFAULT 'backfill', created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id), UNIQUE KEY uq_sport_set (sport, set_id), KEY idx_status (status)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`)

  let grand = 0
  for (const sp of SPORT_MAP) {
    const t0 = Date.now()
    try {
      // Does this sport have any owned cards? (skip empty sports fast)
      const [[own]] = await ind.query(`SELECT COUNT(*) c FROM CardValue WHERE LOWER(Sport)=LOWER(?)`, [sp.label])
      if (!own.c) continue
      const up = `ON DUPLICATE KEY UPDATE owned_count = VALUES(owned_count), set_name = VALUES(set_name), status = IF(status = 'done', 'done', 'queued')`
      // (a) Linked owned sets — fast, uses cv.set_id + the Sets PK.
      const [r1] = await ind.query(
        `INSERT INTO catalog_import_queue (sport, set_id, set_name, owned_count, status, source)
         SELECT ?, s.id, s.SetName, COUNT(*), 'queued', 'backfill'
           FROM CardValue cv JOIN \`${sp.db}\`.\`${sp.table}\` s ON cv.set_id = s.id
          WHERE LOWER(cv.Sport) = LOWER(?) AND s.catalog_status = 'none'
          GROUP BY s.id ${up}`, [sp.key, sp.label]
      )
      // (b) Unlinked owned sets — match a SMALL distinct (Card,Year) set to Sets
      // via idx_setname (avoids the 43k×108k scan the combined OR-join caused).
      const [r2] = await ind.query(
        `INSERT INTO catalog_import_queue (sport, set_id, set_name, owned_count, status, source)
         SELECT ?, s.id, s.SetName, d.cnt, 'queued', 'backfill'
           FROM \`${sp.db}\`.\`${sp.table}\` s
           JOIN (SELECT Card, Year, COUNT(*) cnt FROM CardValue WHERE LOWER(Sport)=LOWER(?) AND set_id IS NULL GROUP BY Card, Year) d
             ON s.SetName = d.Card AND s.Year = d.Year
          WHERE s.catalog_status = 'none' ${up}`, [sp.key, sp.label]
      )
      const n = (r1.affectedRows || 0) + (r2.affectedRows || 0)
      if (n) console.log(`${sp.label}: queued/updated ~${n} sets (owned ${own.c} cards) in ${((Date.now()-t0)/1000).toFixed(1)}s`)
      grand += n
    } catch (e) {
      console.warn(`${sp.label}: ${e.message}`)
    }
  }
  const [[agg]] = await ind.query(`SELECT COUNT(*) queued, COALESCE(SUM(owned_count),0) owned FROM catalog_import_queue WHERE status='queued'`)
  console.log(`\nQueue now: ${agg.queued} sets queued covering ${agg.owned} owned cards.`)
  await ind.end()
}
run().catch(e => { console.error('failed:', e.message); process.exit(1) })
