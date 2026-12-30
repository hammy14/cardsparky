// One-off: retire the redundant `Name` column from every per-sport <Sport>Sets
// table. Nothing reads it — all set-name reads use SetName; the app only ever
// wrote Name = SetName to satisfy its NOT NULL/no-default constraint.
//
// Run order (zero error window):
//   1) --nullable  → make Name NULL DEFAULT '' so inserts that omit it succeed
//   2) deploy the code that no longer writes Name
//   3) --drop      → DROP COLUMN Name on every Sets table
// No flag = dry run (just report).
import dotenv from 'dotenv'
import mysql from 'mysql2/promise'
import { SPORT_MAP } from '../src/config/sports.js'

dotenv.config({ path: process.env.ENV_PATH || '.env' })
dotenv.config({ path: '.env.development' })

const MODE = process.argv.includes('--drop') ? 'drop'
  : process.argv.includes('--nullable') ? 'nullable' : 'dry'

const base = {
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
}

// Unique (db, table) pairs across all sports.
const pairs = [...new Map(SPORT_MAP.map(s => [`${s.db}.${s.table}`, { db: s.db, table: s.table }])).values()]

console.log(`mode: ${MODE}  (${pairs.length} Sets tables)\n`)
for (const { db, table } of pairs) {
  let conn
  try { conn = await mysql.createConnection({ ...base, database: db }) }
  catch (e) { console.log(`SKIP ${db}.${table}: ${e.code || e.message}`); continue }
  try {
    const [[col]] = await conn.query(
      `SELECT IS_NULLABLE, COLUMN_DEFAULT FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA=? AND TABLE_NAME=? AND COLUMN_NAME='Name'`, [db, table])
    if (!col) { console.log(`—    ${db}.${table}: no Name column`); continue }
    if (MODE === 'dry') {
      console.log(`WOULD ${db}.${table}: Name (nullable=${col.IS_NULLABLE}, default=${col.COLUMN_DEFAULT}) — pass --nullable or --drop`)
    } else if (MODE === 'nullable') {
      await conn.query(`ALTER TABLE \`${table}\` MODIFY \`Name\` CHAR(255) NULL DEFAULT ''`)
      console.log(`NULLABLE ${db}.${table}.Name`)
    } else {
      await conn.query(`ALTER TABLE \`${table}\` DROP COLUMN \`Name\``)
      console.log(`DROPPED ${db}.${table}.Name`)
    }
  } catch (e) {
    console.log(`ERR  ${db}.${table}: ${e.message}`)
  } finally {
    try { await conn.end() } catch {}
  }
}
process.exit(0)
