// One-off: drop vestigial Manufacturer/Brand columns from the per-sport catalog
// `Cards` tables. Both were never read or written by any catalog code path
// (Brand lives on the Set). Safe + idempotent (no-op if already dropped).
import dotenv from 'dotenv'
import mysql from 'mysql2/promise'
import { VALID_DBS } from '../src/config/sports.js'

dotenv.config({ path: process.env.ENV_PATH || '.env' })
dotenv.config({ path: '.env.development' })

const base = {
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  multipleStatements: false,
}

const DROP = process.argv.includes('--apply')

for (const db of VALID_DBS) {
  let conn
  try {
    conn = await mysql.createConnection({ ...base, database: db })
  } catch (e) {
    console.log(`SKIP ${db}: cannot connect (${e.code || e.message})`)
    continue
  }
  try {
    const [[t]] = await conn.query(
      `SELECT COUNT(*) AS n FROM information_schema.TABLES WHERE TABLE_SCHEMA=? AND TABLE_NAME='Cards'`, [db])
    if (!t.n) { console.log(`—    ${db}: no Cards table`); await conn.end(); continue }
    const [cols] = await conn.query(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA=? AND TABLE_NAME='Cards' AND COLUMN_NAME IN ('Manufacturer','Brand')`, [db])
    const present = cols.map(c => c.COLUMN_NAME)
    if (!present.length) { console.log(`OK   ${db}: Cards has neither column`); await conn.end(); continue }
    if (!DROP) { console.log(`WOULD DROP ${db}.Cards -> ${present.join(', ')}  (dry run; pass --apply)`); await conn.end(); continue }
    for (const c of present) {
      await conn.query(`ALTER TABLE Cards DROP COLUMN \`${c}\``)
    }
    console.log(`DROPPED ${db}.Cards -> ${present.join(', ')}`)
  } catch (e) {
    console.log(`ERR  ${db}: ${e.message}`)
  } finally {
    try { await conn.end() } catch {}
  }
}
process.exit(0)
