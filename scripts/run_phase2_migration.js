#!/usr/bin/env node

/**
 * Phase 2 eBay Tables Migration Runner
 * Applies the Phase 2 eBay database tables to all configured databases
 */

import mysql from 'mysql2/promise'
import fs from 'fs'
import path from 'path'
import dotenv from 'dotenv'

// Load environment variables
dotenv.config({ path: '.env.development' })
dotenv.config({ path: '.env' })

const DB_HOST = process.env.DB_HOST
const DB_USER = process.env.DB_USER
const DB_PASSWORD = process.env.DB_PASSWORD
const DB_PORT = process.env.DB_PORT || 3306
const DB_NAMES = (process.env.DB_NAMES || '').split(',').map(db => db.trim())

if (!DB_HOST || !DB_USER || !DB_PASSWORD || DB_NAMES.length === 0) {
  console.error('❌ Missing database configuration in .env files')
  console.error('Required: DB_HOST, DB_USER, DB_PASSWORD, DB_NAMES')
  process.exit(1)
}

// Read migration SQL file
const migrationPath = path.join(process.cwd(), 'migrations', 'phase2_ebay_tables.sql')
if (!fs.existsSync(migrationPath)) {
  console.error(`❌ Migration file not found: ${migrationPath}`)
  process.exit(1)
}

const migrationSQL = fs.readFileSync(migrationPath, 'utf-8')

// Split SQL into individual statements
const statements = migrationSQL
  .split(';')
  .map(stmt => {
    // Remove comments and trim
    return stmt
      .split('\n')
      .filter(line => !line.trim().startsWith('--'))
      .join('\n')
      .trim()
  })
  .filter(stmt => stmt.length > 0)

async function runMigration() {
  console.log('🚀 Starting Phase 2 eBay Tables Migration')
  console.log(`📊 Target databases: ${DB_NAMES.length}`)
  console.log(`📍 Host: ${DB_HOST}`)
  console.log('')

  let successCount = 0
  let failureCount = 0

  for (const dbName of DB_NAMES) {
    try {
      console.log(`⏳ Migrating ${dbName}...`)

      const connection = await mysql.createConnection({
        host: DB_HOST,
        user: DB_USER,
        password: DB_PASSWORD,
        port: DB_PORT,
        database: dbName,
      })

      let tableCount = 0
      for (const statement of statements) {
        try {
          await connection.execute(statement)
          tableCount++
        } catch (err) {
          // Ignore "table already exists" errors
          if (!err.message.includes('already exists')) {
            console.error(`  ❌ Error: ${err.message}`)
          } else {
            tableCount++
          }
        }
      }

      await connection.end()

      console.log(`✅ ${dbName} - ${tableCount} tables created/verified`)
      successCount++
    } catch (err) {
      console.error(`❌ ${dbName} - Migration failed: ${err.message}`)
      failureCount++
    }
  }

  console.log('')
  console.log('═══════════════════════════════════════════════════════════')
  console.log(`✅ Successful: ${successCount}/${DB_NAMES.length}`)
  console.log(`❌ Failed: ${failureCount}/${DB_NAMES.length}`)
  console.log('═══════════════════════════════════════════════════════════')

  if (failureCount === 0) {
    console.log('🎉 Phase 2 eBay Tables Migration Complete!')
    process.exit(0)
  } else {
    console.log('⚠️  Some databases failed to migrate')
    process.exit(1)
  }
}

runMigration().catch(err => {
  console.error('Fatal error:', err)
  process.exit(1)
})
