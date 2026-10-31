/**
 * Billing Service
 * Task 1208: Handles Stripe/PayPal integration and payment processing
 */

import mysql from 'mysql2/promise';
import Stripe from 'stripe';

class BillingService {
  constructor() {
    this.pool = null;
    this.stripe = null;
  }

  async initialize(dbConfig, stripeKey) {
    this.pool = await mysql.createPool(dbConfig);
    this.stripe = new Stripe(stripeKey);
  }

  /**
   * Create payment intent for subscription
   */
  async createPaymentIntent(sellerId, amount, currency = 'usd', metadata = {}) {
    try {
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency,
        metadata: {
          sellerId,
          ...metadata
        }
      });

      return {
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
        status: paymentIntent.status
      };
    } catch (error) {
      console.error('Error creating payment intent:', error);
      throw error;
    }
  }

  /**
   * Process payment
   */
  async processPayment(subscriptionId, sellerId, amount, paymentMethodId, currency = 'usd') {
    try {
      const connection = await this.pool.getConnection();

      // Create payment intent
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: Math.round(amount * 100),
        currency,
        payment_method: paymentMethodId,
        confirm: true,
        metadata: {
          subscriptionId,
          sellerId
        }
      });

      // Record transaction
      const [result] = await connection.query(
        `INSERT INTO billing_transactions 
         (subscription_id, seller_id, transaction_type, amount, currency, payment_method, payment_gateway, gateway_transaction_id, status)
         VALUES (?, ?, 'charge', ?, ?, 'card', 'stripe', ?, ?)`,
        [subscriptionId, sellerId, amount, currency, paymentIntent.id, paymentIntent.status]
      );

      connection.release();

      return {
        transactionId: result.insertId,
        paymentIntentId: paymentIntent.id,
        status: paymentIntent.status,
        amount
      };
    } catch (error) {
      console.error('Error processing payment:', error);
      throw error;
    }
  }

  /**
   * Handle Stripe webhook
   */
  async handleStripeWebhook(event) {
    try {
      const connection = await this.pool.getConnection();

      switch (event.type) {
        case 'payment_intent.succeeded':
          await this.handlePaymentSucceeded(connection, event.data.object);
          break;
        case 'payment_intent.payment_failed':
          await this.handlePaymentFailed(connection, event.data.object);
          break;
        case 'charge.refunded':
          await this.handleChargeRefunded(connection, event.data.object);
          break;
        default:
          console.log(`Unhandled event type: ${event.type}`);
      }

      connection.release();
      return { received: true };
    } catch (error) {
      console.error('Error handling webhook:', error);
      throw error;
    }
  }

  /**
   * Handle successful payment
   */
  async handlePaymentSucceeded(connection, paymentIntent) {
    const { metadata, id } = paymentIntent;

    await connection.query(
      `UPDATE billing_transactions SET status = 'completed' WHERE gateway_transaction_id = ?`,
      [id]
    );

    // Update subscription status if needed
    if (metadata.subscriptionId) {
      await connection.query(
        `UPDATE seller_subscriptions SET subscription_status = 'active' WHERE id = ?`,
        [metadata.subscriptionId]
      );
    }
  }

  /**
   * Handle failed payment
   */
  async handlePaymentFailed(connection, paymentIntent) {
    const { metadata, id } = paymentIntent;

    await connection.query(
      `UPDATE billing_transactions SET status = 'failed' WHERE gateway_transaction_id = ?`,
      [id]
    );

    // Create dunning event
    if (metadata.subscriptionId) {
      await connection.query(
        `INSERT INTO dunning_events (subscription_id, seller_id, event_type, status)
         VALUES (?, ?, 'payment_failed', 'active')`,
        [metadata.subscriptionId, metadata.sellerId]
      );
    }
  }

  /**
   * Handle charge refunded
   */
  async handleChargeRefunded(connection, charge) {
    const { metadata, id } = charge;

    await connection.query(
      `INSERT INTO billing_transactions 
       (subscription_id, seller_id, transaction_type, amount, currency, payment_gateway, gateway_transaction_id, status)
       VALUES (?, ?, 'refund', ?, ?, 'stripe', ?, 'completed')`,
      [metadata.subscriptionId, metadata.sellerId, charge.amount / 100, charge.currency, id]
    );
  }

  /**
   * Refund payment
   */
  async refundPayment(transactionId, sellerId, amount = null) {
    try {
      const connection = await this.pool.getConnection();

      // Get transaction details
      const [transactions] = await connection.query(
        `SELECT * FROM billing_transactions WHERE id = ? AND seller_id = ?`,
        [transactionId, sellerId]
      );

      if (transactions.length === 0) {
        connection.release();
        throw new Error('Transaction not found');
      }

      const transaction = transactions[0];
      const refundAmount = amount || transaction.amount;

      // Create refund
      const refund = await this.stripe.refunds.create({
        payment_intent: transaction.gateway_transaction_id,
        amount: Math.round(refundAmount * 100)
      });

      // Record refund transaction
      const [result] = await connection.query(
        `INSERT INTO billing_transactions 
         (subscription_id, seller_id, transaction_type, amount, currency, payment_gateway, gateway_transaction_id, status)
         VALUES (?, ?, 'refund', ?, ?, 'stripe', ?, 'completed')`,
        [transaction.subscription_id, sellerId, refundAmount, transaction.currency, refund.id]
      );

      connection.release();

      return {
        refundId: result.insertId,
        stripeRefundId: refund.id,
        amount: refundAmount
      };
    } catch (error) {
      console.error('Error refunding payment:', error);
      throw error;
    }
  }

  /**
   * Get payment status
   */
  async getPaymentStatus(transactionId) {
    try {
      const connection = await this.pool.getConnection();

      const [transactions] = await connection.query(
        `SELECT * FROM billing_transactions WHERE id = ?`,
        [transactionId]
      );

      connection.release();

      if (transactions.length === 0) {
        return null;
      }

      return transactions[0];
    } catch (error) {
      console.error('Error getting payment status:', error);
      throw error;
    }
  }

  /**
   * Get transaction history
   */
  async getTransactionHistory(sellerId, limit = 50) {
    try {
      const connection = await this.pool.getConnection();

      const [transactions] = await connection.query(
        `SELECT * FROM billing_transactions 
         WHERE seller_id = ? 
         ORDER BY created_at DESC 
         LIMIT ?`,
        [sellerId, limit]
      );

      connection.release();

      return transactions;
    } catch (error) {
      console.error('Error fetching transaction history:', error);
      throw error;
    }
  }

  /**
   * Create payment method
   */
  async createPaymentMethod(sellerId, paymentMethodData) {
    try {
      const paymentMethod = await this.stripe.paymentMethods.create({
        type: 'card',
        card: paymentMethodData.card,
        billing_details: {
          name: paymentMethodData.name,
          email: paymentMethodData.email
        }
      });

      const connection = await this.pool.getConnection();

      await connection.query(
        `INSERT INTO payment_methods (seller_id, stripe_payment_method_id, payment_type, is_default)
         VALUES (?, ?, 'card', ?)`,
        [sellerId, paymentMethod.id, paymentMethodData.isDefault ? 1 : 0]
      );

      connection.release();

      return {
        paymentMethodId: paymentMethod.id,
        last4: paymentMethod.card.last4,
        brand: paymentMethod.card.brand
      };
    } catch (error) {
      console.error('Error creating payment method:', error);
      throw error;
    }
  }

  /**
   * Get payment methods
   */
  async getPaymentMethods(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [methods] = await connection.query(
        `SELECT * FROM payment_methods WHERE seller_id = ? ORDER BY is_default DESC`,
        [sellerId]
      );

      connection.release();

      return methods;
    } catch (error) {
      console.error('Error fetching payment methods:', error);
      throw error;
    }
  }

  /**
   * Delete payment method
   */
  async deletePaymentMethod(sellerId, paymentMethodId) {
    try {
      const connection = await this.pool.getConnection();

      const [methods] = await connection.query(
        `SELECT stripe_payment_method_id FROM payment_methods WHERE id = ? AND seller_id = ?`,
        [paymentMethodId, sellerId]
      );

      if (methods.length === 0) {
        connection.release();
        throw new Error('Payment method not found');
      }

      // Detach from Stripe
      await this.stripe.paymentMethods.detach(methods[0].stripe_payment_method_id);

      // Delete from database
      await connection.query(
        `DELETE FROM payment_methods WHERE id = ? AND seller_id = ?`,
        [paymentMethodId, sellerId]
      );

      connection.release();

      return { success: true };
    } catch (error) {
      console.error('Error deleting payment method:', error);
      throw error;
    }
  }

  /**
   * Set default payment method
   */
  async setDefaultPaymentMethod(sellerId, paymentMethodId) {
    try {
      const connection = await this.pool.getConnection();

      // Remove default from all methods
      await connection.query(
        `UPDATE payment_methods SET is_default = 0 WHERE seller_id = ?`,
        [sellerId]
      );

      // Set new default
      await connection.query(
        `UPDATE payment_methods SET is_default = 1 WHERE id = ? AND seller_id = ?`,
        [paymentMethodId, sellerId]
      );

      connection.release();

      return { success: true };
    } catch (error) {
      console.error('Error setting default payment method:', error);
      throw error;
    }
  }
}

export default BillingService;
