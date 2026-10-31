/**
 * Dunning Service
 * Task 1208: Handles failed payments and retry logic
 */

import mysql from 'mysql2/promise';
import nodemailer from 'nodemailer';

class DunningService {
  constructor() {
    this.pool = null;
    this.emailTransporter = null;
  }

  async initialize(dbConfig, emailConfig) {
    this.pool = await mysql.createPool(dbConfig);
    
    if (emailConfig) {
      this.emailTransporter = nodemailer.createTransport(emailConfig);
    }
  }

  /**
   * Detect failed payment
   */
  async detectFailedPayment(subscriptionId, sellerId) {
    try {
      const connection = await this.pool.getConnection();

      // Check if dunning event already exists
      const [existing] = await connection.query(
        `SELECT * FROM dunning_events 
         WHERE subscription_id = ? AND seller_id = ? AND status = 'active'`,
        [subscriptionId, sellerId]
      );

      if (existing.length > 0) {
        connection.release();
        return existing[0];
      }

      // Create new dunning event
      const [result] = await connection.query(
        `INSERT INTO dunning_events (subscription_id, seller_id, event_type, status)
         VALUES (?, ?, 'payment_failed', 'active')`,
        [subscriptionId, sellerId]
      );

      connection.release();

      return {
        dunningId: result.insertId,
        subscriptionId,
        sellerId,
        eventType: 'payment_failed',
        status: 'active'
      };
    } catch (error) {
      console.error('Error detecting failed payment:', error);
      throw error;
    }
  }

  /**
   * Initiate retry
   */
  async initiateRetry(dunningId, sellerId, retryCount = 1) {
    try {
      const connection = await this.pool.getConnection();

      // Calculate next retry date (exponential backoff)
      const nextRetryDate = new Date();
      nextRetryDate.setDate(nextRetryDate.getDate() + (retryCount * 3)); // 3, 6, 9 days

      await connection.query(
        `UPDATE dunning_events 
         SET retry_count = ?, next_retry_date = ?
         WHERE id = ? AND seller_id = ?`,
        [retryCount, nextRetryDate, dunningId, sellerId]
      );

      connection.release();

      return {
        dunningId,
        retryCount,
        nextRetryDate
      };
    } catch (error) {
      console.error('Error initiating retry:', error);
      throw error;
    }
  }

  /**
   * Send dunning notification
   */
  async sendDunningNotification(dunningId, sellerId, sellerEmail, retryCount) {
    try {
      const connection = await this.pool.getConnection();

      // Get dunning details
      const [dunnings] = await connection.query(
        `SELECT de.*, ss.plan_id FROM dunning_events de
         JOIN seller_subscriptions ss ON de.subscription_id = ss.id
         WHERE de.id = ? AND de.seller_id = ?`,
        [dunningId, sellerId]
      );

      connection.release();

      if (dunnings.length === 0) {
        throw new Error('Dunning event not found');
      }

      const dunning = dunnings[0];

      let subject = '';
      let message = '';

      if (retryCount === 1) {
        subject = 'Payment Failed - Please Update Your Payment Method';
        message = `
          <p>We were unable to process your subscription payment.</p>
          <p>Please update your payment method to continue your subscription.</p>
          <p>We will retry the payment in 3 days.</p>
        `;
      } else if (retryCount === 2) {
        subject = 'Urgent: Payment Failed - Action Required';
        message = `
          <p>Your subscription payment has failed multiple times.</p>
          <p>Please update your payment method immediately to avoid suspension.</p>
          <p>We will retry the payment in 6 days.</p>
        `;
      } else {
        subject = 'Final Notice: Subscription Suspension Pending';
        message = `
          <p>Your subscription will be suspended if payment is not received.</p>
          <p>Please update your payment method immediately.</p>
          <p>Final retry will occur in 9 days.</p>
        `;
      }

      if (this.emailTransporter) {
        await this.emailTransporter.sendMail({
          from: 'billing@cardsparky.com',
          to: sellerEmail,
          subject,
          html: `
            <h2>${subject}</h2>
            ${message}
            <p><a href="https://cardsparky.com/billing/payment-methods">Update Payment Method</a></p>
          `
        });
      }

      return { success: true };
    } catch (error) {
      console.error('Error sending dunning notification:', error);
      throw error;
    }
  }

