/**
 * Commission Service
 * Task 1204: Manages commission calculations and payouts
 */

import mysql from 'mysql2/promise';

class CommissionService {
  constructor() {
    this.pool = null;
    this.DEFAULT_COMMISSION_RATE = 8.0; // 8% default
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Calculate commission for a transaction
   */
  calculateCommission(saleAmount, commissionRate = this.DEFAULT_COMMISSION_RATE) {
    const commissionAmount = (saleAmount * commissionRate) / 100;
    return {
      saleAmount,
      commissionRate,
      commissionAmount: parseFloat(commissionAmount.toFixed(2)),
      netAmount: parseFloat((saleAmount - commissionAmount).toFixed(2))
    };
  }

  /**
   * Record a commission
   */
  async recordCommission(sellerId, transactionData) {
    try {
      const connection = await this.pool.getConnection();

      // Get commission rate for seller
      const [rates] = await connection.query(
        `SELECT commission_rate FROM commission_rates
         WHERE seller_id = ? AND is_active = TRUE AND effective_date <= CURDATE()
         ORDER BY effective_date DESC LIMIT 1`,
        [sellerId]
      );

      const commissionRate = rates.length > 0 ? rates[0].commission_rate : this.DEFAULT_COMMISSION_RATE;

      // Calculate commission
      const calculation = this.calculateCommission(transactionData.saleAmount, commissionRate);

      // Calculate fees
      const platformFee = (transactionData.saleAmount * 0.02); // 2% platform fee
      const paymentProcessingFee = (transactionData.saleAmount * 0.03); // 3% payment processing
      const totalFees = calculation.commissionAmount + platformFee + paymentProcessingFee;

      const [result] = await connection.query(
        `INSERT INTO commissions 
         (seller_id, transaction_id, listing_id, sale_amount, commission_rate, commission_amount, platform_fee, payment_processing_fee, total_fees, net_amount)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          sellerId,
          transactionData.transactionId,
          transactionData.listingId,
          transactionData.saleAmount,
          commissionRate,
          calculation.commissionAmount,
          platformFee,
          paymentProcessingFee,
          totalFees,
          calculation.netAmount - totalFees + calculation.commissionAmount
        ]
      );

      connection.release();

      return {
        commissionId: result.insertId,
        ...calculation,
        platformFee: parseFloat(platformFee.toFixed(2)),
        paymentProcessingFee: parseFloat(paymentProcessingFee.toFixed(2)),
        totalFees: parseFloat(totalFees.toFixed(2))
      };
    } catch (error) {
      console.error('Error recording commission:', error);
      throw error;
    }
  }

  /**
   * Get seller's commissions
   */
  async getSellerCommissions(sellerId, status = null, limit = 50, offset = 0) {
    try {
      const connection = await this.pool.getConnection();

      let query = `SELECT * FROM commissions WHERE seller_id = ?`;
      const params = [sellerId];

      if (status) {
        query += ` AND commission_status = ?`;
        params.push(status);
      }

      query += ` ORDER BY created_at DESC LIMIT ? OFFSET ?`;
      params.push(limit, offset);

      const [commissions] = await connection.query(query, params);

      connection.release();

      return commissions;
    } catch (error) {
      console.error('Error fetching seller commissions:', error);
      throw error;
    }
  }

  /**
   * Get commission details
   */
  async getCommissionDetails(commissionId) {
    try {
      const connection = await this.pool.getConnection();

      const [commissions] = await connection.query(
        `SELECT * FROM commissions WHERE id = ?`,
        [commissionId]
      );

      connection.release();

      return commissions.length > 0 ? commissions[0] : null;
    } catch (error) {
      console.error('Error fetching commission details:', error);
      throw error;
    }
  }

  /**
   * Update commission status
   */
  async updateCommissionStatus(commissionId, status, notes = null) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `UPDATE commissions SET commission_status = ?, notes = ? WHERE id = ?`,
        [status, notes, commissionId]
      );

      connection.release();

      return { success: result.affectedRows > 0 };
    } catch (error) {
      console.error('Error updating commission status:', error);
      throw error;
    }
  }

  /**
   * Calculate payout for period
   */
  async calculatePayout(sellerId, startDate, endDate) {
    try {
      const connection = await this.pool.getConnection();

      const [commissions] = await connection.query(
        `SELECT * FROM commissions
         WHERE seller_id = ? AND created_at >= ? AND created_at <= ? AND commission_status IN ('calculated', 'approved')`,
        [sellerId, startDate, endDate]
      );

      let totalSales = 0;
      let totalCommissions = 0;
      let totalFees = 0;

      for (const commission of commissions) {
        totalSales += commission.sale_amount;
        totalCommissions += commission.commission_amount;
        totalFees += commission.total_fees;
      }

      const netPayout = totalSales - totalCommissions - totalFees;

      connection.release();

      return {
        totalSales: parseFloat(totalSales.toFixed(2)),
        totalCommissions: parseFloat(totalCommissions.toFixed(2)),
        totalFees: parseFloat(totalFees.toFixed(2)),
        netPayout: parseFloat(netPayout.toFixed(2)),
        transactionCount: commissions.length
      };
    } catch (error) {
      console.error('Error calculating payout:', error);
      throw error;
    }
  }

  /**
   * Create payout record
   */
  async createPayout(sellerId, payoutData) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `INSERT INTO commission_payouts 
         (seller_id, payout_period_start, payout_period_end, total_sales, total_commissions, total_fees, net_payout, transaction_count)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          sellerId,
          payoutData.periodStart,
          payoutData.periodEnd,
          payoutData.totalSales,
          payoutData.totalCommissions,
          payoutData.totalFees,
          payoutData.netPayout,
          payoutData.transactionCount
        ]
      );

      connection.release();

      return { payoutId: result.insertId };
    } catch (error) {
      console.error('Error creating payout:', error);
      throw error;
    }
  }

