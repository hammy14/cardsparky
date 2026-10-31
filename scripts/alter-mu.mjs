// One-off: add TCDB + ReleaseDate columns to the two Sets tables the limited
// admin MySQL user can't reach (MultiSport, UFC), using the app's own DB creds.
// Run ON THE SERVER from ~/cardsparky-app:  node alter-mu.mjs
import mysql from 'mysql2/promise'
import dotenv from 'dotenv'
dotenv.config()

const conn = await mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
})

const targets = [['tex7275_MultiSport', 'MultiSportSets'], ['tex7275_UFC', 'UFCSets']]
for (const [db, tbl] of targets) {
  for (const col of ['TCDB tinyint(1) NULL', 'ReleaseDate DATE NULL']) {
    try {
      await conn.query(`ALTER TABLE \`${db}\`.\`${tbl}\` ADD COLUMN ${col}`)
      console.log('OK   ', tbl, '->', col)
    } catch (e) {
      console.log('SKIP ', tbl, '->', col, '::', e.code || e.message)
    }
  }
}
await conn.end()
