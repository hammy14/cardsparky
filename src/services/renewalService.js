/**
 * Renewal Service
 * Task 1208: Handles automatic subscription renewals
 */

import mysql from 'mysql2/promise';
import nodemailer from 'nodemailer';

class RenewalService {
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
   * Schedule renewal
   */
  async scheduleRenewal(subscriptionId, sellerId, renewalDate, amount) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `INSERT INTO renewals (subscription_id, seller_id, renewal_date, amount, status)
         VALUES (?, ?, ?, ?, 'scheduled')`,
        [subscriptionId, sellerId, renewalDate, amount]
      );

      connection.release();

      return {
        renewalId: result.insertId,
        renewalDate,
        amount
      };
    } catch (error) {
      console.error('Error scheduling renewal:', error);
      throw error;
    }
  }

  /**
   * Process renewal
   */
  async processRenewal(renewalId, sellerId, billingService) {
    try {
      const connection = await this.pool.getConnection();

      // Get renewal details
      const [renewals] = await connection.query(
        `SELECT r.*, ss.plan_id FROM renewals r
         JOIN seller_subscriptions ss ON r.subscription_id = ss.id
         WHERE r.id = ? AND r.seller_id = ?`,
        [renewalId, sellerId]
      );

      if (renewals.length === 0) {
        connection.release();
        throw new Error('Renewal not found');
      }

      const renewal = renewals[0];

      // Update renewal status
      await connection.query(
        `UPDATE renewals SET status = 'processing' WHERE id = ?`,
        [renewalId]
      );

      // Get payment method
      const [paymentMethods] = await connection.query(
        `SELECT * FROM payment_methods WHERE seller_id = ? AND is_default = 1 LIMIT 1`,
        [sellerId]
      );

      if (paymentMethods.length === 0) {
        await connection.query(
          `UPDATE renewals SET status = 'failed', retry_count = retry_count + 1 WHERE id = ?`,
          [renewalId]
        );
        connection.release();
        throw new Error('No payment method on file');
      }

      // Process payment
      try {
        await billingService.processPayment(
          renewal.subscription_id,
          sellerId,
          renewal.amount,
          paymentMethods[0].stripe_payment_method_id
        );

        // Update renewal status
        await connection.query(
          `UPDATE renewals SET status = 'completed' WHERE id = ?`,
          [renewalId]
        );

        // Update subscription end date
        const newEndDate = new Date();
        newEndDate.setMonth(newEndDate.getMonth() + 1);

        await connection.query(
          `UPDATE seller_subscriptions 
           SET subscription_end_date = ?, next_billing_date = ?
           WHERE id = ?`,
          [newEndDate.toISOString().split('T')[0], newEndDate.toISOString().split('T')[0], renewal.subscription_id]
        );

        // Send confirmation email
        await this.sendRenewalConfirmationEmail(renewal.subscription_id, sellerId);

        connection.release();

        return { success: true, renewalId };
      } catch (paymentError) {
        // Handle payment failure
        await connection.query(
          `UPDATE renewals SET status = 'failed', retry_count = retry_count + 1 WHERE id = ?`,
          [renewalId]
        );

        // Schedule retry
        const nextRetryDate = new Date();
        nextRetryDate.setDate(nextRetryDate.getDate() + 3); // Retry in 3 days

        await connection.query(
          `UPDATE renewals SET next_retry_date = ? WHERE id = ?`,
          [nextRetryDate, renewalId]
        );

        connection.release();

        throw paymentError;
      }
    } catch (error) {
      console.error('Error processing renewal:', error);
      throw error;
    }
  }

  /**
   * Send renewal notification
   */
  async sendRenewalNotification(subscriptionId, sellerId, sellerEmail) {
    try {
      const connection = await this.pool.getConnection();

      // Get subscription details
      const [subscriptions] = await connection.query(
        `SELECT ss.*, sp.plan_name, sp.monthly_price FROM seller_subscriptions ss
         JOIN subscription_plans sp ON ss.plan_id = sp.id
         WHERE ss.id = ? AND ss.seller_id = ?`,
        [subscriptionId, sellerId]
      );

      connection.release();

      if (subscriptions.length === 0) {
        throw new Error('Subscription not found');
      }

      const subscription = subscriptions[0];

      if (this.emailTransporter) {
        await this.emailTransporter.sendMail({
          from: 'billing@cardsparky.com',
          to: sellerEmail,
          subject: 'Subscription Renewal Reminder',
          html: `
            <h2>Subscription Renewal Reminder</h2>
            <p>Your ${subscription.plan_name} subscription will renew on ${subscription.next_billing_date}</p>
            <p>Amount: $${subscription.monthly_price.toFixed(2)}</p>
            <p>If you have any questions, please contact our support team.</p>
          `
        });
      }

      return { success: true };
    } catch (error) {
      console.error('Error sending renewal notification:', error);
      throw error;
    }
  }

  /**
   * Send renewal confirmation email
   */
  async sendRenewalConfirmationEmail(subscriptionId, sellerId) {
    try {
      const connection = await this.pool.getConnection();

      // Get subscription details
      const [subscriptions] = await connection.query(
        `SELECT ss.*, sp.plan_name, sp.monthly_price FROM seller_subscriptions ss
         JOIN subscription_plans sp ON ss.plan_id = sp.id
         WHERE ss.id = ? AND ss.seller_id = ?`,
        [subscriptionId, sellerId]
      );

      connection.release();

      if (subscriptions.length === 0) {
        throw new Error('Subscription not found');
      }

      const subscription = subscriptions[0];

      if (this.emailTransporter) {
        await this.emailTransporter.sendMail({
          from: 'billing@cardsparky.com',
          to: subscription.seller_email,
          subject: 'Subscription Renewed Successfully',
          html: `
            <h2>Subscription Renewed</h2>
            <p>Your ${subscription.plan_name} subscription has been renewed successfully.</p>
            <p>Amount Charged: $${subscription.monthly_price.toFixed(2)}</p>
            <p>New Renewal Date: ${subscription.next_billing_date}</p>
            <p>Thank you for your continued subscription!</p>
          `
        });
      }

      return { success: true };
    } catch (error) {
      console.error('Error sending renewal confirmation:', error);
      throw error;
    }
  }

  /**
   * Get renewal history
   */
  async getRenewalHistory(sellerId, limit = 50) {
    try {
      const connection = await this.pool.getConnection();

      const [renewals] = await connection.query(
        `SELECT * FROM renewals 
         WHERE seller_id = ? 
         ORDER BY renewal_date DESC 
         LIMIT ?`,
        [sellerId, limit]
      );

      connection.release();

      return renewals;
    } catch (error) {
      console.error('Error fetching renewal history:', error);
      throw error;
    }
  }

  /**
   * Cancel renewal
   */
  async cancelRenewal(renewalId, sellerId) {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `UPDATE renewals SET status = 'cancelled' WHERE id = ? AND seller_id = ?`,
        [renewalId, sellerId]
      );

      connection.release();

      return { success: true };
    } catch (error) {
      console.error('Error cancelling renewal:', error);
      throw error;
    }
  }

  /**
   * Get pending renewals
   */
  async getPendingRenewals() {
    try {
      const connection = await this.pool.getConnection();

      const [renewals] = await connection.query(
        `SELECT * FROM renewals 
         WHERE status = 'scheduled' AND renewal_date <= CURDATE()
         ORDER BY renewal_date ASC`
      );

      connection.release();

      return renewals;
    } catch (error) {
      console.error('Error fetching pending renewals:', error);
      throw error;
    }
  }

  /**
   * Get failed renewals for retry
   */
  async getFailedRenewalsForRetry() {
    try {
      const connection = await this.pool.getConnection();

      const [renewals] = await connection.query(
        `SELECT * FROM renewals 
         WHERE status = 'failed' 
         AND retry_count < 3 
         AND (next_retry_date IS NULL OR next_retry_date <= NOW())
         ORDER BY renewal_date ASC`
      );

      connection.release();

      return renewals;
    } catch (error) {
      console.error('Error fetching failed renewals:', error);
      throw error;
    }
  }

  /**
   * Get renewal status
   */
  async getRenewalStatus(renewalId, sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [renewals] = await connection.query(
        `SELECT * FROM renewals WHERE id = ? AND seller_id = ?`,
        [renewalId, sellerId]
      );

      connection.release();

      return renewals.length > 0 ? renewals[0] : null;
    } catch (error) {
      console.error('Error fetching renewal status:', error);
      throw error;
    }
  }
}

export default RenewalService;
