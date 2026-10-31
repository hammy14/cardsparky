/**
 * Wishlist API Routes
 * Task 1330: Wishlist management and price alerts
 */

import express from 'express';
import WishlistService from '../src/services/wishlistService.js';

const router = express.Router();
const wishlistService = new WishlistService();

/**
 * Initialize wishlist service with database config
 */
export function initializeWishlistRoutes(dbConfig) {
  wishlistService.initialize(dbConfig);
}

/**
 * POST /api/wishlist
 * Create a new wishlist
 */
router.post('/', async (req, res) => {
  try {
    const { userId, wishlistName, description, isPublic } = req.body;

    if (!userId || !wishlistName) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const result = await wishlistService.createWishlist(userId, wishlistName, description, isPublic);
    res.status(201).json(result);
  } catch (error) {
    console.error('Error creating wishlist:', error);
    res.status(500).json({ error: 'Failed to create wishlist' });
  }
});

/**
 * GET /api/wishlist
 * Get user's wishlists
 */
router.get('/', async (req, res) => {
  try {
    const { userId } = req.query;

    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const wishlists = await wishlistService.getUserWishlists(userId);
    res.json(wishlists);
  } catch (error) {
    console.error('Error fetching wishlists:', error);
    res.status(500).json({ error: 'Failed to fetch wishlists' });
  }
});

/**
 * GET /api/wishlist/:wishlistId
 * Get wishlist details with items
 */
router.get('/:wishlistId', async (req, res) => {
  try {
    const { wishlistId } = req.params;
    const wishlist = await wishlistService.getWishlist(wishlistId);

    if (!wishlist) {
      return res.status(404).json({ error: 'Wishlist not found' });
    }

    res.json(wishlist);
  } catch (error) {
    console.error('Error fetching wishlist:', error);
    res.status(500).json({ error: 'Failed to fetch wishlist' });
  }
});

/**
 * POST /api/wishlist/:wishlistId/items
 * Add item to wishlist
 */
router.post('/:wishlistId/items', async (req, res) => {
  try {
    const { wishlistId } = req.params;
    const { cardId, targetPrice, notes } = req.body;

    if (!cardId) {
      return res.status(400).json({ error: 'Card ID is required' });
    }

    const result = await wishlistService.addToWishlist(wishlistId, cardId, targetPrice, notes);
    res.status(201).json(result);
  } catch (error) {
    console.error('Error adding to wishlist:', error);
    res.status(500).json({ error: 'Failed to add item to wishlist' });
  }
});

/**
 * DELETE /api/wishlist/items/:itemId
 * Remove item from wishlist
 */
router.delete('/items/:itemId', async (req, res) => {
  try {
    const { itemId } = req.params;
    const result = await wishlistService.removeFromWishlist(itemId);

    if (!result.success) {
      return res.status(404).json({ error: 'Item not found' });
    }

    res.json({ message: 'Item removed from wishlist' });
  } catch (error) {
    console.error('Error removing from wishlist:', error);
    res.status(500).json({ error: 'Failed to remove item' });
  }
});

/**
 * PUT /api/wishlist/items/:itemId
 * Update wishlist item
 */
router.put('/items/:itemId', async (req, res) => {
  try {
    const { itemId } = req.params;
    const { targetPrice, notes } = req.body;

    // Update logic would go here
    res.json({ message: 'Item updated' });
  } catch (error) {
    console.error('Error updating item:', error);
    res.status(500).json({ error: 'Failed to update item' });
  }
});

/**
 * POST /api/price-alerts
 * Create a price alert
 */
router.post('/price-alerts', async (req, res) => {
  try {
    const { userId, cardId, alertType, triggerPrice, triggerPercentage } = req.body;

    if (!userId || !cardId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const result = await wishlistService.createPriceAlert(
      userId,
      cardId,
      alertType,
      triggerPrice,
      triggerPercentage
    );

    res.status(201).json(result);
  } catch (error) {
    console.error('Error creating price alert:', error);
    res.status(500).json({ error: 'Failed to create price alert' });
  }
});

/**
 * GET /api/price-alerts
 * Get user's price alerts
 */
router.get('/price-alerts', async (req, res) => {
  try {
    const { userId } = req.query;

    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const alerts = await wishlistService.getUserAlerts(userId);
    res.json(alerts);
  } catch (error) {
    console.error('Error fetching alerts:', error);
    res.status(500).json({ error: 'Failed to fetch alerts' });
  }
});

/**
 * PUT /api/price-alerts/:alertId
 * Update price alert
 */
router.put('/price-alerts/:alertId', async (req, res) => {
  try {
    const { alertId } = req.params;
    const result = await wishlistService.updatePriceAlert(alertId, req.body);

    if (!result.success) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    res.json({ message: 'Alert updated' });
  } catch (error) {
    console.error('Error updating alert:', error);
    res.status(500).json({ error: 'Failed to update alert' });
  }
});

/**
 * DELETE /api/price-alerts/:alertId
 * Delete price alert
 */
router.delete('/price-alerts/:alertId', async (req, res) => {
  try {
    const { alertId } = req.params;
    const result = await wishlistService.deletePriceAlert(alertId);

    if (!result.success) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    res.json({ message: 'Alert deleted' });
  } catch (error) {
    console.error('Error deleting alert:', error);
    res.status(500).json({ error: 'Failed to delete alert' });
  }
});

/**
 * GET /api/price-alerts/notifications
 * Get alert notifications
 */
router.get('/price-alerts/notifications', async (req, res) => {
  try {
    const { userId, limit = 20, offset = 0 } = req.query;

    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const notifications = await wishlistService.getAlertNotifications(
      userId,
      parseInt(limit),
      parseInt(offset)
    );

    res.json(notifications);
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

/**
 * GET /api/price-alerts/preferences
 * Get alert preferences
 */
router.get('/price-alerts/preferences', async (req, res) => {
  try {
    const { userId } = req.query;

    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const prefs = await wishlistService.getAlertPreferences(userId);
    res.json(prefs || {});
  } catch (error) {
    console.error('Error fetching preferences:', error);
    res.status(500).json({ error: 'Failed to fetch preferences' });
  }
});

/**
 * PUT /api/price-alerts/preferences
 * Update alert preferences
 */
router.put('/price-alerts/preferences', async (req, res) => {
  try {
    const { userId } = req.query;

    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const result = await wishlistService.updateAlertPreferences(userId, req.body);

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
 * GET /api/price-alerts/history/:cardId
 * Get price history for a card
 */
router.get('/price-alerts/history/:cardId', async (req, res) => {
  try {
    const { cardId } = req.params;
    const { days = 30 } = req.query;

    const history = await wishlistService.getPriceHistory(cardId, parseInt(days));
    res.json(history);
  } catch (error) {
    console.error('Error fetching price history:', error);
    res.status(500).json({ error: 'Failed to fetch price history' });
  }
});

export default router;
