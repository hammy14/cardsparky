/**
 * Affiliate Program Service
 * Task 1327: Build Comprehensive Affiliate Program
 */

import mysql from 'mysql2/promise';
import crypto from 'crypto';

class AffiliateService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Create affiliate account
   */
  async createAffiliateAccount(userId, affiliateData) {
    try {
      const connection = await this.pool.getConnection();

      const affiliateCode = this.generateAffiliateCode();

      const [result] = await connection.query(
        `INSERT INTO affiliate_accounts (user_id, affiliate_code, commission_rate, status, created_at)
         VALUES (?, ?, ?, 'active', NOW())`,
        [userId, affiliateCode, affiliateData.commissionRate || 10]
      );

      connection.release();

      return {
        affiliateId: result.insertId,
        affiliateCode,
        commissionRate: affiliateData.commissionRate || 10
      };
    } catch (error) {
      console.error('Error creating affiliate account:', error);
      throw error;
    }
  }

  /**
   * Generate unique affiliate code
   */
  generateAffiliateCode() {
    return 'AFF_' + crypto.randomBytes(8).toString('hex').toUpperCase();
  }

  /**
   * Track affiliate click
   */
  async trackClick(affiliateCode, sourceUrl = null) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `INSERT INTO affiliate_clicks (affiliate_code, source_url, clicked_at)
         VALUES (?, ?, NOW())`,
        [affiliateCode, sourceUrl]
      );

      connection.release();

      return { clickId: result.insertId };
    } catch (error) {
      console.error('Error tracking click:', error);
      throw error;
    }
  }

  /**
   * Track affiliate sale
   */
  async trackSale(affiliateCode, saleAmount, orderId) {
    try {
      const connection = await this.pool.getConnection();

      // Get affiliate commission rate
      const [affiliate] = await connection.query(
        `SELECT commission_rate FROM affiliate_accounts WHERE affiliate_code = ?`,
        [affiliateCode]
      );

      if (affiliate.length === 0) {
        connection.release();
        throw new Error('Affiliate not found');
      }

      const commissionRate = affiliate[0].commission_rate;
      const commissionAmount = saleAmount * (commissionRate / 100);

      const [result] = await connection.query(
        `INSERT INTO affiliate_sales (affiliate_code, order_id, sale_amount, commission_amount, status, created_at)
         VALUES (?, ?, ?, ?, 'pending', NOW())`,
        [affiliateCode, orderId, saleAmount, commissionAmount]
      );

      connection.release();

      return {
        saleId: result.insertId,
        commissionAmount,
        status: 'pending'
      };
    } catch (error) {
      console.error('Error tracking sale:', error);
      throw error;
    }
  }

  /**
   * Get affiliate dashboard
   */
  async getAffiliateDashboard(affiliateCode) {
    try {
      const connection = await this.pool.getConnection();

      // Get account info
      const [account] = await connection.query(
        `SELECT * FROM affiliate_accounts WHERE affiliate_code = ?`,
        [affiliateCode]
      );

      if (account.length === 0) {
        connection.release();
        return null;
      }

      // Get statistics
      const [stats] = await connection.query(
        `SELECT 
          COUNT(DISTINCT click_id) as total_clicks,
          COUNT(DISTINCT order_id) as total_sales,
          SUM(sale_amount) as total_sales_amount,
          SUM(commission_amount) as total_commission,
          COUNT(CASE WHEN status = 'paid' THEN 1 END) as paid_commissions,
          COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_commissions
         FROM affiliate_sales WHERE affiliate_code = ?`,
        [affiliateCode]
      );

      // Get recent sales
      const [recentSales] = await connection.query(
        `SELECT * FROM affiliate_sales WHERE affiliate_code = ? ORDER BY created_at DESC LIMIT 10`,
        [affiliateCode]
      );

      connection.release();

      return {
        account: account[0],
        statistics: stats[0],
        recentSales
      };
    } catch (error) {
      console.error('Error fetching affiliate dashboard:', error);
      throw error;
    }
  }

  /**
   * Process affiliate payout
   */
  async processAffiliatePayouts(affiliateCode, payoutAmount) {
    try {
      const connection = await this.pool.getConnection();

      // Get pending commissions
      const [pending] = await connection.query(
        `SELECT SUM(commission_amount) as total FROM affiliate_sales 
         WHERE affiliate_code = ? AND status = 'pending'`,
        [affiliateCode]
      );

      const totalPending = pending[0].total || 0;

      if (payoutAmount > totalPending) {
        connection.release();
        throw new Error('Payout amount exceeds pending commissions');
      }

      // Create payout record
      const [result] = await connection.query(
        `INSERT INTO affiliate_payouts (affiliate_code, payout_amount, status, created_at)
         VALUES (?, ?, 'processed', NOW())`,
        [affiliateCode, payoutAmount]
      );

      // Update sales status
      await connection.query(
        `UPDATE affiliate_sales SET status = 'paid' WHERE affiliate_code = ? AND status = 'pending' LIMIT ?`,
        [affiliateCode, Math.ceil(payoutAmount / 10)] // Simplified - in production, calculate properly
      );

      connection.release();

      return {
        payoutId: result.insertId,
        payoutAmount,
        status: 'processed'
      };
    } catch (error) {
      console.error('Error processing payout:', error);
      throw error;
    }
  }

  /**
   * Get affiliate performance
   */
  async getAffiliatePerformance(affiliateCode) {
    try {
      const connection = await this.pool.getConnection();

      const [performance] = await connection.query(
        `SELECT 
          COUNT(DISTINCT click_id) as total_clicks,
          COUNT(DISTINCT order_id) as total_conversions,
          (COUNT(DISTINCT order_id) / COUNT(DISTINCT click_id) * 100) as conversion_rate,
          AVG(sale_amount) as avg_order_value,
          SUM(commission_amount) as total_earned
         FROM affiliate_sales WHERE affiliate_code = ?`,
        [affiliateCode]
      );

      connection.release();

      return performance[0];
    } catch (error) {
      console.error('Error fetching affiliate performance:', error);
      throw error;
    }
  }
}

export default AffiliateService;
