/**
 * Deal Finder Service
 * Task 1215: Deal detection and alerts
 */

import mysql from 'mysql2/promise';

class DealFinderService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Find deals based on criteria
   */
  async findDeals(sellerId, criteria = {}) {
    try {
      const connection = await this.pool.getConnection();

      let query = `SELECT * FROM listings WHERE seller_id = ? AND status = 'active'`;
      const params = [sellerId];

      if (criteria.maxPrice) {
        query += ` AND current_price <= ?`;
        params.push(criteria.maxPrice);
      }

      if (criteria.minGrade) {
        query += ` AND grade >= ?`;
        params.push(criteria.minGrade);
      }

      if (criteria.playerName) {
        query += ` AND player_name LIKE ?`;
        params.push(`%${criteria.playerName}%`);
      }

      const [deals] = await connection.query(query, params);

      connection.release();

      return deals;
    } catch (error) {
      console.error('Error finding deals:', error);
      throw error;
    }
  }

  /**
   * Create deal alert
   */
  async createAlert(sellerId, alertConfig) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `INSERT INTO deal_alerts (seller_id, alert_name, criteria, is_active)
         VALUES (?, ?, ?, 1)`,
        [sellerId, alertConfig.name, JSON.stringify(alertConfig.criteria)]
      );

      connection.release();

      return {
        alertId: result.insertId,
        ...alertConfig
      };
    } catch (error) {
      console.error('Error creating alert:', error);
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
        `SELECT * FROM deal_alerts WHERE seller_id = ? ORDER BY created_at DESC`,
        [sellerId]
      );

      connection.release();

      return alerts.map(a => ({
        ...a,
        criteria: JSON.parse(a.criteria)
      }));
    } catch (error) {
      console.error('Error fetching alerts:', error);
      throw error;
    }
  }

  /**
   * Send alert notification
   */
  async sendAlert(alertId, dealData) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `INSERT INTO alert_notifications (alert_id, deal_data, sent_at)
         VALUES (?, ?, NOW())`,
        [alertId, JSON.stringify(dealData)]
      );

      connection.release();

      return {
        notificationId: result.insertId,
        alertId,
        dealData
      };
    } catch (error) {
      console.error('Error sending alert:', error);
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
        `SELECT * FROM alert_notifications 
         WHERE alert_id = ? 
         ORDER BY sent_at DESC 
         LIMIT ?`,
        [alertId, limit]
      );

      connection.release();

      return history.map(h => ({
        ...h,
        deal_data: JSON.parse(h.deal_data)
      }));
    } catch (error) {
      console.error('Error fetching alert history:', error);
      throw error;
    }
  }
}

export default DealFinderService;
