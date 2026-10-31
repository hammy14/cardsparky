/**
 * Refund Policy Service
 * Task 1235: Refund policy implementation
 */

import mysql from 'mysql2/promise';

class RefundPolicyService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Get refund policy
   */
  async getRefundPolicy(sellerId = null) {
    try {
      const connection = await this.pool.getConnection();

      let query = 'SELECT * FROM refund_policies WHERE is_active = 1';
      const params = [];

      if (sellerId) {
        query += ' AND seller_id = ?';
        params.push(sellerId);
      } else {
        query += ' AND seller_id IS NULL'; // Default policy
      }

      const [policies] = await connection.query(query, params);

      connection.release();

      return policies.length > 0 ? policies[0] : null;
    } catch (error) {
      console.error('Error fetching refund policy:', error);
      throw error;
    }
  }

  /**
   * Create refund policy
   */
  async createRefundPolicy(sellerId, policyData) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `INSERT INTO refund_policies (seller_id, policy_name, return_window_days, restocking_fee_percent, conditions, is_active)
         VALUES (?, ?, ?, ?, ?, 1)`,
        [
          sellerId,
          policyData.policyName,
          policyData.returnWindowDays,
          policyData.restockingFeePercent || 0,
          JSON.stringify(policyData.conditions || [])
        ]
      );

      connection.release();

      return {
        policyId: result.insertId,
        ...policyData
      };
    } catch (error) {
      console.error('Error creating refund policy:', error);
      throw error;
    }
  }

  /**
   * Check if refund is eligible
   */
  async checkRefundEligibility(orderId) {
    try {
      const connection = await this.pool.getConnection();

      // Get order details
      const [orders] = await connection.query(
        `SELECT * FROM orders WHERE id = ?`,
        [orderId]
      );

      if (orders.length === 0) {
        connection.release();
        return { eligible: false, reason: 'Order not found' };
      }

      const order = orders[0];

      // Get seller's refund policy
      const [policies] = await connection.query(
        `SELECT * FROM refund_policies WHERE seller_id = ? AND is_active = 1`,
        [order.seller_id]
      );

      const policy = policies.length > 0 ? policies[0] : null;

      if (!policy) {
        connection.release();
        return { eligible: false, reason: 'No refund policy found' };
      }

      // Check return window
      const orderDate = new Date(order.created_at);
      const currentDate = new Date();
      const daysSinceOrder = Math.floor((currentDate - orderDate) / (1000 * 60 * 60 * 24));

      if (daysSinceOrder > policy.return_window_days) {
        connection.release();
        return {
          eligible: false,
          reason: `Return window expired (${policy.return_window_days} days)`
        };
      }

      // Check order status
      if (!['delivered', 'received'].includes(order.status)) {
        connection.release();
        return {
          eligible: false,
          reason: `Order status must be delivered or received (current: ${order.status})`
        };
      }

      connection.release();

      // Calculate refund amount
      const refundAmount = order.total_price * (1 - (policy.restocking_fee_percent / 100));

      return {
        eligible: true,
        refundAmount,
        restockingFee: order.total_price * (policy.restocking_fee_percent / 100),
        daysRemaining: policy.return_window_days - daysSinceOrder,
        policy: {
          returnWindowDays: policy.return_window_days,
          restockingFeePercent: policy.restocking_fee_percent
        }
      };
    } catch (error) {
      console.error('Error checking refund eligibility:', error);
      throw error;
    }
  }

  /**
   * Process refund
   */
  async processRefund(orderId, reason = '') {
    try {
      const connection = await this.pool.getConnection();

      // Check eligibility
      const eligibility = await this.checkRefundEligibility(orderId);

      if (!eligibility.eligible) {
        connection.release();
        return { success: false, reason: eligibility.reason };
      }

      // Create refund record
      const [result] = await connection.query(
        `INSERT INTO refunds (order_id, refund_amount, reason, status, created_at)
         VALUES (?, ?, ?, 'pending', NOW())`,
        [orderId, eligibility.refundAmount, reason]
      );

      // Update order status
      await connection.query(
        `UPDATE orders SET status = 'refunded' WHERE id = ?`,
        [orderId]
      );

      connection.release();

      return {
        success: true,
        refundId: result.insertId,
        refundAmount: eligibility.refundAmount,
        status: 'pending'
      };
    } catch (error) {
      console.error('Error processing refund:', error);
      throw error;
    }
  }

  /**
   * Get refund status
   */
  async getRefundStatus(refundId) {
    try {
      const connection = await this.pool.getConnection();

      const [refunds] = await connection.query(
        `SELECT * FROM refunds WHERE id = ?`,
        [refundId]
      );

      connection.release();

      if (refunds.length === 0) {
        return null;
      }

      return refunds[0];
    } catch (error) {
      console.error('Error fetching refund status:', error);
      throw error;
    }
  }

  /**
   * Get refund history
   */
  async getRefundHistory(sellerId, limit = 50) {
    try {
      const connection = await this.pool.getConnection();

      const [refunds] = await connection.query(
        `SELECT r.* FROM refunds r
         JOIN orders o ON r.order_id = o.id
         WHERE o.seller_id = ?
         ORDER BY r.created_at DESC
         LIMIT ?`,
        [sellerId, limit]
      );

      connection.release();

      return refunds;
    } catch (error) {
      console.error('Error fetching refund history:', error);
      throw error;
    }
  }
}

export default RefundPolicyService;
