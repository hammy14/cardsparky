#!/usr/bin/env node

/**
 * Verify eBay APIs Project 6 completion status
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

async function verifyCompletion() {
  let connection
  try {
    connection = await pool.getConnection()
    
    console.log('\n╔════════════════════════════════════════════════════════════════╗')
    console.log('║  VERIFYING eBay APIs PROJECT 6 COMPLETION                     ║')
    console.log('╚════════════════════════════════════════════════════════════════╝\n')

    // Get project info
    const [projects] = await connection.execute(
      `SELECT id, name, status FROM projects WHERE name LIKE '%eBay%' OR name LIKE '%Project 6%'`
    )

    if (projects.length === 0) {
      console.log('⚠️  No eBay project found')
      return
    }

    const project = projects[0]
    console.log(`📁 Project: ${project.name}`)
    console.log(`   Status: ${project.status}\n`)

    // Get task statistics
    const [stats] = await connection.execute(
      `SELECT 
        COUNT(*) as total_tasks,
        SUM(CASE WHEN status = 'Done' THEN 1 ELSE 0 END) as done_tasks,
        SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) as in_progress_tasks,
        SUM(CASE WHEN status = 'Backlog' THEN 1 ELSE 0 END) as backlog_tasks
      FROM tasks WHERE project_id = ?`,
      [project.id]
    )

    const stat = stats[0]
    const completionPercent = stat.total_tasks > 0 ? Math.round((stat.done_tasks / stat.total_tasks) * 100) : 0

    console.log('📊 Task Statistics:')
    console.log(`   • Total Tasks: ${stat.total_tasks}`)
    console.log(`   • Done: ${stat.done_tasks}`)
    console.log(`   • In Progress: ${stat.in_progress_tasks || 0}`)
    console.log(`   • Backlog: ${stat.backlog_tasks || 0}`)
    console.log(`   • Completion: ${completionPercent}%\n`)

    // Get tasks 888-895 status
    const [tasks] = await connection.execute(
      `SELECT id, title, status FROM tasks WHERE id IN (888, 889, 890, 892, 893, 894, 895) ORDER BY id`
    )

    console.log('✅ Tasks 888-895 Status:')
    tasks.forEach(task => {
      const icon = task.status === 'Done' ? '✅' : '⚠️'
      console.log(`   ${icon} Task #${task.id}: ${task.status}`)
    })

    console.log('\n' + '='.repeat(70))
    if (completionPercent === 100) {
      console.log('🎉 PROJECT COMPLETE!')
      console.log('='.repeat(70))
      console.log('✅ All tasks marked as "Done"')
      console.log('✅ Project completion: 100%')
      console.log('✅ Ready for deployment')
    } else {
      console.log('⏳ PROJECT IN PROGRESS')
      console.log('='.repeat(70))
      console.log(`Completion: ${completionPercent}%`)
    }
    console.log('='.repeat(70) + '\n')

  } catch (error) {
    console.error('❌ Error:', error.message)
  } finally {
    if (connection) connection.release()
    await pool.end()
  }
}

verifyCompletion()
