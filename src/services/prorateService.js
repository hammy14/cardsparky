/**
 * Proration Service
 * Task 1208: Handles mid-cycle plan changes and proration calculations
 */

import mysql from 'mysql2/promise';

class ProrateService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Calculate proration
   */
  async calculateProration(subscriptionId, sellerId, newPlanId) {
    try {
      const connection = await this.pool.getConnection();

      // Get current subscription
      const [subscriptions] = await connection.query(
        `SELECT ss.*, sp.monthly_price as current_price FROM seller_subscriptions ss
         JOIN subscription_plans sp ON ss.plan_id = sp.id
         WHERE ss.id = ? AND ss.seller_id = ?`,
        [subscriptionId, sellerId]
      );

      if (subscriptions.length === 0) {
        connection.release();
        throw new Error('Subscription not found');
      }

      const currentSubscription = subscriptions[0];

      // Get new plan
      const [newPlans] = await connection.query(
        `SELECT * FROM subscription_plans WHERE id = ?`,
        [newPlanId]
      );

      if (newPlans.length === 0) {
        connection.release();
        throw new Error('New plan not found');
      }

      const newPlan = newPlans[0];

      // Calculate days remaining in current billing period
      const endDate = new Date(currentSubscription.subscription_end_date);
      const today = new Date();
      const daysRemaining = Math.ceil((endDate - today) / (1000 * 60 * 60 * 24));
      const totalDaysInPeriod = 30; // Assuming monthly billing

      // Calculate daily rates
      const currentDailyRate = currentSubscription.current_price / totalDaysInPeriod;
      const newDailyRate = newPlan.monthly_price / totalDaysInPeriod;

      // Calculate credit and charge
      const credit = currentDailyRate * daysRemaining;
      const charge = newDailyRate * daysRemaining;
      const netAmount = charge - credit;

      connection.release();

      return {
        currentPlanPrice: currentSubscription.current_price,
        newPlanPrice: newPlan.monthly_price,
        daysRemaining,
        totalDaysInPeriod,
        currentDailyRate: currentDailyRate.toFixed(2),
        newDailyRate: newDailyRate.toFixed(2),
        credit: credit.toFixed(2),
        charge: charge.toFixed(2),
        netAmount: netAmount.toFixed(2),
        changeType: netAmount > 0 ? 'upgrade' : 'downgrade'
      };
    } catch (error) {
      console.error('Error calculating proration:', error);
      throw error;
    }
  }

  /**
   * Calculate credit
   */
  async calculateCredit(subscriptionId, sellerId) {
    try {
      const connection = await this.pool.getConnection();

      // Get subscription
      const [subscriptions] = await connection.query(
        `SELECT ss.*, sp.monthly_price FROM seller_subscriptions ss
         JOIN subscription_plans sp ON ss.plan_id = sp.id
         WHERE ss.id = ? AND ss.seller_id = ?`,
        [subscriptionId, sellerId]
      );

      if (subscriptions.length === 0) {
        connection.release();
        throw new Error('Subscription not found');
      }

      const subscription = subscriptions[0];

      // Calculate days remaining
      const endDate = new Date(subscription.subscription_end_date);
      const today = new Date();
      const daysRemaining = Math.ceil((endDate - today) / (1000 * 60 * 60 * 24));
      const totalDaysInPeriod = 30;

      // Calculate credit
      const dailyRate = subscription.monthly_price / totalDaysInPeriod;
      const credit = dailyRate * daysRemaining;

      connection.release();

      return {
        credit: credit.toFixed(2),
        daysRemaining,
        dailyRate: dailyRate.toFixed(2)
      };
    } catch (error) {
      console.error('Error calculating credit:', error);
      throw error;
    }
  }

  /**
   * Calculate charge
   */
  async calculateCharge(newPlanId, daysRemaining = 30) {
    try {
      const connection = await this.pool.getConnection();

      // Get new plan
      const [plans] = await connection.query(
        `SELECT * FROM subscription_plans WHERE id = ?`,
        [newPlanId]
      );

      if (plans.length === 0) {
        connection.release();
        throw new Error('Plan not found');
      }

      const plan = plans[0];
      const totalDaysInPeriod = 30;
      const dailyRate = plan.monthly_price / totalDaysInPeriod;
      const charge = dailyRate * daysRemaining;

      connection.release();

      return {
        charge: charge.toFixed(2),
        daysRemaining,
        dailyRate: dailyRate.toFixed(2)
      };
    } catch (error) {
      console.error('Error calculating charge:', error);
      throw error;
    }
  }

  /**
   * Process upgrade
   */
  async processUpgrade(subscriptionId, sellerId, newPlanId, billingService) {
    try {
      const connection = await this.pool.getConnection();

      // Calculate proration
      const proration = await this.calculateProration(subscriptionId, sellerId, newPlanId);

      // Get current subscription
      const [subscriptions] = await connection.query(
        `SELECT * FROM seller_subscriptions WHERE id = ? AND seller_id = ?`,
        [subscriptionId, sellerId]
      );

      if (subscriptions.length === 0) {
        connection.release();
        throw new Error('Subscription not found');
      }

      const subscription = subscriptions[0];

      // Process charge if upgrade
      if (parseFloat(proration.netAmount) > 0) {
        await billingService.processPayment(
          subscriptionId,
          sellerId,
          parseFloat(proration.netAmount),
          null // Use default payment method
        );
      }

      // Update subscription
      await connection.query(
        `UPDATE seller_subscriptions SET plan_id = ? WHERE id = ?`,
        [newPlanId, subscriptionId]
      );

      // Record proration
      const [result] = await connection.query(
        `INSERT INTO proration_records 
         (subscription_id, seller_id, change_type, old_plan_id, new_plan_id, credit_amount, charge_amount, net_amount, effective_date, status)
         VALUES (?, ?, 'upgrade', ?, ?, ?, ?, ?, CURDATE(), 'applied')`,
        [subscriptionId, sellerId, subscription.plan_id, newPlanId, proration.credit, proration.charge, proration.netAmount]
      );

      connection.release();

      return {
        prorateId: result.insertId,
        ...proration
      };
    } catch (error) {
      console.error('Error processing upgrade:', error);
      throw error;
    }
  }

  /**
   * Process downgrade
   */
  async processDowngrade(subscriptionId, sellerId, newPlanId) {
    try {
      const connection = await this.pool.getConnection();

      // Calculate proration
      const proration = await this.calculateProration(subscriptionId, sellerId, newPlanId);

      // Get current subscription
      const [subscriptions] = await connection.query(
        `SELECT * FROM seller_subscriptions WHERE id = ? AND seller_id = ?`,
        [subscriptionId, sellerId]
      );

      if (subscriptions.length === 0) {
        connection.release();
        throw new Error('Subscription not found');
      }

      const subscription = subscriptions[0];

      // Apply credit if downgrade
      if (parseFloat(proration.netAmount) < 0) {
        // Store credit for future use
        await connection.query(
          `UPDATE seller_subscriptions SET account_credit = account_credit + ? WHERE id = ?`,
          [Math.abs(parseFloat(proration.netAmount)), subscriptionId]
        );
      }

      // Update subscription
      await connection.query(
        `UPDATE seller_subscriptions SET plan_id = ? WHERE id = ?`,
        [newPlanId, subscriptionId]
      );

      // Record proration
      const [result] = await connection.query(
        `INSERT INTO proration_records 
         (subscription_id, seller_id, change_type, old_plan_id, new_plan_id, credit_amount, charge_amount, net_amount, effective_date, status)
         VALUES (?, ?, 'downgrade', ?, ?, ?, ?, ?, CURDATE(), 'applied')`,
        [subscriptionId, sellerId, subscription.plan_id, newPlanId, proration.credit, proration.charge, proration.netAmount]
      );

      connection.release();

      return {
        prorateId: result.insertId,
        ...proration
      };
    } catch (error) {
      console.error('Error processing downgrade:', error);
      throw error;
    }
  }

  /**
   * Apply proration
   */
  async applyProration(prorateId, sellerId) {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `UPDATE proration_records SET status = 'applied' WHERE id = ? AND seller_id = ?`,
        [prorateId, sellerId]
      );

      connection.release();

      return { success: true };
    } catch (error) {
      console.error('Error applying proration:', error);
      throw error;
    }
  }

  /**
   * Get proration history
   */
  async getProrateHistory(sellerId, limit = 50) {
    try {
      const connection = await this.pool.getConnection();

      const [prorations] = await connection.query(
        `SELECT * FROM proration_records 
         WHERE seller_id = ? 
         ORDER BY effective_date DESC 
         LIMIT ?`,
        [sellerId, limit]
      );

      connection.release();

      return prorations;
    } catch (error) {
      console.error('Error fetching proration history:', error);
      throw error;
    }
  }

  /**
   * Get pending prorations
   */
  async getPendingProrations(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [prorations] = await connection.query(
        `SELECT * FROM proration_records 
         WHERE seller_id = ? AND status = 'pending'
         ORDER BY effective_date ASC`,
        [sellerId]
      );

      connection.release();

      return prorations;
    } catch (error) {
      console.error('Error fetching pending prorations:', error);
      throw error;
    }
  }
}

export default ProrateService;
