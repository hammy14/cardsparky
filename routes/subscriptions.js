/**
 * Subscription API Routes
 * Task 1205: Premium subscription management
 */

import express from 'express';
import SubscriptionService from '../src/services/subscriptionService.js';

const router = express.Router();
const subscriptionService = new SubscriptionService();

/**
 * Initialize subscription service with database config
 */
export function initializeSubscriptionRoutes(dbConfig) {
  subscriptionService.initialize(dbConfig);
}

/**
 * GET /api/subscriptions/plans
 * Get all subscription plans
 */
router.get('/plans', async (req, res) => {
  try {
    const { activeOnly = true } = req.query;
    const plans = await subscriptionService.getSubscriptionPlans(activeOnly === 'true');
    res.json(plans);
  } catch (error) {
    console.error('Error fetching plans:', error);
    res.status(500).json({ error: 'Failed to fetch plans' });
  }
});

/**
 * GET /api/subscriptions/plans/:planId
 * Get plan details
 */
router.get('/plans/:planId', async (req, res) => {
  try {
    const { planId } = req.params;
    const plan = await subscriptionService.getPlanDetails(parseInt(planId));

    if (!plan) {
      return res.status(404).json({ error: 'Plan not found' });
    }

    res.json(plan);
  } catch (error) {
    console.error('Error fetching plan details:', error);
    res.status(500).json({ error: 'Failed to fetch plan details' });
  }
});

/**
 * GET /api/subscriptions/current
 * Get seller's current subscription
 */
router.get('/current', async (req, res) => {
  try {
    const { sellerId } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const subscription = await subscriptionService.getSellerSubscription(parseInt(sellerId));
    res.json(subscription || {});
  } catch (error) {
    console.error('Error fetching subscription:', error);
    res.status(500).json({ error: 'Failed to fetch subscription' });
  }
});

/**
 * POST /api/subscriptions/subscribe
 * Subscribe to a plan
 */
router.post('/subscribe', async (req, res) => {
  try {
    const { sellerId, planId, billingCycle = 'monthly' } = req.body;

    if (!sellerId || !planId) {
      return res.status(400).json({ error: 'Seller ID and plan ID are required' });
    }

    const result = await subscriptionService.subscribeToPlan(
      parseInt(sellerId),
      parseInt(planId),
      billingCycle
    );

    res.status(201).json(result);
  } catch (error) {
    console.error('Error subscribing:', error);
    res.status(500).json({ error: error.message || 'Failed to subscribe' });
  }
});

/**
 * PUT /api/subscriptions/:subscriptionId/status
 * Update subscription status
 */
router.put('/:subscriptionId/status', async (req, res) => {
  try {
    const { subscriptionId } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ error: 'Status is required' });
    }

    const result = await subscriptionService.updateSubscriptionStatus(parseInt(subscriptionId), status);

    if (!result.success) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    res.json({ message: 'Subscription status updated' });
  } catch (error) {
    console.error('Error updating subscription:', error);
    res.status(500).json({ error: 'Failed to update subscription' });
  }
});

/**
 * DELETE /api/subscriptions/:subscriptionId
 * Cancel subscription
 */
router.delete('/:subscriptionId', async (req, res) => {
  try {
    const { subscriptionId } = req.params;
    const { reason } = req.body;

    const result = await subscriptionService.cancelSubscription(parseInt(subscriptionId), reason);

    if (!result.success) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    res.json({ message: 'Subscription cancelled' });
  } catch (error) {
    console.error('Error cancelling subscription:', error);
    res.status(500).json({ error: 'Failed to cancel subscription' });
  }
});

/**
 * POST /api/subscriptions/payments
 * Record subscription payment
 */
router.post('/payments', async (req, res) => {
  try {
    const { subscriptionId, sellerId, amount, paymentMethod, paymentReference } = req.body;

    if (!subscriptionId || !sellerId || !amount) {
      return res.status(400).json({ error: 'Subscription ID, seller ID, and amount are required' });
    }

    const result = await subscriptionService.recordPayment(
      parseInt(subscriptionId),
      parseInt(sellerId),
      amount,
      paymentMethod,
      paymentReference
    );

    res.status(201).json(result);
  } catch (error) {
    console.error('Error recording payment:', error);
    res.status(500).json({ error: error.message || 'Failed to record payment' });
  }
});

/**
 * GET /api/subscriptions/payments
 * Get payment history
 */
router.get('/payments', async (req, res) => {
  try {
    const { sellerId, limit = 20 } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const payments = await subscriptionService.getPaymentHistory(parseInt(sellerId), parseInt(limit));
    res.json(payments);
  } catch (error) {
    console.error('Error fetching payments:', error);
    res.status(500).json({ error: 'Failed to fetch payments' });
  }
});

/**
 * POST /api/subscriptions/usage
 * Track subscription usage
 */
router.post('/usage', async (req, res) => {
  try {
    const { subscriptionId, sellerId, usageData } = req.body;

    if (!subscriptionId || !sellerId) {
      return res.status(400).json({ error: 'Subscription ID and seller ID are required' });
    }

    const result = await subscriptionService.trackUsage(
      parseInt(subscriptionId),
      parseInt(sellerId),
      usageData
    );

    res.json(result);
  } catch (error) {
    console.error('Error tracking usage:', error);
    res.status(500).json({ error: 'Failed to track usage' });
  }
});

/**
 * GET /api/subscriptions/usage
 * Get current usage
 */
router.get('/usage', async (req, res) => {
  try {
    const { subscriptionId, sellerId } = req.query;

    if (!subscriptionId || !sellerId) {
      return res.status(400).json({ error: 'Subscription ID and seller ID are required' });
    }

    const usage = await subscriptionService.getCurrentUsage(parseInt(subscriptionId), parseInt(sellerId));
    res.json(usage || {});
  } catch (error) {
    console.error('Error fetching usage:', error);
    res.status(500).json({ error: 'Failed to fetch usage' });
  }
});

/**
 * POST /api/subscriptions/discount
 * Apply discount code
 */
router.post('/discount', async (req, res) => {
  try {
    const { discountCode } = req.body;

    if (!discountCode) {
      return res.status(400).json({ error: 'Discount code is required' });
    }

    const discount = await subscriptionService.applyDiscountCode(discountCode);

    if (!discount) {
      return res.status(404).json({ error: 'Invalid or expired discount code' });
    }

    res.json(discount);
  } catch (error) {
    console.error('Error applying discount:', error);
    res.status(500).json({ error: 'Failed to apply discount' });
  }
});

/**
 * GET /api/subscriptions/history
 * Get subscription history
 */
router.get('/history', async (req, res) => {
  try {
    const { sellerId } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const history = await subscriptionService.getSubscriptionHistory(parseInt(sellerId));
    res.json(history);
  } catch (error) {
    console.error('Error fetching history:', error);
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

/**
 * GET /api/subscriptions/limits
 * Check subscription limits
 */
router.get('/limits', async (req, res) => {
  try {
    const { subscriptionId, sellerId, featureType } = req.query;

    if (!subscriptionId || !sellerId || !featureType) {
      return res.status(400).json({ error: 'Subscription ID, seller ID, and feature type are required' });
    }

    const limits = await subscriptionService.checkSubscriptionLimits(
      parseInt(subscriptionId),
      parseInt(sellerId),
      featureType
    );

    res.json(limits || {});
  } catch (error) {
    console.error('Error checking limits:', error);
    res.status(500).json({ error: 'Failed to check limits' });
  }
});

export default router;
