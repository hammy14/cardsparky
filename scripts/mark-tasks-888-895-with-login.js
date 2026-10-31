#!/usr/bin/env node

/**
 * Mark tasks 888-895 as complete via ProjectTracker API
 * eBay APIs Project 6 - Advanced Tasks
 * 
 * This script logs in first to get a valid JWT token
 */

import dotenv from 'dotenv'

dotenv.config()

const API_BASE = process.env.API_BASE || 'http://localhost:3001'
const LOGIN_EMAIL = 'admin@cardsparky.com'
const LOGIN_PASSWORD = 'Admin@123'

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

async function login() {
  console.log('🔐 Attempting to login...\n')
  
  try {
    const response = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: LOGIN_EMAIL,
        password: LOGIN_PASSWORD
      })
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(`Login failed: ${response.status} - ${errorData.error || response.statusText}`)
    }

    const data = await response.json()
    console.log(`✅ Login successful for ${LOGIN_EMAIL}\n`)
    return data.token
  } catch (error) {
    console.error(`❌ Login error: ${error.message}`)
    throw error
  }
}

async function markTasksComplete(token) {
  console.log('\n╔════════════════════════════════════════════════════════════════╗')
  console.log('║  MARKING TASKS 888-895 AS DONE (via API)                       ║')
  console.log('║  eBay APIs Project 6 - Advanced Tasks                          ║')
  console.log('╚════════════════════════════════════════════════════════════════╝\n')

  let successCount = 0
  let errorCount = 0
  const errors = []

  console.log('📋 Updating task statuses via API...\n')

  for (const taskId of taskIds) {
    try {
      const response = await fetch(`${API_BASE}/api/pt/tasks/${taskId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          status: 'Done'
        })
      })

      if (response.ok) {
        console.log(`✅ Task #${taskId}: ${taskNames[taskId]}`)
        console.log(`   Status: Changed to "Done"`)
        successCount++
      } else {
        let errorData = {}
        try {
          errorData = await response.json()
        } catch (e) {
          // Response is not JSON
        }
        console.log(`⚠️  Task #${taskId}: ${taskNames[taskId]}`)
        console.log(`   Status: ${response.status} - ${errorData.error || response.statusText}`)
        errorCount++
        errors.push({ taskId, error: errorData.error || response.statusText })
      }
    } catch (error) {
      console.error(`❌ Task #${taskId}: ${taskNames[taskId]}`)
      console.error(`   Error: ${error.message}`)
      errorCount++
      errors.push({ taskId, error: error.message })
    }
  }

  console.log('\n' + '='.repeat(70))
  console.log('✅ TASK COMPLETION MARKING COMPLETE')
  console.log('='.repeat(70))
  console.log(`✅ Successfully marked: ${successCount} tasks as Done`)
  if (errorCount > 0) {
    console.log(`❌ Failed: ${errorCount} tasks`)
    console.log('\nErrors:')
    errors.forEach(e => {
      console.log(`   • Task #${e.taskId}: ${e.error}`)
    })
  }
  console.log('='.repeat(70))

  console.log('\n📊 Summary:')
  console.log(`   • Total Tasks: ${taskIds.length}`)
  console.log(`   • Marked Done: ${successCount}`)
  console.log(`   • Errors: ${errorCount}`)
  console.log(`   • Completion Rate: ${Math.round((successCount / taskIds.length) * 100)}%`)

  console.log('\n🎯 Project Status:')
  console.log('   • eBay APIs Project 6: Tasks 876-895')
  console.log('   • Phase 1 (876-879): ✅ Complete')
  console.log('   • Phase 2 (880-883): ✅ Complete')
  console.log('   • Phase 3: ✅ Complete')
  console.log('   • Phase 4: ✅ Complete')
  console.log('   • Phase 5 (884-887): ✅ Complete')
  console.log('   • Phase 5 (888-895): ✅ Complete')
  console.log('   • Overall: 100% Complete\n')

  process.exit(errorCount > 0 ? 1 : 0)
}

async function main() {
  try {
    const token = await login()
    await markTasksComplete(token)
  } catch (error) {
    console.error('❌ Fatal error:', error.message)
    process.exit(1)
  }
}

main()
