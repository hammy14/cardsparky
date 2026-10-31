/**
 * Seller Badges API Routes
 * Task 1199: Manage seller badges (New, Verified, Gold Star, Certified)
 */

import express from 'express';
import SellerBadgeService from '../src/services/sellerBadgeService.js';

const router = express.Router();
const badgeService = new SellerBadgeService();

/**
 * Initialize badge service with database config
 */
export function initializeSellerBadgesRoutes(dbConfig) {
  badgeService.initialize(dbConfig);
}

/**
 * GET /api/seller-badges/:sellerId
 * Get all badges for a seller
 */
router.get('/:sellerId', async (req, res) => {
  try {
    const { sellerId } = req.params;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const badges = await badgeService.getSellerBadges(sellerId);
    res.json(badges);
  } catch (error) {
    console.error('Error fetching seller badges:', error);
    res.status(500).json({ error: 'Failed to fetch badges' });
  }
});

/**
 * GET /api/seller-badges/requirements/:badgeType
 * Get requirements for a badge type
 */
router.get('/requirements/:badgeType', async (req, res) => {
  try {
    const { badgeType } = req.params;

    if (!badgeType) {
      return res.status(400).json({ error: 'Badge type is required' });
    }

    const requirements = await badgeService.getBadgeRequirements(badgeType);
    res.json(requirements);
  } catch (error) {
    console.error('Error fetching badge requirements:', error);
    res.status(500).json({ error: 'Failed to fetch requirements' });
  }
});

/**
 * POST /api/seller-badges/:sellerId/check
 * Check badge eligibility for seller
 */
router.post('/:sellerId/check', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const { badgeType } = req.body;

    if (!sellerId || !badgeType) {
      return res.status(400).json({ error: 'Seller ID and badge type are required' });
    }

    const eligibility = await badgeService.checkBadgeEligibility(sellerId, badgeType);
    res.json(eligibility);
  } catch (error) {
    console.error('Error checking badge eligibility:', error);
    res.status(500).json({ error: 'Failed to check eligibility' });
  }
});

/**
 * POST /api/seller-badges/:sellerId/award
 * Award a badge to seller (admin only)
 */
router.post('/:sellerId/award', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const { badgeType, expiresDate } = req.body;

    if (!sellerId || !badgeType) {
      return res.status(400).json({ error: 'Seller ID and badge type are required' });
    }

    const result = await badgeService.awardBadge(sellerId, badgeType, expiresDate);
    res.status(201).json(result);
  } catch (error) {
    console.error('Error awarding badge:', error);
    res.status(500).json({ error: 'Failed to award badge' });
  }
});

/**
 * POST /api/seller-badges/:sellerId/revoke
 * Revoke a badge from seller (admin only)
 */
router.post('/:sellerId/revoke', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const { badgeType, reason } = req.body;

    if (!sellerId || !badgeType) {
      return res.status(400).json({ error: 'Seller ID and badge type are required' });
    }

    const result = await badgeService.revokeBadge(sellerId, badgeType, reason);
    res.json(result);
  } catch (error) {
    console.error('Error revoking badge:', error);
    res.status(500).json({ error: 'Failed to revoke badge' });
  }
});

/**
 * GET /api/seller-badges/:sellerId/history
 * Get badge history for seller
 */
router.get('/:sellerId/history', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const { limit } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const history = await badgeService.getBadgeHistory(sellerId, parseInt(limit) || 50);
    res.json(history);
  } catch (error) {
    console.error('Error fetching badge history:', error);
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

/**
 * POST /api/seller-badges/:sellerId/update
 * Update badges for seller (check and award/revoke as needed)
 */
router.post('/:sellerId/update', async (req, res) => {
  try {
    const { sellerId } = req.params;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const results = await badgeService.updateSellerBadges(sellerId);
    res.json({ updated: true, results });
  } catch (error) {
    console.error('Error updating seller badges:', error);
    res.status(500).json({ error: 'Failed to update badges' });
  }
});

/**
 * GET /api/seller-badges/stats
 * Get badge statistics (admin only)
 */
router.get('/stats', async (req, res) => {
  try {
    const stats = await badgeService.getBadgeStatistics();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching badge statistics:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

/**
 * GET /api/seller-badges/by-badge/:badgeType
 * Get sellers with specific badge
 */
router.get('/by-badge/:badgeType', async (req, res) => {
  try {
    const { badgeType } = req.params;
    const { limit } = req.query;

    if (!badgeType) {
      return res.status(400).json({ error: 'Badge type is required' });
    }

    const sellers = await badgeService.getSellersByBadge(badgeType, parseInt(limit) || 100);
    res.json(sellers);
  } catch (error) {
    console.error('Error fetching sellers by badge:', error);
    res.status(500).json({ error: 'Failed to fetch sellers' });
  }
});

export default router;
