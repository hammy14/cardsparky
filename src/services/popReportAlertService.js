/**
 * Population Report Alert Service
 * Task 1226: Population report alerts
 */

import mysql from 'mysql2/promise';

class PopReportAlertService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Create population report alert
   */
  async createAlert(sellerId, alertConfig) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `INSERT INTO pop_report_alerts (seller_id, alert_name, card_name, card_year, graders, alert_type, threshold, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
        [
          sellerId,
          alertConfig.name,
          alertConfig.cardName,
          alertConfig.cardYear,
          JSON.stringify(alertConfig.graders || ['PSA', 'BGS', 'SGC', 'CGC']),
          alertConfig.alertType, // 'population_change', 'scarcity_change', 'price_change'
          alertConfig.threshold
        ]
      );

      connection.release();

      return {
        alertId: result.insertId,
        ...alertConfig
      };
    } catch (error) {
      console.error('Error creating pop report alert:', error);
      throw error;
    }
  }

  /**
   * Get seller alerts
   */
  async getAlerts(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [alerts] = await connection.query(
        `SELECT * FROM pop_report_alerts WHERE seller_id = ? ORDER BY created_at DESC`,
        [sellerId]
      );

      connection.release();

      return alerts.map(a => ({
        ...a,
        graders: JSON.parse(a.graders)
      }));
    } catch (error) {
      console.error('Error fetching alerts:', error);
      throw error;
    }
  }

  /**
   * Check population changes and trigger alerts
   */
  async checkPopulationChanges(cardName, cardYear) {
    try {
      const connection = await this.pool.getConnection();

      // Get all active alerts for this card
      const [alerts] = await connection.query(
        `SELECT * FROM pop_report_alerts 
         WHERE card_name = ? AND card_year = ? AND is_active = 1`,
        [cardName, cardYear]
      );

      const triggeredAlerts = [];

      for (const alert of alerts) {
        const graders = JSON.parse(alert.graders);

        // Check each grader for population changes
        for (const grader of graders) {
          const [currentPop] = await connection.query(
            `SELECT SUM(total_graded) as total FROM ${grader.toLowerCase()}_population 
             WHERE card_name = ? AND card_year = ?`,
            [cardName, cardYear]
          );

          const [previousPop] = await connection.query(
            `SELECT SUM(total_graded) as total FROM pop_report_history 
             WHERE card_name = ? AND card_year = ? AND grader = ? 
             ORDER BY checked_at DESC LIMIT 1`,
            [cardName, cardYear, grader]
          );

          const currentTotal = currentPop[0].total || 0;
          const previousTotal = previousPop[0]?.total || 0;
          const change = currentTotal - previousTotal;
          const changePercent = previousTotal > 0 ? (change / previousTotal * 100) : 0;

          // Check if alert threshold is met
          if (Math.abs(changePercent) >= alert.threshold) {
            triggeredAlerts.push({
              alertId: alert.id,
              sellerId: alert.seller_id,
              grader,
              change,
              changePercent,
              currentTotal,
              previousTotal
            });

            // Record alert trigger
            await connection.query(
              `INSERT INTO pop_alert_triggers (alert_id, grader, change_percent, triggered_at)
               VALUES (?, ?, ?, NOW())`,
              [alert.id, grader, changePercent]
            );
          }
        }
      }

      connection.release();

      return triggeredAlerts;
    } catch (error) {
      console.error('Error checking population changes:', error);
      throw error;
    }
  }

  /**
   * Get alert history
   */
  async getAlertHistory(alertId, limit = 50) {
    try {
      const connection = await this.pool.getConnection();

      const [history] = await connection.query(
        `SELECT * FROM pop_alert_triggers 
         WHERE alert_id = ? 
         ORDER BY triggered_at DESC 
         LIMIT ?`,
        [alertId, limit]
      );

      connection.release();

      return history;
    } catch (error) {
      console.error('Error fetching alert history:', error);
      throw error;
    }
  }

  /**
   * Disable alert
   */
  async disableAlert(alertId) {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `UPDATE pop_report_alerts SET is_active = 0 WHERE id = ?`,
        [alertId]
      );

      connection.release();

      return { success: true };
    } catch (error) {
      console.error('Error disabling alert:', error);
      throw error;
    }
  }
}

export default PopReportAlertService;
