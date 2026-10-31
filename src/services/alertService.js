/**
 * Alert Service
 * Task 1604: Price Spike/Drop Alerts
 * 
 * Handles price spike/drop detection and alert management
 */

// Default alert thresholds
const DEFAULT_THRESHOLDS = {
  spike: 0.15,      // 15% increase
  drop: 0.15,       // 15% decrease
  warning: 0.10     // 10% change (warning level)
}

/**
 * Detect price changes and generate alerts
 */
export function detectPriceChanges(previousPrice, currentPrice, thresholds = DEFAULT_THRESHOLDS) {
  if (!previousPrice || !currentPrice) return null

  const percentChange = (currentPrice - previousPrice) / previousPrice
  const alerts = []

  // Check for spike
  if (percentChange >= thresholds.spike) {
    alerts.push({
      type: 'spike',
      severity: 'high',
      percentChange: (percentChange * 100).toFixed(1),
      message: `Price spike detected: +${(percentChange * 100).toFixed(1)}%`
    })
  }
  // Check for drop
  else if (percentChange <= -thresholds.drop) {
    alerts.push({
      type: 'drop',
      severity: 'high',
      percentChange: (percentChange * 100).toFixed(1),
      message: `Price drop detected: ${(percentChange * 100).toFixed(1)}%`
    })
  }
  // Check for warning level changes
  else if (Math.abs(percentChange) >= thresholds.warning) {
    alerts.push({
      type: 'change',
      severity: 'medium',
      percentChange: (percentChange * 100).toFixed(1),
      message: `Price change: ${percentChange > 0 ? '+' : ''}${(percentChange * 100).toFixed(1)}%`
    })
  }

  return alerts.length > 0 ? alerts : null
}

/**
 * Create an alert record
 */
export async function createAlert(pool, cardId, alertType, severity, percentChange, message) {
  try {
    const [result] = await pool.query(`
      INSERT INTO CardAlerts (CardID, AlertType, Severity, PercentChange, Message, CreatedAt, Status)
      VALUES (?, ?, ?, ?, ?, NOW(), 'active')
    `, [cardId, alertType, severity, percentChange, message])

    return result.insertId
  } catch (err) {
    console.error('[Alert Service] Error creating alert:', err.message)
    throw err
  }
}

/**
 * Get active alerts for a card
 */
export async function getCardAlerts(pool, cardId, limit = 10) {
  try {
    const [rows] = await pool.query(`
      SELECT * FROM CardAlerts 
      WHERE CardID = ? AND Status = 'active'
      ORDER BY CreatedAt DESC
      LIMIT ?
    `, [cardId, limit])

    return rows
  } catch (err) {
    console.error('[Alert Service] Error fetching alerts:', err.message)
    return []
  }
}

/**
 * Get all active alerts for a user
 */
export async function getUserAlerts(pool, owner, limit = 50) {
  try {
    const [rows] = await pool.query(`
      SELECT ca.*, cv.Name, cv.Number, cv.Year, cv.Sport
      FROM CardAlerts ca
      JOIN CardValue cv ON ca.CardID = cv.ID
      WHERE cv.Owner = ? AND ca.Status = 'active'
      ORDER BY ca.CreatedAt DESC
      LIMIT ?
    `, [owner, limit])

    return rows
  } catch (err) {
    console.error('[Alert Service] Error fetching user alerts:', err.message)
    return []
  }
}

/**
 * Dismiss an alert
 */
export async function dismissAlert(pool, alertId) {
  try {
    await pool.query(`
      UPDATE CardAlerts 
      SET Status = 'dismissed', DismissedAt = NOW()
      WHERE ID = ?
    `, [alertId])

    return true
  } catch (err) {
    console.error('[Alert Service] Error dismissing alert:', err.message)
    return false
  }
}

/**
 * Get alert statistics for a user
 */
export async function getAlertStats(pool, owner) {
  try {
    const [rows] = await pool.query(`
      SELECT 
        COUNT(*) as total_alerts,
        SUM(CASE WHEN Status = 'active' THEN 1 ELSE 0 END) as active_alerts,
        SUM(CASE WHEN Severity = 'high' THEN 1 ELSE 0 END) as high_severity,
        SUM(CASE WHEN AlertType = 'spike' THEN 1 ELSE 0 END) as spike_alerts,
        SUM(CASE WHEN AlertType = 'drop' THEN 1 ELSE 0 END) as drop_alerts
      FROM CardAlerts ca
      JOIN CardValue cv ON ca.CardID = cv.ID
      WHERE cv.Owner = ? AND ca.CreatedAt > DATE_SUB(NOW(), INTERVAL 30 DAY)
    `, [owner])

    return rows[0] || {
      total_alerts: 0,
      active_alerts: 0,
      high_severity: 0,
      spike_alerts: 0,
      drop_alerts: 0
    }
  } catch (err) {
    console.error('[Alert Service] Error fetching alert stats:', err.message)
    return {}
  }
}

/**
 * Create alerts table if it doesn't exist
 */
export async function createAlertsTable(pool) {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS CardAlerts (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        CardID INT NOT NULL,
        AlertType VARCHAR(50) NOT NULL,
        Severity VARCHAR(20) NOT NULL,
        PercentChange DECIMAL(5, 2),
        Message TEXT,
        Status VARCHAR(20) DEFAULT 'active',
        CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        DismissedAt TIMESTAMP NULL,
        INDEX idx_card_id (CardID),
        INDEX idx_status (Status),
        INDEX idx_created_at (CreatedAt)
      )
    `)
    console.log('[Alert Service] Alerts table ready')
  } catch (err) {
    console.error('[Alert Service] Error creating alerts table:', err.message)
  }
}

export default {
  detectPriceChanges,
  createAlert,
  getCardAlerts,
  getUserAlerts,
  dismissAlert,
  getAlertStats,
  createAlertsTable,
  DEFAULT_THRESHOLDS
}
