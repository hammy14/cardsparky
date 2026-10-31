/**
 * Subscription Service
 * Task 1205: Manages premium subscription plans and billing
 */

import mysql from 'mysql2/promise';

class SubscriptionService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Get all subscription plans
   */
  async getSubscriptionPlans(activeOnly = true) {
    try {
      const connection = await this.pool.getConnection();

      let query = `SELECT * FROM subscription_plans`;
      const params = [];

      if (activeOnly) {
        query += ` WHERE is_active = TRUE`;
      }

      query += ` ORDER BY FIELD(plan_type, 'free', 'basic', 'professional', 'enterprise')`;

      const [plans] = await connection.query(query, params);

      connection.release();

      return plans;
    } catch (error) {
      console.error('Error fetching subscription plans:', error);
      throw error;
    }
  }

  /**
   * Get plan details
   */
  async getPlanDetails(planId) {
    try {
      const connection = await this.pool.getConnection();

      const [plans] = await connection.query(
        `SELECT * FROM subscription_plans WHERE id = ?`,
        [planId]
      );

      if (plans.length === 0) {
        connection.release();
        return null;
      }

      const plan = plans[0];

      // Get plan features
      const [features] = await connection.query(
        `SELECT * FROM subscription_features WHERE plan_id = ?`,
        [planId]
      );

      connection.release();

      return {
        ...plan,
        features: features.map(f => ({
          name: f.feature_name,
          description: f.feature_description,
          limit: f.feature_limit,
          included: f.is_included
        }))
      };
    } catch (error) {
      console.error('Error fetching plan details:', error);
      throw error;
    }
  }

  /**
   * Get seller's current subscription
   */
  async getSellerSubscription(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [subscriptions] = await connection.query(
        `SELECT ss.*, sp.* FROM seller_subscriptions ss
         JOIN subscription_plans sp ON ss.plan_id = sp.id
         WHERE ss.seller_id = ? AND ss.subscription_status IN ('active', 'pending')
         ORDER BY ss.created_at DESC LIMIT 1`,
        [sellerId]
      );

      connection.release();

      return subscriptions.length > 0 ? subscriptions[0] : null;
    } catch (error) {
      console.error('Error fetching seller subscription:', error);
      throw error;
    }
  }

  /**
   * Subscribe seller to plan
   */
  async subscribeToPlan(sellerId, planId, billingCycle = 'monthly') {
    try {
      const connection = await this.pool.getConnection();

      // Get plan details
      const [plans] = await connection.query(
        `SELECT * FROM subscription_plans WHERE id = ?`,
        [planId]
      );

      if (plans.length === 0) {
        connection.release();
        throw new Error('Plan not found');
      }

      const plan = plans[0];
      const startDate = new Date().toISOString().split('T')[0];
      const endDate = new Date();
      
      if (billingCycle === 'monthly') {
        endDate.setMonth(endDate.getMonth() + 1);
      } else {
        endDate.setFullYear(endDate.getFullYear() + 1);
      }

      const [result] = await connection.query(
        `INSERT INTO seller_subscriptions 
         (seller_id, plan_id, subscription_status, subscription_start_date, subscription_end_date, billing_cycle, next_billing_date)
         VALUES (?, ?, 'pending', ?, ?, ?, ?)`,
        [
          sellerId,
          planId,
          startDate,
          endDate.toISOString().split('T')[0],
          billingCycle,
          endDate.toISOString().split('T')[0]
        ]
      );

      connection.release();

      return {
        subscriptionId: result.insertId,
        planName: plan.plan_name,
        price: billingCycle === 'monthly' ? plan.monthly_price : plan.annual_price
      };
    } catch (error) {
      console.error('Error subscribing to plan:', error);
      throw error;
    }
  }

  /**
   * Update subscription status
   */
  async updateSubscriptionStatus(subscriptionId, status) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `UPDATE seller_subscriptions SET subscription_status = ? WHERE id = ?`,
        [status, subscriptionId]
      );

      connection.release();

      return { success: result.affectedRows > 0 };
    } catch (error) {
      console.error('Error updating subscription status:', error);
      throw error;
    }
  }

  /**
   * Cancel subscription
   */
  async cancelSubscription(subscriptionId, reason = null) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `UPDATE seller_subscriptions 
         SET subscription_status = 'cancelled', cancellation_date = NOW(), cancellation_reason = ?
         WHERE id = ?`,
        [reason, subscriptionId]
      );

      connection.release();

      return { success: result.affectedRows > 0 };
    } catch (error) {
      console.error('Error cancelling subscription:', error);
      throw error;
    }
  }

  /**
   * Record subscription payment
   */
  async recordPayment(subscriptionId, sellerId, amount, paymentMethod, paymentReference = null) {
    try {
      const connection = await this.pool.getConnection();

      const [subscriptions] = await connection.query(
        `SELECT * FROM seller_subscriptions WHERE id = ?`,
        [subscriptionId]
      );

      if (subscriptions.length === 0) {
        connection.release();
        throw new Error('Subscription not found');
      }

      const subscription = subscriptions[0];
      const billingPeriodStart = subscription.subscription_start_date;
      const billingPeriodEnd = subscription.subscription_end_date;

      const [result] = await connection.query(
        `INSERT INTO subscription_payments 
         (subscription_id, seller_id, payment_amount, payment_date, payment_method, payment_status, payment_reference, billing_period_start, billing_period_end)
         VALUES (?, ?, ?, CURDATE(), ?, 'completed', ?, ?, ?)`,
        [subscriptionId, sellerId, amount, paymentMethod, paymentReference, billingPeriodStart, billingPeriodEnd]
      );

      // Update subscription status to active
      await connection.query(
        `UPDATE seller_subscriptions SET subscription_status = 'active' WHERE id = ?`,
        [subscriptionId]
      );

      connection.release();

      return { paymentId: result.insertId };
    } catch (error) {
      console.error('Error recording payment:', error);
      throw error;
    }
  }

  /**
   * Get payment history
   */
  async getPaymentHistory(sellerId, limit = 20) {
    try {
      const connection = await this.pool.getConnection();

      const [payments] = await connection.query(
        `SELECT * FROM subscription_payments
         WHERE seller_id = ?
         ORDER BY payment_date DESC
         LIMIT ?`,
        [sellerId, limit]
      );

      connection.release();

      return payments;
    } catch (error) {
      console.error('Error fetching payment history:', error);
      throw error;
    }
  }

  /**
   * Track subscription usage
   */
  async trackUsage(subscriptionId, sellerId, usageData) {
    try {
      const connection = await this.pool.getConnection();

      const today = new Date().toISOString().split('T')[0];

      await connection.query(
        `INSERT INTO subscription_usage 
         (subscription_id, seller_id, usage_date, featured_listings_used, promoted_listings_used, api_calls_used, bulk_operations_used, storage_used_mb)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
         featured_listings_used = featured_listings_used + VALUES(featured_listings_used),
         promoted_listings_used = promoted_listings_used + VALUES(promoted_listings_used),
         api_calls_used = api_calls_used + VALUES(api_calls_used),
         bulk_operations_used = bulk_operations_used + VALUES(bulk_operations_used),
         storage_used_mb = VALUES(storage_used_mb)`,
        [
          subscriptionId,
          sellerId,
          today,
          usageData.featuredListingsUsed || 0,
          usageData.promotedListingsUsed || 0,
          usageData.apiCallsUsed || 0,
          usageData.bulkOperationsUsed || 0,
          usageData.storageUsedMb || 0
        ]
      );

      connection.release();

      return { success: true };
    } catch (error) {
      console.error('Error tracking usage:', error);
      throw error;
    }
  }

  /**
   * Get usage for current period
   */
  async getCurrentUsage(subscriptionId, sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const today = new Date().toISOString().split('T')[0];

      const [usage] = await connection.query(
        `SELECT * FROM subscription_usage
         WHERE subscription_id = ? AND seller_id = ? AND usage_date = ?`,
        [subscriptionId, sellerId, today]
      );

      connection.release();

      return usage.length > 0 ? usage[0] : null;
    } catch (error) {
      console.error('Error fetching current usage:', error);
      throw error;
    }
  }

  /**
   * Apply discount code
   */
  async applyDiscountCode(discountCode) {
    try {
      const connection = await this.pool.getConnection();

      const [discounts] = await connection.query(
        `SELECT * FROM subscription_discounts 
         WHERE discount_code = ? AND is_active = TRUE 
         AND valid_from <= CURDATE() 
         AND (valid_until IS NULL OR valid_until >= CURDATE())`,
        [discountCode]
      );

      connection.release();

      if (discounts.length === 0) {
        return null;
      }

      const discount = discounts[0];

      // Check if max uses reached
      if (discount.max_uses && discount.current_uses >= discount.max_uses) {
        return null;
      }

      return {
        discountId: discount.id,
        discountType: discount.discount_type,
        discountValue: discount.discount_value,
        applicablePlans: discount.applicable_plans ? JSON.parse(discount.applicable_plans) : []
      };
    } catch (error) {
      console.error('Error applying discount code:', error);
      throw error;
    }
  }

  /**
   * Get subscription history
   */
  async getSubscriptionHistory(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [subscriptions] = await connection.query(
        `SELECT ss.*, sp.plan_name FROM seller_subscriptions ss
         JOIN subscription_plans sp ON ss.plan_id = sp.id
         WHERE ss.seller_id = ?
         ORDER BY ss.created_at DESC`,
        [sellerId]
      );

      connection.release();

      return subscriptions;
    } catch (error) {
      console.error('Error fetching subscription history:', error);
      throw error;
    }
  }

  /**
   * Check subscription limits
   */
  async checkSubscriptionLimits(subscriptionId, sellerId, featureType) {
    try {
      const connection = await this.pool.getConnection();

      // Get subscription plan
      const [subscriptions] = await connection.query(
        `SELECT ss.*, sp.* FROM seller_subscriptions ss
         JOIN subscription_plans sp ON ss.plan_id = sp.id
         WHERE ss.id = ? AND ss.seller_id = ?`,
        [subscriptionId, sellerId]
      );

      if (subscriptions.length === 0) {
        connection.release();
        return null;
      }

      const subscription = subscriptions[0];

      // Get current usage
      const [usage] = await connection.query(
        `SELECT * FROM subscription_usage
         WHERE subscription_id = ? AND seller_id = ?
         AND usage_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)`,
        [subscriptionId, sellerId]
      );

      connection.release();

      let totalUsed = 0;
      let limit = 0;

      if (featureType === 'featured_listings') {
        limit = subscription.featured_listings_per_month || 0;
        totalUsed = usage.reduce((sum, u) => sum + (u.featured_listings_used || 0), 0);
      } else if (featureType === 'promoted_listings') {
        limit = subscription.promoted_listings_per_month || 0;
        totalUsed = usage.reduce((sum, u) => sum + (u.promoted_listings_used || 0), 0);
      }

      return {
        limit,
        used: totalUsed,
        remaining: Math.max(0, limit - totalUsed),
        canUse: totalUsed < limit
      };
    } catch (error) {
      console.error('Error checking subscription limits:', error);
      throw error;
    }
  }
}

export default SubscriptionService;
