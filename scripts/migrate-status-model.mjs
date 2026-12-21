#!/usr/bin/env node
/**
 * #2088 — Standardize the status model (dry-run analysis + guarded migration).
 *
 * Today the three *Status columns are strings ('New'/'Completed') while
 * CardList/TCDB/PriceInfo are tinyint 1/0. This standardizes the *Status
 * columns to tinyint 1/0 (1 = Completed) so everything is consistent.
 *
 * IMPORTANT: a data migration here MUST be deployed together with the paired
 * server + frontend code changes (see docs/STATUS_MODEL_MIGRATION.md), or the
 * Research tabs break. So --apply is intentionally gated behind --i-have-deployed-code
 * and always backs up the affected columns first.
 *
 *   node scripts/migrate-status-model.mjs                 # DRY RUN: show value distribution
 *   node scripts/migrate-status-model.mjs --apply --i-have-deployed-code
 */
import mysql from 'mysql2/promise'
import dotenv from 'dotenv'
import { SPORT_MAP } from '../src/config/sports.js'

dotenv.config({ path: process.env.ENV_PATH || '.env' })
const APPLY = process.argv.includes('--apply') && process.argv.includes('--i-have-deployed-code')
const STATUS_COLS = ['CardTypeStatus', 'SetTypeStatus', 'MFGBrandStatus']
const base = { host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, port: process.env.DB_PORT }

async function main() {
  console.log(APPLY ? '=== APPLY MODE (code must already be deployed) ===' : '=== DRY RUN — value distribution only, no changes ===')
  const seen = new Set()
  for (const s of SPORT_MAP) {
    if (seen.has(s.db + '.' + s.table)) continue
    seen.add(s.db + '.' + s.table)
    const pool = mysql.createPool({ ...base, database: s.db, connectionLimit: 1 })
    try {
      const [cols] = await pool.query('SHOW COLUMNS FROM `' + s.table + '`')
      const typeByCol = {}; cols.forEach(c => { typeByCol[c.Field] = String(c.Type).toLowerCase() })
      const parts = []
      for (const col of STATUS_COLS) {
        if (!(col in typeByCol)) { parts.push(`${col}: (absent)`); continue }
        const [[d]] = await pool.query(
          `SELECT SUM(\`${col}\`='Completed') AS done, SUM(\`${col}\`='New') AS neu,
                  SUM(\`${col}\` NOT IN ('Completed','New') AND \`${col}\` IS NOT NULL) AS other,
                  SUM(\`${col}\` IS NULL) AS nul FROM \`${s.table}\``)
        parts.push(`${col}[${typeByCol[col].split('(')[0]}]: done=${d.done||0} new=${d.neu||0} other=${d.other||0} null=${d.nul||0}`)
      }
      console.log(`${(s.db + '.' + s.table).padEnd(34)} ${parts.join(' | ')}`)

      if (APPLY) {
        const TS = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14)
        for (const col of STATUS_COLS) {
          if (!(col in typeByCol)) continue
          if (typeByCol[col].startsWith('tinyint')) { console.log(`   ${col} already tinyint, skip`); continue }
          // 1) backup the column's current values
          await pool.query(`CREATE TABLE IF NOT EXISTS _status_backup_${col} (id INT PRIMARY KEY, val VARCHAR(32))`).catch(() => {})
          await pool.query(`REPLACE INTO _status_backup_${col} (id, val) SELECT id, \`${col}\` FROM \`${s.table}\``)
          // 2) add a temp tinyint, fill it, swap
          await pool.query(`ALTER TABLE \`${s.table}\` ADD COLUMN _tmp_${col} TINYINT NOT NULL DEFAULT 0`)
          await pool.query(`UPDATE \`${s.table}\` SET _tmp_${col} = CASE WHEN \`${col}\`='Completed' THEN 1 ELSE 0 END`)
          await pool.query(`ALTER TABLE \`${s.table}\` DROP COLUMN \`${col}\`, CHANGE COLUMN _tmp_${col} \`${col}\` TINYINT NOT NULL DEFAULT 0`)
          console.log(`   ${col} -> tinyint done`)
        }
      }
    } catch (e) { console.log(`${s.db}.${s.table} ERR ${e.code || e.message}`) }
    await pool.end()
  }
  console.log('\nDRY RUN complete. Do NOT --apply until the paired code changes in docs/STATUS_MODEL_MIGRATION.md are deployed.')
}
main().catch(e => { console.error('FATAL', e.message); process.exit(1) })
