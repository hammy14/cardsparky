/**
 * Project 141 · #2738 — Catalog data model.
 *
 * Adds, idempotently, to every per-sport Sets table:
 *   • `catalog_status` ENUM-style flag (none|base|full|verified, default none)
 *     tracking how complete that set's card-level catalog is.
 * And creates, per sport DB:
 *   • `set_source_map` — maps a Sets row to its pricing/source identities
 *     (SportsCardsPro / PriceCharting console-name, Beckett URL, TCDB id) so
 *     naming drift is resolved once and persisted. Per the #2737 spike the
 *     SCP/PC console-name is the primary automated key; Beckett/TCDB are
 *     manual reference.
 *
 * Safe + idempotent: MariaDB 10.11 supports ADD COLUMN/CREATE TABLE IF NOT
 * EXISTS, so re-running is a no-op. Backs up each Sets table's SHOW CREATE
 * before touching it. Requires DB_HOST/DB_USER/DB_PASSWORD in the env.
 *
 * Usage:  node migrations/141-catalog-status-and-source-map.mjs [--dry]
 */
import mysql from 'mysql2/promise'
import fs from 'fs'
import path from 'path'
import dotenv from 'dotenv'
import { SPORT_MAP } from '../src/config/sports.js'

dotenv.config({ path: '.env' })
dotenv.config({ path: '.env.development' })

// Sports whose cards price via SportsCardsPro; the rest via PriceCharting.
const SPORTS_CARDPRO = ['Baseball', 'Basketball', 'Football', 'Soccer', 'Hockey', 'UFC', 'Wrestling', 'Racing', 'Formula 1', 'Boxing', 'Golf', 'Tennis']
const DRY = process.argv.includes('--dry')

const CATALOG_STATUSES = "'none','base','full','verified'"

function sourceMapSql() {
  return `CREATE TABLE IF NOT EXISTS set_source_map (
    id INT PRIMARY KEY AUTO_INCREMENT,
    set_id INT NOT NULL,
    source_provider VARCHAR(16) NULL,      -- 'sportscardspro' | 'pricecharting'
    scp_console VARCHAR(255) NULL,         -- SportsCardsPro console-name (set identity)
    pc_console VARCHAR(255) NULL,          -- PriceCharting console-name
    beckett_url VARCHAR(512) NULL,         -- manual reference (Cloudflare-gated, not scraped)
    tcdb_id VARCHAR(64) NULL,              -- manual reference
    normalized_name VARCHAR(255) NULL,     -- normalized set name for matching
    notes VARCHAR(512) NULL,
    confirmed_by VARCHAR(191) NULL,
    confirmed_at TIMESTAMP NULL DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uniq_set (set_id),
    INDEX idx_scp (scp_console),
    INDEX idx_pc (pc_console),
    INDEX idx_norm (normalized_name)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
}

async function run() {
  const base = { host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, port: process.env.DB_PORT || 3306 }
  if (!base.host || !base.user) { console.error('Missing DB env'); process.exit(1) }

  const backupDir = path.join(process.cwd(), 'db-backups')
  fs.mkdirSync(backupDir, { recursive: true })
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const backupFile = path.join(backupDir, `sets-schema-pre-141-${stamp}.sql`)
  const backupParts = []

  let ok = 0, skipped = 0, failed = 0
  for (const s of SPORT_MAP) {
    const provider = SPORTS_CARDPRO.includes(s.label) ? 'sportscardspro' : 'pricecharting'
    let conn
    try {
      conn = await mysql.createConnection({ ...base, database: s.db, connectTimeout: 10000 })
      // Backup schema
      const [[cr]] = await conn.query(`SHOW CREATE TABLE \`${s.table}\``)
      backupParts.push(`-- ${s.db}.${s.table}\n${cr['Create Table'] || cr['Create View'] || ''};\n`)

      // catalog_status column present?
      const [cols] = await conn.query(
        `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=? AND TABLE_NAME=? AND COLUMN_NAME='catalog_status'`,
        [s.db, s.table]
      )
      const needCol = cols.length === 0
      const alterSql = `ALTER TABLE \`${s.table}\` ADD COLUMN catalog_status ENUM(${CATALOG_STATUSES}) NOT NULL DEFAULT 'none', ADD INDEX idx_catalog_status (catalog_status)`

      if (DRY) {
        console.log(`[DRY] ${s.db}.${s.table} provider=${provider} ${needCol ? '→ ADD catalog_status' : '(catalog_status exists)'} ; CREATE set_source_map IF NOT EXISTS`)
      } else {
        if (needCol) { await conn.query(alterSql); console.log(`✅ ${s.db}.${s.table}: +catalog_status`) }
        else { console.log(`• ${s.db}.${s.table}: catalog_status already present`); skipped++ }
        await conn.query(sourceMapSql())
        console.log(`   ${s.db}.set_source_map ready (provider default ${provider})`)
      }
      ok++
    } catch (e) {
      failed++
      console.error(`❌ ${s.db}.${s.table}: ${e.message}`)
    } finally {
      if (conn) await conn.end()
    }
  }

  if (!DRY && backupParts.length) {
    fs.writeFileSync(backupFile, backupParts.join('\n'))
    console.log(`\n🗄  Schema backup written: ${backupFile}`)
  }
  console.log(`\nDone. sports processed=${ok} col-skipped=${skipped} failed=${failed}${DRY ? ' (dry run — nothing changed)' : ''}`)
  process.exit(failed ? 1 : 0)
}
run()
