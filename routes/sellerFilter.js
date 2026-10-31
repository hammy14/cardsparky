/**
 * Seller Filter API Routes
 * Task 1202: Verified seller filtering
 */

import express from 'express';
import SellerFilterService from '../src/services/sellerFilterService.js';

const router = express.Router();
const sellerFilterService = new SellerFilterService();

/**
 * Initialize seller filter service with database config
 */
export function initializeSellerFilterRoutes(dbConfig) {
  sellerFilterService.initialize(dbConfig);
}

/**
 * GET /api/seller-filter/verified
 * Get verified sellers
 */
router.get('/verified', async (req, res) => {
  try {
    const { limit = 50, offset = 0 } = req.query;
    const sellers = await sellerFilterService.getVerifiedSellers(parseInt(limit), parseInt(offset));
    res.json(sellers);
  } catch (error) {
    console.error('Error fetching verified sellers:', error);
    res.status(500).json({ error: 'Failed to fetch verified sellers' });
  }
});

/**
 * GET /api/seller-filter/top-rated
 * Get top rated sellers
 */
router.get('/top-rated', async (req, res) => {
  try {
    const { limit = 20 } = req.query;
    const sellers = await sellerFilterService.getTopRatedSellers(parseInt(limit));
    res.json(sellers);
  } catch (error) {
    console.error('Error fetching top rated sellers:', error);
    res.status(500).json({ error: 'Failed to fetch top rated sellers' });
  }
});

/**
 * POST /api/seller-filter/apply
 * Apply seller filters
 */
router.post('/apply', async (req, res) => {
  try {
    const { userId, filters } = req.body;

    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const sellers = await sellerFilterService.applySellerFilters(userId, filters);
    res.json(sellers);
  } catch (error) {
    console.error('Error applying filters:', error);
    res.status(500).json({ error: 'Failed to apply filters' });
  }
});

/**
 * GET /api/seller-filter/preferences
 * Get user's filter preferences
 */
router.get('/preferences', async (req, res) => {
  try {
    const { userId } = req.query;

    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const prefs = await sellerFilterService.getUserFilterPreferences(userId);
    res.json(prefs || {});
  } catch (error) {
    console.error('Error fetching preferences:', error);
    res.status(500).json({ error: 'Failed to fetch preferences' });
  }
});

/**
 * PUT /api/seller-filter/preferences
 * Update user's filter preferences
 */
router.put('/preferences', async (req, res) => {
  try {
    const { userId } = req.query;

    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const result = await sellerFilterService.updateFilterPreferences(userId, req.body);

    if (!result.success) {
      return res.status(404).json({ error: 'Preferences not found' });
    }

    res.json({ message: 'Preferences updated' });
  } catch (error) {
    console.error('Error updating preferences:', error);
    res.status(500).json({ error: 'Failed to update preferences' });
  }
});

/**
 * GET /api/seller-filter/history
 * Get filter history
 */
router.get('/history', async (req, res) => {
  try {
    const { userId, limit = 20 } = req.query;

    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const history = await sellerFilterService.getFilterHistory(userId, parseInt(limit));
    res.json(history);
  } catch (error) {
    console.error('Error fetching filter history:', error);
    res.status(500).json({ error: 'Failed to fetch filter history' });
  }
});

/**
 * POST /api/seller-filter/exclude
 * Add seller to exclude list
 */
router.post('/exclude', async (req, res) => {
  try {
    const { userId, sellerId } = req.body;

    if (!userId || !sellerId) {
      return res.status(400).json({ error: 'User ID and Seller ID are required' });
    }

    const result = await sellerFilterService.addToExcludeList(userId, sellerId);
    res.json(result);
  } catch (error) {
    console.error('Error adding to exclude list:', error);
    res.status(500).json({ error: 'Failed to add to exclude list' });
  }
});

/**
 * DELETE /api/seller-filter/exclude/:sellerId
 * Remove seller from exclude list
 */
router.delete('/exclude/:sellerId', async (req, res) => {
  try {
    const { userId } = req.query;
    const { sellerId } = req.params;

    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const result = await sellerFilterService.removeFromExcludeList(userId, parseInt(sellerId));
    res.json(result);
  } catch (error) {
    console.error('Error removing from exclude list:', error);
    res.status(500).json({ error: 'Failed to remove from exclude list' });
  }
});

/**
 * GET /api/seller-filter/verification/:sellerId
 * Get seller verification details
 */
router.get('/verification/:sellerId', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const verification = await sellerFilterService.getSellerVerification(parseInt(sellerId));

    if (!verification) {
      return res.status(404).json({ error: 'Seller not found' });
    }

    res.json(verification);
  } catch (error) {
    console.error('Error fetching verification:', error);
    res.status(500).json({ error: 'Failed to fetch verification' });
  }
});

/**
 * GET /api/seller-filter/badges/:sellerId
 * Get seller badges
 */
router.get('/badges/:sellerId', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const badges = await sellerFilterService.getSellerBadges(parseInt(sellerId));
    res.json(badges);
  } catch (error) {
    console.error('Error fetching badges:', error);
    res.status(500).json({ error: 'Failed to fetch badges' });
  }
});

export default router;
