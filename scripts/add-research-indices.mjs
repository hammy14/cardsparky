#!/usr/bin/env node
/**
 * Task #2089 — Add DB indices on frequently filtered columns across every
 * sport set-catalog table.
 *
 * Supersedes migrations/add-research-indices.sql, which was unusable (it
 * targeted a non-existent `CardSets` table and used `CREATE INDEX IF NOT
 * EXISTS`, unsupported by MySQL). This script derives the real tables from
 * src/config/sports.js, introspects each one, and adds only the indices that
 * are missing — so it is safe to run repeatedly.
 *
 * Usage:
 *   node scripts/add-research-indices.mjs            # DRY RUN (prints plan)
 *   node scripts/add-research-indices.mjs --apply    # actually create indices
 *
 * Safety: uses MariaDB/InnoDB online DDL (ALGORITHM=INPLACE, LOCK=NONE) so
 * reads/writes aren't blocked; falls back to a plain ADD per index if a table
 * rejects the online clause. Already-indexed columns (SetName/PriceInfo/
 * CardList/id) are skipped automatically.
 */
import mysql from 'mysql2/promise'
import dotenv from 'dotenv'
import { SPORT_MAP } from '../src/config/sports.js'

dotenv.config({ path: process.env.ENV_PATH || '.env' })

const APPLY = process.argv.includes('--apply')

// Desired indices. `name` must be unique per table; `cols` is the SQL column
// list (with prefix lengths where needed). `need` lists the columns that must
// exist for the index to be created (skips gracefully on schema drift).
const DESIRED = [
  { name: 'idx_year',            cols: '`Year`',                            need: ['Year'] },
  { name: 'idx_passfail',        cols: '`PassFail`',                        need: ['PassFail'] },
  { name: 'idx_cardtypestatus',  cols: '`CardTypeStatus`',                  need: ['CardTypeStatus'] },
  { name: 'idx_settypestatus',   cols: '`SetTypeStatus`',                   need: ['SetTypeStatus'] },
  { name: 'idx_mfgbrandstatus',  cols: '`MFGBrandStatus`',                  need: ['MFGBrandStatus'] },
  // Composite (status + SetName) so the editor tabs can filter by status AND
  // return rows already ordered by SetName (no filesort) for fast paging.
  { name: 'idx_ct_status_name',  cols: '`CardTypeStatus`, `SetName`(100)',  need: ['CardTypeStatus', 'SetName'] },
  { name: 'idx_st_status_name',  cols: '`SetTypeStatus`, `SetName`(100)',   need: ['SetTypeStatus', 'SetName'] },
  { name: 'idx_mb_status_name',  cols: '`MFGBrandStatus`, `SetName`(100)',  need: ['MFGBrandStatus', 'SetName'] },
]

const base = {
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
}

async function processTable(s, totals) {
  const pool = mysql.createPool({ ...base, database: s.db, connectionLimit: 1 })
  try {
    const [cols] = await pool.query('SHOW COLUMNS FROM `' + s.table + '`')
    const colSet = new Set(cols.map(c => c.Field))
    const [idx] = await pool.query('SHOW INDEX FROM `' + s.table + '`')
    const existingNames = new Set(idx.map(i => i.Key_name))
    // Columns already covered as the FIRST column of some index — lets us skip
    // redundant single-column indices (e.g. SetName/PriceInfo/CardList).
    const firstCols = new Set(idx.filter(i => i.Seq_in_index === 1).map(i => i.Column_name))

    const toAdd = []
    const skipped = []
    for (const d of DESIRED) {
      if (existingNames.has(d.name)) { skipped.push(`${d.name} (exists)`); continue }
      const missingCol = d.need.find(c => !colSet.has(c))
      if (missingCol) { skipped.push(`${d.name} (no ${missingCol})`); continue }
      // Skip a single-column index if that column is already a leading index col.
      if (d.need.length === 1 && firstCols.has(d.need[0])) { skipped.push(`${d.name} (col already indexed)`); continue }
      toAdd.push(d)
    }

    const label = `${s.db}.${s.table}`.padEnd(34)
    if (!toAdd.length) {
      console.log(`${label} up to date  [skipped: ${skipped.join(', ') || 'none'}]`)
      return
    }
    console.log(`${label} + ${toAdd.map(d => d.name).join(', ')}`)

    totals.planned += toAdd.length
    if (!APPLY) return

    const addClause = toAdd.map(d => `ADD INDEX \`${d.name}\` (${d.cols})`)
    try {
      await pool.query(`ALTER TABLE \`${s.table}\` ${addClause.join(', ')}, ALGORITHM=INPLACE, LOCK=NONE`)
      totals.created += toAdd.length
      console.log(`${' '.repeat(36)}-> created ${toAdd.length} (online)`)
    } catch (e) {
      // Fall back to one-by-one (and without the online clause) so a single
      // problematic index doesn't block the rest.
      console.log(`${' '.repeat(36)}online ALTER failed (${e.code || e.message}); retrying per-index`)
      for (const d of toAdd) {
        try {
          await pool.query(`ALTER TABLE \`${s.table}\` ADD INDEX \`${d.name}\` (${d.cols})`)
          totals.created++
          console.log(`${' '.repeat(38)}+ ${d.name}`)
        } catch (e2) {
          totals.failed++
          console.log(`${' '.repeat(38)}x ${d.name}: ${e2.code || e2.message}`)
        }
      }
    }
  } catch (e) {
    totals.failed++
    console.log(`${s.db}.${s.table} ERROR: ${e.code || e.message}`)
  } finally {
    await pool.end().catch(() => {})
  }
}

async function main() {
  console.log(APPLY ? '=== APPLYING research indices ===' : '=== DRY RUN (no changes). Re-run with --apply to create. ===')
  const totals = { planned: 0, created: 0, failed: 0 }
  for (const s of SPORT_MAP) {
    await processTable(s, totals)
  }
  console.log('\n--- summary ---')
  if (APPLY) console.log(`created ${totals.created}, failed ${totals.failed}`)
  else console.log(`${totals.planned} indices would be created across ${SPORT_MAP.length} tables (dry run)`)
}

main().catch(e => { console.error('FATAL', e.message); process.exit(1) })
