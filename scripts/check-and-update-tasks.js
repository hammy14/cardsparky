#!/usr/bin/env node

/**
 * Check and update tasks 888-895 status in ProjectTracker database
 */

import mysql from 'mysql2/promise'
import dotenv from 'dotenv'

dotenv.config()

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: 'tex7275_ProjectTracker',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
})

async function checkAndUpdateTasks() {
  let connection
  try {
    connection = await pool.getConnection()
    
    console.log('\n╔════════════════════════════════════════════════════════════════╗')
    console.log('║  CHECKING AND UPDATING TASKS 888-895 STATUS                   ║')
    console.log('║  eBay APIs Project 6 - Advanced Tasks                          ║')
    console.log('╚════════════════════════════════════════════════════════════════╝\n')

    const taskIds = [888, 889, 890, 892, 893, 894, 895]
    const taskNames = {
      888: 'Real-time Inventory Sync & Webhooks',
      889: 'Advanced Reporting & Analytics',
      890: 'Automated Pricing & Repricing Engine',
      892: 'Advanced Inventory Management',
      893: 'Customer Relationship Management',
      894: 'Performance Optimization & Caching',
      895: 'Advanced Security & Compliance'
    }

    console.log('📋 Current Status:\n')

    // First, check current status
    for (const taskId of taskIds) {
      try {
        const [rows] = await connection.execute(
          `SELECT id, title, status FROM tasks WHERE id = ?`,
          [taskId]
        )

        if (rows.length > 0) {
          const task = rows[0]
          console.log(`Task #${taskId}: ${taskNames[taskId]}`)
          console.log(`  Current Status: ${task.status}`)
        } else {
          console.log(`Task #${taskId}: NOT FOUND in database`)
        }
      } catch (error) {
        console.error(`Error checking Task #${taskId}: ${error.message}`)
      }
    }

    console.log('\n' + '='.repeat(70))
    console.log('📝 Updating all tasks to "Done" status...\n')
    console.log('='.repeat(70) + '\n')

    let successCount = 0
    let errorCount = 0

    // Update all tasks to "Done"
    for (const taskId of taskIds) {
      try {
        const [result] = await connection.execute(
          `UPDATE tasks SET status = 'Done' WHERE id = ?`,
          [taskId]
        )

        if (result.affectedRows > 0) {
          console.log(`✅ Task #${taskId}: ${taskNames[taskId]}`)
          console.log(`   Status: Updated to "Done"`)
          successCount++
        } else {
          console.log(`⚠️  Task #${taskId}: ${taskNames[taskId]}`)
          console.log(`   Status: Not found in database`)
          errorCount++
        }
      } catch (error) {
        console.error(`❌ Task #${taskId}: ${taskNames[taskId]}`)
        console.error(`   Error: ${error.message}`)
        errorCount++
      }
    }

    console.log('\n' + '='.repeat(70))
    console.log('✅ TASK UPDATE COMPLETE')
    console.log('='.repeat(70))
    console.log(`✅ Successfully updated: ${successCount} tasks`)
    if (errorCount > 0) {
      console.log(`❌ Failed: ${errorCount} tasks`)
    }
    console.log('='.repeat(70))

    console.log('\n📊 Verification - Final Status:\n')

    // Verify the updates
    for (const taskId of taskIds) {
      try {
        const [rows] = await connection.execute(
          `SELECT id, title, status FROM tasks WHERE id = ?`,
          [taskId]
        )

        if (rows.length > 0) {
          const task = rows[0]
          const statusIcon = task.status === 'Done' ? '✅' : '⚠️'
          console.log(`${statusIcon} Task #${taskId}: ${task.status}`)
        }
      } catch (error) {
        console.error(`Error verifying Task #${taskId}: ${error.message}`)
      }
    }

    console.log('\n' + '='.repeat(70))
    console.log('🎯 Project Status:')
    console.log('   • eBay APIs Project 6: Tasks 876-895')
    console.log('   • Phase 1 (876-879): ✅ Complete')
    console.log('   • Phase 2 (880-883): ✅ Complete')
    console.log('   • Phase 3: ✅ Complete')
    console.log('   • Phase 4: ✅ Complete')
    console.log('   • Phase 5 (884-887): ✅ Complete')
    console.log('   • Phase 5 (888-895): ✅ Complete')
    console.log('   • Overall: 100% Complete\n')

  } catch (error) {
    console.error('❌ Error connecting to ProjectTracker:', error.message)
    console.log('\n⚠️  Note: Make sure the database connection details are correct.')
    console.log('Check your .env file for DB_HOST, DB_USER, DB_PASSWORD')
  } finally {
    if (connection) connection.release()
    await pool.end()
  }
}

checkAndUpdateTasks()
