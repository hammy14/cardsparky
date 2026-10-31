/**
 * Grading Limit Service
 * Task 1210: Manages AI grading limits and tracking for premium users
 */

import mysql from 'mysql2/promise';

class GradingLimitService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Get grading limits for subscription plan
   */
  async getGradingLimits(planId) {
    try {
      const connection = await this.pool.getConnection();

      const [limits] = await connection.query(
        `SELECT * FROM grading_limits WHERE plan_id = ?`,
        [planId]
      );

      connection.release();

      return limits.length > 0 ? limits[0] : null;
    } catch (error) {
      console.error('Error fetching grading limits:', error);
      throw error;
    }
  }

  /**
   * Get seller's current grading usage
   */
  async getCurrentGradingUsage(sellerId) {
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

      // Get grading limits for plan
      const [limits] = await connection.query(
        `SELECT * FROM grading_limits WHERE plan_id = ?`,
        [subscription.plan_id]
      );

      if (limits.length === 0) {
        connection.release();
        return null;
      }

      const limit = limits[0];

      // Get current month's grading count
      const [usage] = await connection.query(
        `SELECT COUNT(*) as grading_count FROM ai_gradings 
         WHERE seller_id = ? AND MONTH(grading_date) = MONTH(NOW()) AND YEAR(grading_date) = YEAR(NOW())`,
        [sellerId]
      );

      connection.release();

      return {
        sellerId,
        planId: subscription.plan_id,
        monthlyLimit: limit.monthly_limit,
        currentUsage: usage[0].grading_count,
        remaining: Math.max(0, limit.monthly_limit - usage[0].grading_count),
        canGrade: usage[0].grading_count < limit.monthly_limit,
        resetDate: this.getNextResetDate()
      };
    } catch (error) {
      console.error('Error fetching current grading usage:', error);
      throw error;
    }
  }

  /**
   * Track AI grading
   */
  async trackGrading(sellerId, cardId, gradingData) {
    try {
      const connection = await this.pool.getConnection();

      // Check if grading is allowed
      const usage = await this.getCurrentGradingUsage(sellerId);
      
      if (!usage || !usage.canGrade) {
        connection.release();
        throw new Error('Monthly grading limit reached');
      }

      // Record grading
      const [result] = await connection.query(
        `INSERT INTO ai_gradings (seller_id, card_id, grading_data, grading_date, status, confidence_score)
         VALUES (?, ?, ?, NOW(), 'completed', ?)`,
        [sellerId, cardId, JSON.stringify(gradingData), gradingData.confidenceScore || 0]
      );

      connection.release();

      return {
        gradingId: result.insertId,
        sellerId,
        cardId,
        timestamp: new Date(),
        remaining: usage.remaining - 1,
        grade: gradingData.estimatedGrade
      };
    } catch (error) {
      console.error('Error tracking grading:', error);
      throw error;
    }
  }

  /**
   * Get grading history
   */
  async getGradingHistory(sellerId, limit = 50) {
    try {
      const connection = await this.pool.getConnection();

      const [gradings] = await connection.query(
        `SELECT * FROM ai_gradings 
         WHERE seller_id = ? 
         ORDER BY grading_date DESC 
         LIMIT ?`,
        [sellerId, limit]
      );

      connection.release();

      return gradings;
    } catch (error) {
      console.error('Error fetching grading history:', error);
      throw error;
    }
  }

  /**
   * Get grading statistics
   */
  async getGradingStatistics(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      // Total gradings
      const [totalGradings] = await connection.query(
        `SELECT COUNT(*) as total FROM ai_gradings WHERE seller_id = ?`,
        [sellerId]
      );

      // This month's gradings
      const [monthlyGradings] = await connection.query(
        `SELECT COUNT(*) as total FROM ai_gradings 
         WHERE seller_id = ? AND MONTH(grading_date) = MONTH(NOW()) AND YEAR(grading_date) = YEAR(NOW())`,
        [sellerId]
      );

      // Average confidence score
      const [avgConfidence] = await connection.query(
        `SELECT AVG(confidence_score) as avg_confidence FROM ai_gradings WHERE seller_id = ?`,
        [sellerId]
      );

      // Grade distribution
      const [gradeDistribution] = await connection.query(
        `SELECT 
          JSON_EXTRACT(grading_data, '$.estimatedGrade') as grade,
          COUNT(*) as count
         FROM ai_gradings 
         WHERE seller_id = ?
         GROUP BY grade
         ORDER BY grade DESC`,
        [sellerId]
      );

      connection.release();

      return {
        totalGradings: totalGradings[0].total,
        monthlyGradings: monthlyGradings[0].total,
        averageConfidence: avgConfidence[0].avg_confidence || 0,
        gradeDistribution: gradeDistribution
      };
    } catch (error) {
      console.error('Error fetching grading statistics:', error);
      throw error;
    }
  }

  /**
   * Handle overage gradings
   */
  async handleOverageGrading(sellerId, cardId, gradingData) {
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
        `SELECT * FROM grading_overage_pricing WHERE plan_id = ?`,
        [subscription.plan_id]
      );

      if (pricing.length === 0) {
        connection.release();
        throw new Error('Overage pricing not configured');
      }

      const overagePrice = pricing[0].price_per_grading;

      // Record overage grading
      const [result] = await connection.query(
        `INSERT INTO ai_gradings (seller_id, card_id, grading_data, grading_date, status, is_overage, overage_cost, confidence_score)
         VALUES (?, ?, ?, NOW(), 'completed', 1, ?, ?)`,
        [sellerId, cardId, JSON.stringify(gradingData), overagePrice, gradingData.confidenceScore || 0]
      );

      // Add charge to seller's account
      await connection.query(
        `INSERT INTO grading_overage_charges (seller_id, grading_id, amount, status)
         VALUES (?, ?, ?, 'pending')`,
        [sellerId, result.insertId, overagePrice]
      );

      connection.release();

      return {
        gradingId: result.insertId,
        isOverage: true,
        overageCharge: overagePrice,
        grade: gradingData.estimatedGrade,
        message: `Overage grading recorded. Charge: $${overagePrice.toFixed(2)}`
      };
    } catch (error) {
      console.error('Error handling overage grading:', error);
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
        `SELECT * FROM grading_overage_charges 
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
   * Get grading accuracy metrics
   */
  async getGradingAccuracy(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      // Get gradings with high confidence
      const [highConfidence] = await connection.query(
        `SELECT COUNT(*) as count FROM ai_gradings 
         WHERE seller_id = ? AND confidence_score >= 0.8`,
        [sellerId]
      );

      // Get gradings with medium confidence
      const [mediumConfidence] = await connection.query(
        `SELECT COUNT(*) as count FROM ai_gradings 
         WHERE seller_id = ? AND confidence_score >= 0.6 AND confidence_score < 0.8`,
        [sellerId]
      );

      // Get gradings with low confidence
      const [lowConfidence] = await connection.query(
        `SELECT COUNT(*) as count FROM ai_gradings 
         WHERE seller_id = ? AND confidence_score < 0.6`,
        [sellerId]
      );

      connection.release();

      const total = highConfidence[0].count + mediumConfidence[0].count + lowConfidence[0].count;

      return {
        highConfidence: {
          count: highConfidence[0].count,
          percentage: total > 0 ? ((highConfidence[0].count / total) * 100).toFixed(1) : 0
        },
        mediumConfidence: {
          count: mediumConfidence[0].count,
          percentage: total > 0 ? ((mediumConfidence[0].count / total) * 100).toFixed(1) : 0
        },
        lowConfidence: {
          count: lowConfidence[0].count,
          percentage: total > 0 ? ((lowConfidence[0].count / total) * 100).toFixed(1) : 0
        },
        total
      };
    } catch (error) {
      console.error('Error fetching grading accuracy:', error);
      throw error;
    }
  }
}

export default GradingLimitService;
