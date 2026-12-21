#!/usr/bin/env node
/**
 * One-off migration: legacy flat `wishlist` table -> unified `card_wishlist`.
 *
 * The mobile client used to write a flat `wishlist(userId, cardId, name,
 * player, price, dateAdded)` table. The app now has one owner-scoped
 * `card_wishlist` table shared by web + mobile. This copies any legacy rows
 * across, mapping userId -> Owner via the users table (display_name/full_name).
 *
 * SAFE BY DEFAULT: dry-run unless you pass --apply. It never deletes the legacy
 * table; drop it yourself once you've verified the copy.
 *
 * Env (a .env with the app's DB creds):
 *   DB_HOST, DB_USER, DB_PASSWORD
 *   WISHLIST_LEGACY_DB   database holding the legacy `wishlist` table
 *   INDCARDS_DB          database holding `card_wishlist` (and CardValue)
 *   AUTH_DB              database holding the `users` table (for userId->Owner)
 *
 * Usage:
 *   node scripts/migrate-wishlist-to-card-wishlist.mjs            # dry run
 *   node scripts/migrate-wishlist-to-card-wishlist.mjs --apply    # perform copy
 */
import dotenv from 'dotenv'
import mysql from 'mysql2/promise'
import { CARD_WISHLIST_CREATE_SQL } from '../routes/wishlist.js'

dotenv.config({ path: process.env.ENV_PATH || '.env' })

const APPLY = process.argv.includes('--apply')
const { DB_HOST, DB_USER, DB_PASSWORD } = process.env
const LEGACY_DB = process.env.WISHLIST_LEGACY_DB || process.env.DB_NAME
const INDCARDS_DB = process.env.INDCARDS_DB
const AUTH_DB = process.env.AUTH_DB

const log = (...a) => console.log(...a)

async function main() {
  if (!INDCARDS_DB || !LEGACY_DB) {
    console.error('Set WISHLIST_LEGACY_DB and INDCARDS_DB (and AUTH_DB for userId->Owner mapping).')
    process.exit(1)
  }
  const conn = await mysql.createConnection({ host: DB_HOST, user: DB_USER, password: DB_PASSWORD, multipleStatements: false })

  // Does the legacy table exist?
  const [[legacy]] = await conn.query(
    `SELECT COUNT(*) AS n FROM information_schema.tables WHERE table_schema = ? AND table_name = 'wishlist'`, [LEGACY_DB]
  )
  if (!legacy.n) { log(`No legacy \`${LEGACY_DB}.wishlist\` table — nothing to migrate.`); await conn.end(); return }

  const [rows] = await conn.query(`SELECT * FROM \`${LEGACY_DB}\`.wishlist`)
  log(`Found ${rows.length} legacy row(s).`)
  if (!rows.length) { await conn.end(); return }

  // Build userId -> Owner map.
  const ownerById = new Map()
  if (AUTH_DB) {
    const ids = [...new Set(rows.map(r => r.userId).filter(v => v != null))]
    if (ids.length) {
      const [users] = await conn.query(
        `SELECT id, COALESCE(NULLIF(display_name,''), NULLIF(full_name,''), email) AS owner
           FROM \`${AUTH_DB}\`.users WHERE id IN (?)`, [ids]
      )
      users.forEach(u => ownerById.set(u.id, u.owner))
    }
  }

  if (APPLY) await conn.query(CARD_WISHLIST_CREATE_SQL.replace('card_wishlist', `\`${INDCARDS_DB}\`.card_wishlist`))

  let copied = 0, skipped = 0
  for (const r of rows) {
    const owner = ownerById.get(r.userId) || (r.userId != null ? String(r.userId) : null)
    const name = r.name || r.player
    if (!owner || !name) { skipped++; continue }
    if (!APPLY) { copied++; continue }
    await conn.query(
      `INSERT INTO \`${INDCARDS_DB}\`.card_wishlist (Owner, Name, current_price, notes, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      [owner, name, r.price ?? null, r.player && r.player !== name ? `Player: ${r.player}` : null, r.dateAdded || new Date()]
    )
    copied++
  }

  log(APPLY
    ? `Copied ${copied} row(s) into ${INDCARDS_DB}.card_wishlist, skipped ${skipped}.`
    : `DRY RUN: would copy ${copied}, skip ${skipped}. Re-run with --apply to perform.`)
  await conn.end()
}

main().catch(e => { console.error('FATAL', e.message); process.exit(1) })