  /**
   * Suspend subscription
   */
  async suspendSubscription(subscriptionId, sellerId, reason = null) {
    try {
      const connection = await this.pool.getConnection();

      // Update subscription status
      await connection.query(
        `UPDATE seller_subscriptions 
         SET subscription_status = 'suspended'
         WHERE id = ? AND seller_id = ?`,
        [subscriptionId, sellerId]
      );

      // Update dunning event
      await connection.query(
        `UPDATE dunning_events 
         SET event_type = 'suspended'
         WHERE subscription_id = ? AND seller_id = ? AND status = 'active'`,
        [subscriptionId, sellerId]
      );

      connection.release();

      return { success: true };
    } catch (error) {
      console.error('Error suspending subscription:', error);
      throw error;
    }
  }

  /**
   * Resume subscription
   */
  async resumeSubscription(subscriptionId, sellerId) {
    try {
      const connection = await this.pool.getConnection();

      // Update subscription status
      await connection.query(
        `UPDATE seller_subscriptions 
         SET subscription_status = 'active'
         WHERE id = ? AND seller_id = ?`,
        [subscriptionId, sellerId]
      );

      // Resolve dunning event
      await connection.query(
        `UPDATE dunning_events 
         SET status = 'resolved'
         WHERE subscription_id = ? AND seller_id = ? AND status = 'active'`,
        [subscriptionId, sellerId]
      );

      connection.release();

      return { success: true };
    } catch (error) {
      console.error('Error resuming subscription:', error);
      throw error;
    }
  }

  /**
   * Get dunning status
   */
  async getDunningStatus(subscriptionId, sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [dunnings] = await connection.query(
        `SELECT * FROM dunning_events 
         WHERE subscription_id = ? AND seller_id = ? AND status = 'active'`,
        [subscriptionId, sellerId]
      );

      connection.release();

      return dunnings.length > 0 ? dunnings[0] : null;
    } catch (error) {
      console.error('Error fetching dunning status:', error);
      throw error;
    }
  }

  /**
   * Get active dunning events
   */
  async getActiveDunningEvents() {
    try {
      const connection = await this.pool.getConnection();

      const [dunnings] = await connection.query(
        `SELECT * FROM dunning_events 
         WHERE status = 'active'
         ORDER BY created_at ASC`
      );

      connection.release();

      return dunnings;
    } catch (error) {
      console.error('Error fetching active dunning events:', error);
      throw error;
    }
  }

  /**
   * Get dunning history
   */
  async getDunningHistory(sellerId, limit = 50) {
    try {
      const connection = await this.pool.getConnection();

      const [dunnings] = await connection.query(
        `SELECT * FROM dunning_events 
         WHERE seller_id = ? 
         ORDER BY created_at DESC 
         LIMIT ?`,
        [sellerId, limit]
      );

      connection.release();

      return dunnings;
    } catch (error) {
      console.error('Error fetching dunning history:', error);
      throw error;
    }
  }

  /**
   * Resolve dunning event
   */
  async resolveDunningEvent(dunningId, sellerId) {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `UPDATE dunning_events 
         SET status = 'resolved'
         WHERE id = ? AND seller_id = ?`,
        [dunningId, sellerId]
      );

      connection.release();

      return { success: true };
    } catch (error) {
      console.error('Error resolving dunning event:', error);
      throw error;
    }
  }

  /**
   * Get dunning events for retry
   */
  async getDunningEventsForRetry() {
    try {
      const connection = await this.pool.getConnection();

      const [dunnings] = await connection.query(
        `SELECT * FROM dunning_events 
         WHERE status = 'active' 
         AND retry_count < 3 
         AND (next_retry_date IS NULL OR next_retry_date <= NOW())
         ORDER BY created_at ASC`
      );

      connection.release();

      return dunnings;
    } catch (error) {
      console.error('Error fetching dunning events for retry:', error);
      throw error;
    }
  }
}

export default DunningService;
