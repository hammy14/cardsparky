/**
 * Featured Sellers API Routes
 * Task 1207: Featured seller program management
 */

import express from 'express';
import FeaturedSellerService from '../src/services/featuredSellerService.js';

const router = express.Router();
const featuredSellerService = new FeaturedSellerService();

/**
 * Initialize featured seller service with database config
 */
export function initializeFeaturedSellerRoutes(dbConfig) {
  featuredSellerService.initialize(dbConfig);
}

/**
 * GET /api/featured-sellers/tiers
 * Get featured seller tiers
 */
router.get('/tiers', async (req, res) => {
  try {
    const { activeOnly = true } = req.query;
    const tiers = await featuredSellerService.getFeaturedSellerTiers(activeOnly === 'true');
    res.json(tiers);
  } catch (error) {
    console.error('Error fetching tiers:', error);
    res.status(500).json({ error: 'Failed to fetch tiers' });
  }
});

/**
 * GET /api/featured-sellers/tiers/:tierId
 * Get tier details
 */
router.get('/tiers/:tierId', async (req, res) => {
  try {
    const { tierId } = req.params;
    const tier = await featuredSellerService.getTierDetails(parseInt(tierId));

    if (!tier) {
      return res.status(404).json({ error: 'Tier not found' });
    }

    res.json(tier);
  } catch (error) {
    console.error('Error fetching tier details:', error);
    res.status(500).json({ error: 'Failed to fetch tier details' });
  }
});

/**
 * GET /api/featured-sellers/status
 * Get seller's featured status
 */
router.get('/status', async (req, res) => {
  try {
    const { sellerId } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const status = await featuredSellerService.getSellerFeaturedStatus(parseInt(sellerId));
    res.json(status || {});
  } catch (error) {
    console.error('Error fetching featured status:', error);
    res.status(500).json({ error: 'Failed to fetch featured status' });
  }
});

/**
 * POST /api/featured-sellers/apply
 * Apply for featured seller program
 */
router.post('/apply', async (req, res) => {
  try {
    const { sellerId, tierId } = req.body;

    if (!sellerId || !tierId) {
      return res.status(400).json({ error: 'Seller ID and tier ID are required' });
    }

    const result = await featuredSellerService.applyForFeaturedProgram(
      parseInt(sellerId),
      parseInt(tierId)
    );

    res.status(201).json(result);
  } catch (error) {
    console.error('Error applying for featured program:', error);
    res.status(500).json({ error: error.message || 'Failed to apply for featured program' });
  }
});

/**
 * PUT /api/featured-sellers/:featuredSellerId/status
 * Update featured seller status
 */
router.put('/:featuredSellerId/status', async (req, res) => {
  try {
    const { featuredSellerId } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ error: 'Status is required' });
    }

    const result = await featuredSellerService.updateFeaturedStatus(parseInt(featuredSellerId), status);

    if (!result.success) {
      return res.status(404).json({ error: 'Featured seller not found' });
    }

    res.json({ message: 'Featured seller status updated' });
  } catch (error) {
    console.error('Error updating featured status:', error);
    res.status(500).json({ error: 'Failed to update featured status' });
  }
});

/**
 * GET /api/featured-sellers/requirements
 * Check seller requirements
 */
router.get('/requirements', async (req, res) => {
  try {
    const { featuredSellerId, sellerId } = req.query;

    if (!featuredSellerId || !sellerId) {
      return res.status(400).json({ error: 'Featured seller ID and seller ID are required' });
    }

    const requirements = await featuredSellerService.checkSellerRequirements(
      parseInt(featuredSellerId),
      parseInt(sellerId)
    );

    res.json(requirements || []);
  } catch (error) {
    console.error('Error checking requirements:', error);
    res.status(500).json({ error: 'Failed to check requirements' });
  }
});

/**
 * POST /api/featured-sellers/analytics
 * Record featured seller analytics
 */
router.post('/analytics', async (req, res) => {
  try {
    const { featuredSellerId, sellerId, analyticsData } = req.body;

    if (!featuredSellerId || !sellerId) {
      return res.status(400).json({ error: 'Featured seller ID and seller ID are required' });
    }

    const result = await featuredSellerService.recordAnalytics(
      parseInt(featuredSellerId),
      parseInt(sellerId),
      analyticsData
    );

    res.json(result);
  } catch (error) {
    console.error('Error recording analytics:', error);
    res.status(500).json({ error: 'Failed to record analytics' });
  }
});

/**
 * GET /api/featured-sellers/:featuredSellerId/analytics
 * Get featured seller analytics
 */
router.get('/:featuredSellerId/analytics', async (req, res) => {
  try {
    const { featuredSellerId } = req.params;
    const { days = 30 } = req.query;

    const analytics = await featuredSellerService.getFeaturedSellerAnalytics(
      parseInt(featuredSellerId),
      parseInt(days)
    );

    res.json(analytics);
  } catch (error) {
    console.error('Error fetching analytics:', error);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

/**
 * POST /api/featured-sellers/payments
 * Record featured seller payment
 */
router.post('/payments', async (req, res) => {
  try {
    const { featuredSellerId, sellerId, amount, paymentMethod, paymentReference } = req.body;

    if (!featuredSellerId || !sellerId || !amount) {
      return res.status(400).json({ error: 'Featured seller ID, seller ID, and amount are required' });
    }

    const result = await featuredSellerService.recordPayment(
      parseInt(featuredSellerId),
      parseInt(sellerId),
      amount,
      paymentMethod,
      paymentReference
    );

    res.status(201).json(result);
  } catch (error) {
    console.error('Error recording payment:', error);
    res.status(500).json({ error: 'Failed to record payment' });
  }
});

/**
 * GET /api/featured-sellers/payments
 * Get payment history
 */
router.get('/payments', async (req, res) => {
  try {
    const { featuredSellerId, limit = 20 } = req.query;

    if (!featuredSellerId) {
      return res.status(400).json({ error: 'Featured seller ID is required' });
    }

    const payments = await featuredSellerService.getPaymentHistory(
      parseInt(featuredSellerId),
      parseInt(limit)
    );

    res.json(payments);
  } catch (error) {
    console.error('Error fetching payments:', error);
    res.status(500).json({ error: 'Failed to fetch payments' });
  }
});

/**
 * GET /api/featured-sellers/list
 * Get featured sellers list
 */
router.get('/list', async (req, res) => {
  try {
    const { tier, limit = 50, offset = 0 } = req.query;

    const sellers = await featuredSellerService.getFeaturedSellersList(
      tier,
      parseInt(limit),
      parseInt(offset)
    );

    res.json(sellers);
  } catch (error) {
    console.error('Error fetching featured sellers list:', error);
    res.status(500).json({ error: 'Failed to fetch featured sellers list' });
  }
});

export default router;
