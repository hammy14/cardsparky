/**
 * Inventory Management Routes
 * Task 1328: Inventory management routes
 */

import express from 'express';
import inventoryService from '../src/services/inventoryService.js';

const router = express.Router();

/**
 * Initialize inventory service
 */
router.post('/initialize', (req, res) => {
  try {
    inventoryService.initialize();
    res.json({ success: true, message: 'Inventory service initialized' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/inventory/items
 * Add item to inventory
 */
router.post('/items', (req, res) => {
  try {
    const itemData = req.body;

    if (!itemData.name) {
      return res.status(400).json({ error: 'Item name is required' });
    }

    const item = inventoryService.addItem(`item_${Date.now()}`, itemData);
    res.json({ success: true, item });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/inventory/items
 * Get all items
 */
router.get('/items', (req, res) => {
  try {
    const items = inventoryService.getAllItems();
    res.json({ success: true, items });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/inventory/items/:itemId
 * Get item
 */
router.get('/items/:itemId', (req, res) => {
  try {
    const item = inventoryService.getItem(req.params.itemId);

    if (!item) {
      return res.status(404).json({ error: 'Item not found' });
    }

    res.json({ success: true, item });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * PUT /api/inventory/items/:itemId/quantity
 * Update item quantity
 */
router.put('/items/:itemId/quantity', (req, res) => {
  try {
    const { quantity, reason } = req.body;

    if (quantity === undefined) {
      return res.status(400).json({ error: 'quantity is required' });
    }

    const item = inventoryService.updateItemQuantity(req.params.itemId, quantity, reason);
    res.json({ success: true, item });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/inventory/items/:itemId/increase
 * Increase item quantity
 */
router.post('/items/:itemId/increase', (req, res) => {
  try {
    const { amount, reason } = req.body;

    if (!amount) {
      return res.status(400).json({ error: 'amount is required' });
    }

    const item = inventoryService.increaseQuantity(req.params.itemId, amount, reason);
    res.json({ success: true, item });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/inventory/items/:itemId/decrease
 * Decrease item quantity
 */
router.post('/items/:itemId/decrease', (req, res) => {
  try {
    const { amount, reason } = req.body;

    if (!amount) {
      return res.status(400).json({ error: 'amount is required' });
    }

    const item = inventoryService.decreaseQuantity(req.params.itemId, amount, reason);
    res.json({ success: true, item });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/inventory/items/:itemId/move
 * Move item between locations
 */
router.post('/items/:itemId/move', (req, res) => {
  try {
    const { fromLocation, toLocation, quantity } = req.body;

    if (!fromLocation || !toLocation || !quantity) {
      return res.status(400).json({ error: 'fromLocation, toLocation, and quantity are required' });
    }

    const item = inventoryService.moveItem(req.params.itemId, fromLocation, toLocation, quantity);
    res.json({ success: true, item });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/inventory/items/category/:category
 * Get items by category
 */
router.get('/items/category/:category', (req, res) => {
  try {
    const items = inventoryService.getItemsByCategory(req.params.category);
    res.json({ success: true, items });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/inventory/items/location/:location
 * Get items by location
 */
router.get('/items/location/:location', (req, res) => {
  try {
    const items = inventoryService.getItemsByLocation(req.params.location);
    res.json({ success: true, items });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/inventory/low-stock
 * Get low stock items
 */
router.get('/low-stock', (req, res) => {
  try {
    const items = inventoryService.getLowStockItems();
    res.json({ success: true, items });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/inventory/value
 * Get inventory value
 */
router.get('/value', (req, res) => {
  try {
    const value = inventoryService.getInventoryValue();
    res.json({ success: true, value });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/inventory/stats
 * Get inventory statistics
 */
router.get('/stats', (req, res) => {
  try {
    const stats = inventoryService.getInventoryStats();
    res.json({ success: true, stats });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/inventory/alerts
 * Get alerts
 */
router.get('/alerts', (req, res) => {
  try {
    const alerts = inventoryService.getAlerts();
    res.json({ success: true, alerts });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/inventory/alerts/:alertId/resolve
 * Resolve alert
 */
router.post('/alerts/:alertId/resolve', (req, res) => {
  try {
    const alert = inventoryService.resolveAlert(req.params.alertId);
    res.json({ success: true, alert });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/inventory/transactions
 * Get transactions
 */
router.get('/transactions', (req, res) => {
  try {
    const { itemId, limit } = req.query;
    const transactions = inventoryService.getTransactions(itemId, limit);
    res.json({ success: true, transactions });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/inventory/locations
 * Get all locations
 */
router.get('/locations', (req, res) => {
  try {
    const locations = inventoryService.getAllLocations();
    res.json({ success: true, locations });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/inventory/categories
 * Get all categories
 */
router.get('/categories', (req, res) => {
  try {
    const categories = inventoryService.getAllCategories();
    res.json({ success: true, categories });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/inventory/search
 * Search items
 */
router.get('/search', (req, res) => {
  try {
    const { q } = req.query;

    if (!q) {
      return res.status(400).json({ error: 'Search query is required' });
    }

    const results = inventoryService.searchItems(q);
    res.json({ success: true, results });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/inventory/export
 * Export inventory report
 */
router.get('/export', (req, res) => {
  try {
    const report = inventoryService.exportInventoryReport();
    res.json({ success: true, report });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
