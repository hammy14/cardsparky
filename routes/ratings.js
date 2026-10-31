/**
 * Enhanced Rating System Routes
 * Task 1331: Enhanced rating system routes
 */

import express from 'express';
import ratingService from '../src/services/ratingService.js';

const router = express.Router();

/**
 * Initialize rating service
 */
router.post('/initialize', (req, res) => {
  try {
    ratingService.initialize();
    res.json({ success: true, message: 'Rating service initialized' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/ratings
 * Submit rating
 */
router.post('/', (req, res) => {
  try {
    const { itemId, userId, rating } = req.body;

    if (!itemId || !userId || !rating) {
      return res.status(400).json({ error: 'itemId, userId, and rating are required' });
    }

    const submittedRating = ratingService.submitRating(itemId, userId, rating);
    res.json({ success: true, rating: submittedRating });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/ratings/:ratingId
 * Get rating
 */
router.get('/:ratingId', (req, res) => {
  try {
    const rating = ratingService.getRating(req.params.ratingId);

    if (!rating) {
      return res.status(404).json({ error: 'Rating not found' });
    }

    res.json({ success: true, rating });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/ratings/item/:itemId
 * Get item ratings
 */
router.get('/item/:itemId', (req, res) => {
  try {
    const { sortBy, limit, offset, minRating, maxRating } = req.query;

    const ratings = ratingService.getItemRatings(req.params.itemId, {
      sortBy: sortBy || 'recent',
      limit: parseInt(limit) || 10,
      offset: parseInt(offset) || 0,
      minRating: parseInt(minRating) || 0,
      maxRating: parseInt(maxRating) || 5
    });

    res.json({ success: true, ratings });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/ratings/item/:itemId/summary
 * Get item rating summary
 */
router.get('/item/:itemId/summary', (req, res) => {
  try {
    const summary = ratingService.getItemRatingSummary(req.params.itemId);
    res.json({ success: true, summary });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/ratings/:ratingId/helpful
 * Mark rating as helpful
 */
router.post('/:ratingId/helpful', (req, res) => {
  try {
    const rating = ratingService.markHelpful(req.params.ratingId);
    res.json({ success: true, rating });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/ratings/:ratingId/unhelpful
 * Mark rating as unhelpful
 */
router.post('/:ratingId/unhelpful', (req, res) => {
  try {
    const rating = ratingService.markUnhelpful(req.params.ratingId);
    res.json({ success: true, rating });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/ratings/:ratingId/report
 * Report rating
 */
router.post('/:ratingId/report', (req, res) => {
  try {
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({ error: 'reason is required' });
    }

    const rating = ratingService.reportRating(req.params.ratingId, reason);
    res.json({ success: true, rating });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * PUT /api/ratings/:ratingId
 * Update rating
 */
router.put('/:ratingId', (req, res) => {
  try {
    const updates = req.body;
    const rating = ratingService.updateRating(req.params.ratingId, updates);
    res.json({ success: true, rating });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * DELETE /api/ratings/:ratingId
 * Delete rating
 */
router.delete('/:ratingId', (req, res) => {
  try {
    const result = ratingService.deleteRating(req.params.ratingId);
    res.json({ success: true, result });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/ratings/user/:userId/item/:itemId
 * Get user rating for item
 */
router.get('/user/:userId/item/:itemId', (req, res) => {
  try {
    const rating = ratingService.getUserRatingForItem(req.params.userId, req.params.itemId);
    res.json({ success: true, rating });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/ratings/user/:userId
 * Get user ratings
 */
router.get('/user/:userId', (req, res) => {
  try {
    const { limit } = req.query;
    const ratings = ratingService.getUserRatings(req.params.userId, parseInt(limit) || 10);
    res.json({ success: true, ratings });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/ratings/verified/:itemId
 * Get verified ratings
 */
router.get('/verified/:itemId', (req, res) => {
  try {
    const { limit } = req.query;
    const ratings = ratingService.getVerifiedRatings(req.params.itemId, parseInt(limit) || 10);
    res.json({ success: true, ratings });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/ratings/top-rated
 * Get top rated items
 */
router.get('/top-rated', (req, res) => {
  try {
    const { limit } = req.query;
    const items = ratingService.getTopRatedItems(parseInt(limit) || 10);
    res.json({ success: true, items });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/ratings/criteria
 * Get rating criteria
 */
router.get('/criteria', (req, res) => {
  try {
    const criteria = ratingService.getRatingCriteria();
    res.json({ success: true, criteria });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/ratings/statistics
 * Get rating statistics
 */
router.get('/statistics', (req, res) => {
  try {
    const stats = ratingService.getRatingStatistics();
    res.json({ success: true, stats });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/ratings/moderation
 * Get ratings needing moderation
 */
router.get('/moderation', (req, res) => {
  try {
    const ratings = ratingService.getRatingsNeedingModeration();
    res.json({ success: true, ratings });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/ratings/:ratingId/approve
 * Approve rating
 */
router.post('/:ratingId/approve', (req, res) => {
  try {
    const rating = ratingService.approveRating(req.params.ratingId);
    res.json({ success: true, rating });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/ratings/:ratingId/reject
 * Reject rating
 */
router.post('/:ratingId/reject', (req, res) => {
  try {
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({ error: 'reason is required' });
    }

    const rating = ratingService.rejectRating(req.params.ratingId, reason);
    res.json({ success: true, rating });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