  /**
   * Get payout history
   */
  async getPayoutHistory(sellerId, limit = 20) {
    try {
      const connection = await this.pool.getConnection();

      const [payouts] = await connection.query(
        `SELECT * FROM commission_payouts
         WHERE seller_id = ?
         ORDER BY payout_period_end DESC
         LIMIT ?`,
        [sellerId, limit]
      );

      connection.release();

      return payouts;
    } catch (error) {
      console.error('Error fetching payout history:', error);
      throw error;
    }
  }

  /**
   * Update payout status
   */
  async updatePayoutStatus(payoutId, status, payoutDate = null, payoutReference = null) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `UPDATE commission_payouts 
         SET payout_status = ?, payout_date = ?, payout_reference = ?
         WHERE id = ?`,
        [status, payoutDate, payoutReference, payoutId]
      );

      connection.release();

      return { success: result.affectedRows > 0 };
    } catch (error) {
      console.error('Error updating payout status:', error);
      throw error;
    }
  }

  /**
   * Set commission rate for seller
   */
  async setCommissionRate(sellerId, rate, rateType = 'standard', effectiveDate = null) {
    try {
      const connection = await this.pool.getConnection();

      const date = effectiveDate || new Date().toISOString().split('T')[0];

      // Deactivate previous rates
      await connection.query(
        `UPDATE commission_rates SET is_active = FALSE WHERE seller_id = ? AND rate_type = ?`,
        [sellerId, rateType]
      );

      // Insert new rate
      const [result] = await connection.query(
        `INSERT INTO commission_rates (seller_id, rate_type, commission_rate, effective_date, is_active)
         VALUES (?, ?, ?, ?, TRUE)`,
        [sellerId, rateType, rate, date]
      );

      connection.release();

      return { success: true, rateId: result.insertId };
    } catch (error) {
      console.error('Error setting commission rate:', error);
      throw error;
    }
  }

  /**
   * Get commission settings for seller
   */
  async getCommissionSettings(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [settings] = await connection.query(
        `SELECT * FROM commission_settings WHERE seller_id = ?`,
        [sellerId]
      );

      connection.release();

      return settings.length > 0 ? settings[0] : null;
    } catch (error) {
      console.error('Error fetching commission settings:', error);
      throw error;
    }
  }

  /**
   * Update commission settings
   */
  async updateCommissionSettings(sellerId, settings) {
    try {
      const connection = await this.pool.getConnection();

      const allowedFields = [
        'default_commission_rate',
        'auto_payout_enabled',
        'payout_frequency',
        'payout_method',
        'payout_account_details',
        'tax_id'
      ];

      const updateFields = [];
      const updateValues = [];

      for (const [key, value] of Object.entries(settings)) {
        if (allowedFields.includes(key)) {
          updateFields.push(`${key} = ?`);
          if (typeof value === 'object') {
            updateValues.push(JSON.stringify(value));
          } else {
            updateValues.push(value);
          }
        }
      }

      if (updateFields.length === 0) {
        connection.release();
        return { success: false };
      }

      updateValues.push(sellerId);

      const [result] = await connection.query(
        `UPDATE commission_settings SET ${updateFields.join(', ')} WHERE seller_id = ?`,
        updateValues
      );

      connection.release();

      return { success: result.affectedRows > 0 };
    } catch (error) {
      console.error('Error updating commission settings:', error);
      throw error;
    }
  }

  /**
   * File commission dispute
   */
  async fileDispute(commissionId, sellerId, reason, description) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `INSERT INTO commission_disputes (commission_id, seller_id, dispute_reason, dispute_description)
         VALUES (?, ?, ?, ?)`,
        [commissionId, sellerId, reason, description]
      );

      connection.release();

      return { disputeId: result.insertId };
    } catch (error) {
      console.error('Error filing dispute:', error);
      throw error;
    }
  }

  /**
   * Get seller disputes
   */
  async getSellerDisputes(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [disputes] = await connection.query(
        `SELECT * FROM commission_disputes WHERE seller_id = ? ORDER BY created_at DESC`,
        [sellerId]
      );

      connection.release();

      return disputes;
    } catch (error) {
      console.error('Error fetching disputes:', error);
      throw error;
    }
  }
}

export default CommissionService;
