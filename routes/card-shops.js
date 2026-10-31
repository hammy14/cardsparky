/**
 * Card Shop Routes
 * Handles card shop directory, reviews, ratings, and location-based features
 * Tasks: 1272-1274
 */

const express = require('express');
const router = express.Router();
const CardShopService = require('../src/services/cardShopService');
const { authenticate } = require('../middleware/auth');

// Create shop (admin only)
router.post('/', authenticate, async (req, res) => {
  try {
    const shop = await CardShopService.createShop(req.body);
    res.status(201).json(shop);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get all shops
router.get('/', async (req, res) => {
  try {
    const limit = req.query.limit || 100;
    const offset = req.query.offset || 0;
    const shops = await CardShopService.getAllShops(limit, offset);
    res.json(shops);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get shops by location
router.get('/location/:city/:state', async (req, res) => {
  try {
    const shops = await CardShopService.getShopsByLocation(req.params.city, req.params.state);
    res.json(shops);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get shops near me
router.get('/near-me', async (req, res) => {
  try {
    const shops = await CardShopService.getShopsNearMe(
      req.query.latitude,
      req.query.longitude,
      req.query.radius || 25
    );
    res.json(shops);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get shop by ID
router.get('/:shopId', async (req, res) => {
  try {
    const shop = await CardShopService.getShop(req.params.shopId);
    if (!shop) {
      return res.status(404).json({ error: 'Shop not found' });
    }
    res.json(shop);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update shop
router.put('/:shopId', authenticate, async (req, res) => {
  try {
    const shop = await CardShopService.updateShop(req.params.shopId, req.body);
    res.json(shop);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Delete shop
router.delete('/:shopId', authenticate, async (req, res) => {
  try {
    await CardShopService.deleteShop(req.params.shopId);
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Create review
router.post('/:shopId/reviews', authenticate, async (req, res) => {
  try {
    const review = await CardShopService.createReview(req.user.id, req.params.shopId, req.body);
    res.status(201).json(review);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get shop reviews
router.get('/:shopId/reviews', async (req, res) => {
  try {
    const limit = req.query.limit || 50;
    const offset = req.query.offset || 0;
    const reviews = await CardShopService.getShopReviews(req.params.shopId, limit, offset);
    res.json(reviews);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get user's review for shop
router.get('/:shopId/reviews/user', authenticate, async (req, res) => {
  try {
    const review = await CardShopService.getUserReview(req.user.id, req.params.shopId);
    res.json(review);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update review
router.put('/reviews/:reviewId', authenticate, async (req, res) => {
  try {
    const review = await CardShopService.updateReview(req.params.reviewId, req.body);
    res.json(review);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Delete review
router.delete('/reviews/:reviewId', authenticate, async (req, res) => {
  try {
    await CardShopService.deleteReview(req.params.reviewId);
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get shop statistics
router.get('/:shopId/stats', async (req, res) => {
  try {
    const stats = await CardShopService.getShopStats(req.params.shopId);
    res.json(stats);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get top rated shops
router.get('/top-rated', async (req, res) => {
  try {
    const limit = req.query.limit || 20;
    const shops = await CardShopService.getTopRatedShops(limit);
    res.json(shops);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Search shops
router.get('/search', async (req, res) => {
  try {
    const shops = await CardShopService.searchShops(req.query.q, req.query);
    res.json(shops);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
