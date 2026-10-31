const express = require('express');
const router = express.Router();
const InvestmentAlertService = require('../src/services/investmentAlertService');

let investmentAlertService;

// Initialize service
router.use((req, res, next) => {
  if (!investmentAlertService) {
    investmentAlertService = new InvestmentAlertService();
    investmentAlertService.initialize(req.app.locals.dbConfig);
  }
  next();
});

/**
 * POST /api/investment-alerts/create
 * Implement investment alerts
 */
router.post('/create', async (req, res) => {
  try {
    const { userId, alertType, cardId, targetValue, condition, isActive } = req.body;

    if (!userId || !alertType) {
      return res.status(400).json({ 
        error: 'User ID and alert type are required' 
      });
    }

    const alert = await investmentAlertService.createAlert(userId, {
      alertType,
      cardId,
      targetValue,
      condition,
      isActive
    });

    res.status(201).json(alert);
  } catch (error) {
    console.error('Error creating alert:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/investment-alerts/user/:userId
 * Get user alerts
 */
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { alertType, isActive = true, limit = 50, offset = 0 } = req.query;

    const alerts = await investmentAlertService.getUserAlerts(userId, {
      alertType,
      isActive: isActive === 'true',
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json(alerts);
  } catch (error) {
    console.error('Error fetching user alerts:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * PUT /api/investment-alerts/:alertId
 * Update alert
 */
router.put('/:alertId', async (req, res) => {
  try {
    const { alertId } = req.params;
    const { targetValue, condition, isActive } = req.body;

    const alert = await investmentAlertService.updateAlert(alertId, {
      targetValue,
      condition,
      isActive
    });

    res.json(alert);
  } catch (error) {
    console.error('Error updating alert:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * DELETE /api/investment-alerts/:alertId
 * Delete alert
 */
router.delete('/:alertId', async (req, res) => {
  try {
    const { alertId } = req.params;

    const result = await investmentAlertService.deleteAlert(alertId);
    res.json(result);
  } catch (error) {
    console.error('Error deleting alert:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/investment-alerts/check-and-trigger
 * Check and trigger alerts
 */
router.post('/check-and-trigger', async (req, res) => {
  try {
    const triggeredAlerts = await investmentAlertService.checkAndTriggerAlerts();
    res.json(triggeredAlerts);
  } catch (error) {
    console.error('Error checking alerts:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/investment-alerts/history/:userId
 * Get alert history
 */
router.get('/history/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 50 } = req.query;

    const history = await investmentAlertService.getAlertHistory(userId, parseInt(limit));
    res.json(history);
  } catch (error) {
    console.error('Error fetching alert history:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/investment-alerts/stats/:userId
 * Get alert statistics
 */
router.get('/stats/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const stats = await investmentAlertService.getAlertStats(userId);
    res.json(stats);
  } catch (error) {
    console.error('Error fetching alert stats:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/investment-alerts/notify
 * Send alert notification
 */
router.post('/notify', async (req, res) => {
  try {
    const { alertId, userId, message } = req.body;

    if (!alertId || !userId || !message) {
      return res.status(400).json({ 
        error: 'Alert ID, user ID, and message are required' 
      });
    }

    const notification = await investmentAlertService.sendAlertNotification(alertId, userId, message);
    res.status(201).json(notification);
  } catch (error) {
    console.error('Error sending notification:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/investment-alerts/recommendations/:userId
 * Get alert recommendations
 */
router.get('/recommendations/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const recommendations = await investmentAlertService.getAlertRecommendations(userId);
    res.json(recommendations);
  } catch (error) {
    console.error('Error fetching recommendations:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/investment-alerts/batch-create
 * Batch create alerts
 */
router.post('/batch-create', async (req, res) => {
  try {
    const { userId, alertsList = [] } = req.body;

    if (!userId || alertsList.length === 0) {
      return res.status(400).json({ 
        error: 'User ID and alerts list are required' 
      });
    }

    const createdAlerts = await investmentAlertService.batchCreateAlerts(userId, alertsList);
    res.status(201).json(createdAlerts);
  } catch (error) {
    console.error('Error batch creating alerts:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
