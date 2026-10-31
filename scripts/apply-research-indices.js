#!/usr/bin/env node
/**
 * Task 1807: Apply database indices for frequently filtered columns
 * Run: node scripts/apply-research-indices.js
 * 
 * Adds indices to PriceInfo, PassFail, CardTypeStatus, SetTypeStatus,
 * MFGBrandStatus, CardList, and SetName columns in all sports tables.
 */
import mysql from 'mysql2/promise'
import dotenv from 'dotenv'

dotenv.config()

const DB_HOST = process.env.DB_HOST
const DB_USER = process.env.DB_USER
const DB_PASSWORD = process.env.DB_PASSWORD
const DB_PORT = process.env.DB_PORT || 3306

// All sports databases with their table names
const DATABASES = [
  { db: 'tex7275_Baseball', table: 'CardSets' },
  { db: 'tex7275_Basketball', table: 'CardSets' },
  { db: 'tex7275_Football', table: 'CardSets' },
  { db: 'tex7275_Hockey', table: 'CardSets' },
  { db: 'tex7275_Soccer', table: 'CardSets' },
  { db: 'tex7275_Wrestling', table: 'CardSets' },
  { db: 'tex7275_Racing', table: 'CardSets' },
]

const INDICES = [
  { name: 'idx_priceinfo', cols: 'PriceInfo' },
  { name: 'idx_passfail', cols: 'PassFail' },
  { name: 'idx_totalcards', cols: 'TotalCards' },
  { name: 'idx_setname', cols: 'SetName(100)' },
  { name: 'idx_cardtypestatus', cols: 'CardTypeStatus' },
  { name: 'idx_cardtype', cols: 'CardType' },
  { name: 'idx_settypestatus', cols: 'SetTypeStatus' },
  { name: 'idx_settype', cols: 'SetType(50)' },
  { name: 'idx_category', cols: 'Category(50)' },
  { name: 'idx_mfgbrandstatus', cols: 'MFGBrandStatus' },
  { name: 'idx_manufacturer', cols: 'Manufacturer(50)' },
  { name: 'idx_brand', cols: 'Brand(50)' },
  { name: 'idx_cardlist', cols: 'CardList' },
  { name: 'idx_passfail_priceinfo', cols: 'PassFail, PriceInfo' },
]

async function applyIndices() {
  console.log('🔧 Applying research indices to all sports databases...\n')
  
  for (const { db, table } of DATABASES) {
    const pool = mysql.createPool({ host: DB_HOST, user: DB_USER, password: DB_PASSWORD, port: DB_PORT, database: db })
    
    try {
      // Check if table exists
      const [tables] = await pool.query(`SHOW TABLES LIKE ?`, [table])
      if (tables.length === 0) {
        console.log(`  ⏭️  ${db}.${table} - table not found, skipping`)
        await pool.end()
        continue
      }

      console.log(`  📊 ${db}.${table}`)
      let added = 0, skipped = 0

      // Get existing indices
      const [existingIndices] = await pool.query(`SHOW INDEX FROM \`${table}\``)
      const existingNames = new Set(existingIndices.map(i => i.Key_name))

      for (const { name, cols } of INDICES) {
        if (existingNames.has(name)) {
          skipped++
          continue
        }
        try {
          await pool.query(`CREATE INDEX \`${name}\` ON \`${table}\` (${cols})`)
          added++
        } catch (err) {
          // Column might not exist in this table - skip silently
          if (err.code === 'ER_KEY_COLUMN_DOES_NOT_EXITS' || err.message.includes('Unknown column')) {
            skipped++
          } else {
            console.log(`    ⚠️  ${name}: ${err.message}`)
          }
        }
      }
      console.log(`    ✅ Added: ${added}, Already exist: ${skipped}`)
      await pool.end()
    } catch (err) {
      console.log(`    ❌ Error: ${err.message}`)
      await pool.end()
    }
  }
  
  console.log('\n✅ Index migration complete!')
}

applyIndices()
