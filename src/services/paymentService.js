/**
 * Payment Service
 * Task 1195: Manages payment processing and order management
 */

import mysql from 'mysql2/promise';

class PaymentService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Create an order
   */
  async createOrder(userId, items, shippingAddress, totalAmount, subtotal, shippingCost, taxAmount) {
    try {
      const connection = await this.pool.getConnection();

      // Generate order number
      const orderNumber = `ORD-${Date.now()}`;

      // Create order
      const [orderResult] = await connection.query(
        `INSERT INTO orders (order_number, user_id, total_amount, subtotal, shipping_cost, tax_amount, status)
         VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
        [orderNumber, userId, totalAmount, subtotal, shippingCost, taxAmount]
      );

      const orderId = orderResult.insertId;

      // Add order items
      for (let item of items) {
        await connection.query(
          `INSERT INTO order_items (order_id, card_id, seller_id, quantity, unit_price, total_price, condition)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [orderId, item.cardId, item.sellerId, item.quantity, item.price, item.price * item.quantity, item.condition]
        );
      }

      // Add shipping address
      await connection.query(
        `INSERT INTO shipping_addresses (order_id, first_name, last_name, email, phone, address, city, state, zip_code, country)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [orderId, shippingAddress.firstName, shippingAddress.lastName, shippingAddress.email, shippingAddress.phone,
         shippingAddress.address, shippingAddress.city, shippingAddress.state, shippingAddress.zipCode, shippingAddress.country]
      );

      connection.release();
      return { orderId, orderNumber };
    } catch (error) {
      console.error('Error creating order:', error);
      throw error;
    }
  }

  /**
   * Get order details
   */
  async getOrder(orderId) {
    try {
      const connection = await this.pool.getConnection();

      const [orders] = await connection.query(
        `SELECT * FROM orders WHERE id = ?`,
        [orderId]
      );

      if (orders.length === 0) {
        connection.release();
        return null;
      }

      const order = orders[0];

      // Get order items
      const [items] = await connection.query(
        `SELECT * FROM order_items WHERE order_id = ?`,
        [orderId]
      );

      // Get shipping address
      const [addresses] = await connection.query(
        `SELECT * FROM shipping_addresses WHERE order_id = ?`,
        [orderId]
      );

      // Get payment info
      const [payments] = await connection.query(
        `SELECT * FROM payments WHERE order_id = ? ORDER BY created_at DESC LIMIT 1`,
        [orderId]
      );

      order.items = items;
      order.shippingAddress = addresses.length > 0 ? addresses[0] : null;
      order.payment = payments.length > 0 ? payments[0] : null;

      connection.release();
      return order;
    } catch (error) {
      console.error('Error fetching order:', error);
      throw error;
    }
  }

  /**
   * Create payment record
   */
  async createPayment(orderId, amount, paymentMethod) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `INSERT INTO payments (order_id, amount, payment_method, status)
         VALUES (?, ?, ?, 'pending')`,
        [orderId, amount, paymentMethod]
      );

      connection.release();
      return result.insertId;
    } catch (error) {
      console.error('Error creating payment:', error);
      throw error;
    }
  }

  /**
   * Update payment status
   */
  async updatePaymentStatus(paymentId, status, stripePaymentId = null, stripeChargeId = null, errorMessage = null) {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `UPDATE payments 
         SET status = ?, stripe_payment_id = ?, stripe_charge_id = ?, error_message = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [status, stripePaymentId, stripeChargeId, errorMessage, paymentId]
      );

      connection.release();
    } catch (error) {
      console.error('Error updating payment status:', error);
      throw error;
    }
  }

  /**
   * Update order status
   */
  async updateOrderStatus(orderId, status) {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
        [status, orderId]
      );

      connection.release();
    } catch (error) {
      console.error('Error updating order status:', error);
      throw error;
    }
  }

  /**
   * Record payment retry
   */
  async recordPaymentRetry(paymentId, retryNumber, errorMessage) {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `INSERT INTO payment_retries (payment_id, retry_number, error_message)
         VALUES (?, ?, ?)`,
        [paymentId, retryNumber, errorMessage]
      );

      // Update payment retry count
      await connection.query(
        `UPDATE payments SET retry_count = retry_count + 1, last_retry_at = CURRENT_TIMESTAMP WHERE id = ?`,
        [paymentId]
      );

      connection.release();
    } catch (error) {
      console.error('Error recording payment retry:', error);
      throw error;
    }
  }

  /**
   * Create order confirmation
   */
  async createOrderConfirmation(orderId, confirmationToken) {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `INSERT INTO order_confirmations (order_id, confirmation_token)
         VALUES (?, ?)`,
        [orderId, confirmationToken]
      );

      connection.release();
    } catch (error) {
      console.error('Error creating order confirmation:', error);
      throw error;
    }
  }

  /**
   * Get user orders
   */
  async getUserOrders(userId, limit = 10, offset = 0) {
    try {
      const connection = await this.pool.getConnection();

      const [orders] = await connection.query(
        `SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?`,
        [userId, limit, offset]
      );

      connection.release();
      return orders;
    } catch (error) {
      console.error('Error fetching user orders:', error);
      throw error;
    }
  }

  /**
   * Create refund
   */
  async createRefund(paymentId, orderId, amount, reason) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `INSERT INTO refunds (payment_id, order_id, amount, reason, status)
         VALUES (?, ?, ?, ?, 'pending')`,
        [paymentId, orderId, amount, reason]
      );

      connection.release();
      return result.insertId;
    } catch (error) {
      console.error('Error creating refund:', error);
      throw error;
    }
  }

  /**
   * Update refund status
   */
  async updateRefundStatus(refundId, status, stripeRefundId = null) {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `UPDATE refunds SET status = ?, stripe_refund_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
        [status, stripeRefundId, refundId]
      );

      connection.release();
    } catch (error) {
      console.error('Error updating refund status:', error);
      throw error;
    }
  }

  /**
   * Add order tracking
   */
  async addOrderTracking(orderId, trackingNumber, carrier, estimatedDelivery) {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `INSERT INTO order_tracking (order_id, tracking_number, carrier, status, estimated_delivery)
         VALUES (?, ?, ?, 'in_transit', ?)`,
        [orderId, trackingNumber, carrier, estimatedDelivery]
      );

      connection.release();
    } catch (error) {
      console.error('Error adding order tracking:', error);
      throw error;
    }
  }

  /**
   * Get order statistics
   */
  async getOrderStatistics(userId) {
    try {
      const connection = await this.pool.getConnection();

      const [stats] = await connection.query(
        `SELECT 
           COUNT(*) as total_orders,
           SUM(total_amount) as total_spent,
           AVG(total_amount) as average_order_value,
           COUNT(CASE WHEN status = 'delivered' THEN 1 END) as delivered_orders,
           COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_orders
         FROM orders WHERE user_id = ?`,
        [userId]
      );

      connection.release();
      return stats[0];
    } catch (error) {
      console.error('Error fetching order statistics:', error);
      throw error;
    }
  }
}

export default PaymentService;
