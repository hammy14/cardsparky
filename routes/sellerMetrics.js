/**
 * Seller Metrics API Routes
 * Task 1203: Seller performance metrics
 */

import express from 'express';
import SellerMetricsService from '../src/services/sellerMetricsService.js';

const router = express.Router();
const sellerMetricsService = new SellerMetricsService();

/**
 * Initialize seller metrics service with database config
 */
export function initializeSellerMetricsRoutes(dbConfig) {
  sellerMetricsService.initialize(dbConfig);
}

/**
 * GET /api/seller-metrics/:sellerId
 * Get seller metrics
 */
router.get('/:sellerId', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const metrics = await sellerMetricsService.getSellerMetrics(parseInt(sellerId));

    if (!metrics) {
      return res.status(404).json({ error: 'Metrics not found' });
    }

    res.json(metrics);
  } catch (error) {
    console.error('Error fetching seller metrics:', error);
    res.status(500).json({ error: 'Failed to fetch metrics' });
  }
});

/**
 * PUT /api/seller-metrics/:sellerId
 * Update seller metrics
 */
router.put('/:sellerId', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const result = await sellerMetricsService.updateSellerMetrics(parseInt(sellerId), req.body);

    if (!result.success) {
      return res.status(404).json({ error: 'Metrics not found' });
    }

    res.json({ message: 'Metrics updated' });
  } catch (error) {
    console.error('Error updating metrics:', error);
    res.status(500).json({ error: 'Failed to update metrics' });
  }
});

/**
 * GET /api/seller-metrics/:sellerId/history
 * Get metrics history
 */
router.get('/:sellerId/history', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const { days = 30 } = req.query;
    const history = await sellerMetricsService.getMetricsHistory(parseInt(sellerId), parseInt(days));
    res.json(history);
  } catch (error) {
    console.error('Error fetching metrics history:', error);
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

/**
 * GET /api/seller-metrics/:sellerId/trends
 * Get performance trends
 */
router.get('/:sellerId/trends', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const { days = 30 } = req.query;
    const trends = await sellerMetricsService.calculatePerformanceTrends(parseInt(sellerId), parseInt(days));
    res.json(trends);
  } catch (error) {
    console.error('Error calculating trends:', error);
    res.status(500).json({ error: 'Failed to calculate trends' });
  }
});

/**
 * GET /api/seller-metrics/:sellerId/categories
 * Get category performance
 */
router.get('/:sellerId/categories', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const categories = await sellerMetricsService.getCategoryPerformance(parseInt(sellerId));
    res.json(categories);
  } catch (error) {
    console.error('Error fetching category performance:', error);
    res.status(500).json({ error: 'Failed to fetch category performance' });
  }
});

/**
 * PUT /api/seller-metrics/:sellerId/categories/:category
 * Update category performance
 */
router.put('/:sellerId/categories/:category', async (req, res) => {
  try {
    const { sellerId, category } = req.params;
    const result = await sellerMetricsService.updateCategoryPerformance(
      parseInt(sellerId),
      category,
      req.body
    );

    if (!result.success) {
      return res.status(404).json({ error: 'Category not found' });
    }

    res.json({ message: 'Category performance updated' });
  } catch (error) {
    console.error('Error updating category performance:', error);
    res.status(500).json({ error: 'Failed to update category performance' });
  }
});

/**
 * GET /api/seller-metrics/top-performers
 * Get top performing sellers
 */
router.get('/top-performers', async (req, res) => {
  try {
    const { limit = 20 } = req.query;
    const sellers = await sellerMetricsService.getTopPerformingSellers(parseInt(limit));
    res.json(sellers);
  } catch (error) {
    console.error('Error fetching top performers:', error);
    res.status(500).json({ error: 'Failed to fetch top performers' });
  }
});

/**
 * POST /api/seller-metrics/compare
 * Compare multiple sellers
 */
router.post('/compare', async (req, res) => {
  try {
    const { sellerIds } = req.body;

    if (!sellerIds || !Array.isArray(sellerIds)) {
      return res.status(400).json({ error: 'Seller IDs array is required' });
    }

    const comparison = await sellerMetricsService.getSellerComparison(sellerIds);
    res.json(comparison);
  } catch (error) {
    console.error('Error comparing sellers:', error);
    res.status(500).json({ error: 'Failed to compare sellers' });
  }
});

export default router;
