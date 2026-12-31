// One-off: drop the retired progress fields PriceInfo, NoValue, PassFail from
// every per-sport <Sport>Sets table (idea 400 / task 2818). Tracking now lives
// in catalog_status / CardList / the *Status flags. No flag = dry run.
import dotenv from 'dotenv'
import mysql from 'mysql2/promise'
import { SPORT_MAP } from '../src/config/sports.js'

dotenv.config({ path: process.env.ENV_PATH || '.env' })
dotenv.config({ path: '.env.development' })

const APPLY = process.argv.includes('--apply')
const COLS = ['PriceInfo', 'NoValue', 'PassFail']
const base = { host: process.env.DB_HOST, port: Number(process.env.DB_PORT) || 3306, user: process.env.DB_USER, password: process.env.DB_PASSWORD }
const pairs = [...new Map(SPORT_MAP.map(s => [`${s.db}.${s.table}`, { db: s.db, table: s.table }])).values()]

console.log(`${APPLY ? 'APPLY' : 'DRY RUN'} — drop ${COLS.join(', ')} from ${pairs.length} Sets tables\n`)
for (const { db, table } of pairs) {
  let conn
  try { conn = await mysql.createConnection({ ...base, database: db }) }
  catch (e) { console.log(`SKIP ${db}.${table}: ${e.code || e.message}`); continue }
  try {
    const [present] = await conn.query(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=? AND TABLE_NAME=? AND COLUMN_NAME IN (?,?,?)`,
      [db, table, ...COLS])
    const have = present.map(r => r.COLUMN_NAME)
    if (!have.length) { console.log(`OK   ${db}.${table}: none present`); continue }
    if (!APPLY) { console.log(`WOULD ${db}.${table}: drop ${have.join(', ')}`); continue }
    for (const col of have) await conn.query(`ALTER TABLE \`${table}\` DROP COLUMN \`${col}\``)
    console.log(`DROPPED ${db}.${table}: ${have.join(', ')}`)
  } catch (e) {
    console.log(`ERR  ${db}.${table}: ${e.message}`)
  } finally {
    try { await conn.end() } catch {}
  }
}
process.exit(0)
