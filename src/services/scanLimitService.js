/**
 * Scan Limit Service
 * Task 1209: Manages card scan limits and tracking for premium users
 */

import mysql from 'mysql2/promise';

class ScanLimitService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Get scan limits for subscription plan
   */
  async getScanLimits(planId) {
    try {
      const connection = await this.pool.getConnection();

      const [limits] = await connection.query(
        `SELECT * FROM scan_limits WHERE plan_id = ?`,
        [planId]
      );

      connection.release();

      return limits.length > 0 ? limits[0] : null;
    } catch (error) {
      console.error('Error fetching scan limits:', error);
      throw error;
    }
  }

  /**
   * Get seller's current scan usage
   */
  async getCurrentScanUsage(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      // Get seller's subscription
      const [subscriptions] = await connection.query(
        `SELECT ss.*, sp.id as plan_id FROM seller_subscriptions ss
         JOIN subscription_plans sp ON ss.plan_id = sp.id
         WHERE ss.seller_id = ? AND ss.subscription_status = 'active'`,
        [sellerId]
      );

      if (subscriptions.length === 0) {
        connection.release();
        return null;
      }

      const subscription = subscriptions[0];

      // Get scan limits for plan
      const [limits] = await connection.query(
        `SELECT * FROM scan_limits WHERE plan_id = ?`,
        [subscription.plan_id]
      );

      if (limits.length === 0) {
        connection.release();
        return null;
      }

      const limit = limits[0];

      // Get current month's scan count
      const [usage] = await connection.query(
        `SELECT COUNT(*) as scan_count FROM card_scans 
         WHERE seller_id = ? AND MONTH(scan_date) = MONTH(NOW()) AND YEAR(scan_date) = YEAR(NOW())`,
        [sellerId]
      );

      connection.release();

      return {
        sellerId,
        planId: subscription.plan_id,
        monthlyLimit: limit.monthly_limit,
        currentUsage: usage[0].scan_count,
        remaining: Math.max(0, limit.monthly_limit - usage[0].scan_count),
        canScan: usage[0].scan_count < limit.monthly_limit,
        resetDate: this.getNextResetDate()
      };
    } catch (error) {
      console.error('Error fetching current scan usage:', error);
      throw error;
    }
  }

  /**
   * Track card scan
   */
  async trackScan(sellerId, cardData) {
    try {
      const connection = await this.pool.getConnection();

      // Check if scan is allowed
      const usage = await this.getCurrentScanUsage(sellerId);
      
      if (!usage || !usage.canScan) {
        connection.release();
        throw new Error('Monthly scan limit reached');
      }

      // Record scan
      const [result] = await connection.query(
        `INSERT INTO card_scans (seller_id, card_data, scan_date, status)
         VALUES (?, ?, NOW(), 'completed')`,
        [sellerId, JSON.stringify(cardData)]
      );

      connection.release();

      return {
        scanId: result.insertId,
        sellerId,
        timestamp: new Date(),
        remaining: usage.remaining - 1
      };
    } catch (error) {
      console.error('Error tracking scan:', error);
      throw error;
    }
  }

  /**
   * Get scan history
   */
  async getScanHistory(sellerId, limit = 50) {
    try {
      const connection = await this.pool.getConnection();

      const [scans] = await connection.query(
        `SELECT * FROM card_scans 
         WHERE seller_id = ? 
         ORDER BY scan_date DESC 
         LIMIT ?`,
        [sellerId, limit]
      );

      connection.release();

      return scans;
    } catch (error) {
      console.error('Error fetching scan history:', error);
      throw error;
    }
  }

  /**
   * Get scan statistics
   */
  async getScanStatistics(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      // Total scans
      const [totalScans] = await connection.query(
        `SELECT COUNT(*) as total FROM card_scans WHERE seller_id = ?`,
        [sellerId]
      );

      // This month's scans
      const [monthlyScans] = await connection.query(
        `SELECT COUNT(*) as total FROM card_scans 
         WHERE seller_id = ? AND MONTH(scan_date) = MONTH(NOW()) AND YEAR(scan_date) = YEAR(NOW())`,
        [sellerId]
      );

      // This week's scans
      const [weeklyScans] = await connection.query(
        `SELECT COUNT(*) as total FROM card_scans 
         WHERE seller_id = ? AND WEEK(scan_date) = WEEK(NOW()) AND YEAR(scan_date) = YEAR(NOW())`,
        [sellerId]
      );

      // Today's scans
      const [dailyScans] = await connection.query(
        `SELECT COUNT(*) as total FROM card_scans 
         WHERE seller_id = ? AND DATE(scan_date) = CURDATE()`,
        [sellerId]
      );

      connection.release();

      return {
        totalScans: totalScans[0].total,
        monthlyScans: monthlyScans[0].total,
        weeklyScans: weeklyScans[0].total,
        dailyScans: dailyScans[0].total
      };
    } catch (error) {
      console.error('Error fetching scan statistics:', error);
      throw error;
    }
  }

  /**
   * Handle overage scans
   */
  async handleOverageScan(sellerId, cardData) {
    try {
      const connection = await this.pool.getConnection();

      // Get seller's subscription
      const [subscriptions] = await connection.query(
        `SELECT ss.*, sp.id as plan_id FROM seller_subscriptions ss
         JOIN subscription_plans sp ON ss.plan_id = sp.id
         WHERE ss.seller_id = ? AND ss.subscription_status = 'active'`,
        [sellerId]
      );

      if (subscriptions.length === 0) {
        connection.release();
        throw new Error('No active subscription');
      }

      const subscription = subscriptions[0];

      // Get overage pricing
      const [pricing] = await connection.query(
        `SELECT * FROM overage_pricing WHERE plan_id = ?`,
        [subscription.plan_id]
      );

      if (pricing.length === 0) {
        connection.release();
        throw new Error('Overage pricing not configured');
      }

      const overagePrice = pricing[0].price_per_scan;

      // Record overage scan
      const [result] = await connection.query(
        `INSERT INTO card_scans (seller_id, card_data, scan_date, status, is_overage, overage_cost)
         VALUES (?, ?, NOW(), 'completed', 1, ?)`,
        [sellerId, JSON.stringify(cardData), overagePrice]
      );

      // Add charge to seller's account
      await connection.query(
        `INSERT INTO overage_charges (seller_id, scan_id, amount, status)
         VALUES (?, ?, ?, 'pending')`,
        [sellerId, result.insertId, overagePrice]
      );

      connection.release();

      return {
        scanId: result.insertId,
        isOverage: true,
        overageCharge: overagePrice,
        message: `Overage scan recorded. Charge: $${overagePrice.toFixed(2)}`
      };
    } catch (error) {
      console.error('Error handling overage scan:', error);
      throw error;
    }
  }

  /**
   * Get overage charges
   */
  async getOverageCharges(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [charges] = await connection.query(
        `SELECT * FROM overage_charges 
         WHERE seller_id = ? 
         ORDER BY created_at DESC`,
        [sellerId]
      );

      connection.release();

      return charges;
    } catch (error) {
      console.error('Error fetching overage charges:', error);
      throw error;
    }
  }

  /**
   * Get next reset date
   */
  getNextResetDate() {
    const today = new Date();
    const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);
    return nextMonth;
  }

  /**
   * Reset monthly scans (called by cron job)
   */
  async resetMonthlyScanCounts() {
    try {
      const connection = await this.pool.getConnection();

      // This would be called by a cron job on the first of each month
      // No action needed - counts are calculated dynamically based on scan_date

      connection.release();

      return { success: true };
    } catch (error) {
      console.error('Error resetting scan counts:', error);
      throw error;
    }
  }
}

export default ScanLimitService;
