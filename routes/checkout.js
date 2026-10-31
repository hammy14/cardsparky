/**
 * Checkout and Payment API Routes
 * Task 1195: Order creation, payment processing, and confirmation
 */

import express from 'express';
import PaymentService from '../src/services/paymentService.js';

const router = express.Router();
const paymentService = new PaymentService();

/**
 * Initialize payment service with database config
 */
export function initializeCheckoutRoutes(dbConfig) {
  paymentService.initialize(dbConfig);
}

/**
 * POST /api/orders
 * Create a new order
 */
router.post('/orders', async (req, res) => {
  try {
    const { userId, items, shippingAddress, totalAmount, subtotal, shippingCost, taxAmount } = req.body;

    if (!userId || !items || !shippingAddress || !totalAmount) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const { orderId, orderNumber } = await paymentService.createOrder(
      userId,
      items,
      shippingAddress,
      totalAmount,
      subtotal,
      shippingCost,
      taxAmount
    );

    res.status(201).json({
      orderId,
      orderNumber,
      message: 'Order created successfully'
    });
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

/**
 * GET /api/orders/:orderId
 * Get order details
 */
router.get('/orders/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;
    const order = await paymentService.getOrder(orderId);

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.json(order);
  } catch (error) {
    console.error('Error fetching order:', error);
    res.status(500).json({ error: 'Failed to fetch order' });
  }
});

/**
 * GET /api/users/:userId/orders
 * Get user's orders
 */
router.get('/users/:userId/orders', async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 10, offset = 0 } = req.query;

    const orders = await paymentService.getUserOrders(userId, parseInt(limit), parseInt(offset));
    res.json(orders);
  } catch (error) {
    console.error('Error fetching user orders:', error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

/**
 * POST /api/payments
 * Create a payment
 */
router.post('/payments', async (req, res) => {
  try {
    const { orderId, amount, paymentMethod } = req.body;

    if (!orderId || !amount || !paymentMethod) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const paymentId = await paymentService.createPayment(orderId, amount, paymentMethod);

    res.status(201).json({
      paymentId,
      message: 'Payment created'
    });
  } catch (error) {
    console.error('Error creating payment:', error);
    res.status(500).json({ error: 'Failed to create payment' });
  }
});

/**
 * PUT /api/payments/:paymentId/status
 * Update payment status
 */
router.put('/payments/:paymentId/status', async (req, res) => {
  try {
    const { paymentId } = req.params;
    const { status, stripePaymentId, stripeChargeId, errorMessage } = req.body;

    if (!status) {
      return res.status(400).json({ error: 'Status is required' });
    }

    await paymentService.updatePaymentStatus(
      paymentId,
      status,
      stripePaymentId,
      stripeChargeId,
      errorMessage
    );

    res.json({
      paymentId,
      message: 'Payment status updated'
    });
  } catch (error) {
    console.error('Error updating payment status:', error);
    res.status(500).json({ error: 'Failed to update payment status' });
  }
});

/**
 * PUT /api/orders/:orderId/status
 * Update order status
 */
router.put('/orders/:orderId/status', async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ error: 'Status is required' });
    }

    await paymentService.updateOrderStatus(orderId, status);

    res.json({
      orderId,
      message: 'Order status updated'
    });
  } catch (error) {
    console.error('Error updating order status:', error);
    res.status(500).json({ error: 'Failed to update order status' });
  }
});

/**
 * POST /api/payments/:paymentId/retry
 * Retry a failed payment
 */
router.post('/payments/:paymentId/retry', async (req, res) => {
  try {
    const { paymentId } = req.params;
    const { retryNumber, errorMessage } = req.body;

    await paymentService.recordPaymentRetry(paymentId, retryNumber || 1, errorMessage);

    res.json({
      paymentId,
      message: 'Payment retry recorded'
    });
  } catch (error) {
    console.error('Error recording payment retry:', error);
    res.status(500).json({ error: 'Failed to record payment retry' });
  }
});

/**
 * POST /api/orders/:orderId/confirmation
 * Create order confirmation
 */
router.post('/orders/:orderId/confirmation', async (req, res) => {
  try {
    const { orderId } = req.params;
    const { confirmationToken } = req.body;

    if (!confirmationToken) {
      return res.status(400).json({ error: 'Confirmation token is required' });
    }

    await paymentService.createOrderConfirmation(orderId, confirmationToken);

    res.json({
      orderId,
      message: 'Order confirmation created'
    });
  } catch (error) {
    console.error('Error creating order confirmation:', error);
    res.status(500).json({ error: 'Failed to create order confirmation' });
  }
});

/**
 * POST /api/refunds
 * Create a refund
 */
router.post('/refunds', async (req, res) => {
  try {
    const { paymentId, orderId, amount, reason } = req.body;

    if (!paymentId || !orderId || !amount) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const refundId = await paymentService.createRefund(paymentId, orderId, amount, reason);

    res.status(201).json({
      refundId,
      message: 'Refund created'
    });
  } catch (error) {
    console.error('Error creating refund:', error);
    res.status(500).json({ error: 'Failed to create refund' });
  }
});

/**
 * PUT /api/refunds/:refundId/status
 * Update refund status
 */
router.put('/refunds/:refundId/status', async (req, res) => {
  try {
    const { refundId } = req.params;
    const { status, stripeRefundId } = req.body;

    if (!status) {
      return res.status(400).json({ error: 'Status is required' });
    }

    await paymentService.updateRefundStatus(refundId, status, stripeRefundId);

    res.json({
      refundId,
      message: 'Refund status updated'
    });
  } catch (error) {
    console.error('Error updating refund status:', error);
    res.status(500).json({ error: 'Failed to update refund status' });
  }
});

/**
 * POST /api/orders/:orderId/tracking
 * Add order tracking
 */
router.post('/orders/:orderId/tracking', async (req, res) => {
  try {
    const { orderId } = req.params;
    const { trackingNumber, carrier, estimatedDelivery } = req.body;

    if (!trackingNumber || !carrier) {
      return res.status(400).json({ error: 'Tracking number and carrier are required' });
    }

    await paymentService.addOrderTracking(orderId, trackingNumber, carrier, estimatedDelivery);

    res.json({
      orderId,
      message: 'Tracking information added'
    });
  } catch (error) {
    console.error('Error adding order tracking:', error);
    res.status(500).json({ error: 'Failed to add tracking information' });
  }
});

/**
 * GET /api/users/:userId/order-statistics
 * Get order statistics for user
 */
router.get('/users/:userId/order-statistics', async (req, res) => {
  try {
    const { userId } = req.params;
    const stats = await paymentService.getOrderStatistics(userId);

    res.json(stats);
  } catch (error) {
    console.error('Error fetching order statistics:', error);
    res.status(500).json({ error: 'Failed to fetch order statistics' });
  }
});

export default router;
