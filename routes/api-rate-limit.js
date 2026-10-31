/**
 * API Rate Limiting Routes
 * Handles API rate limiting, monitoring, and quota management
 * Task: 1267
 */

const express = require('express');
const router = express.Router();
const ApiRateLimitService = require('../src/services/apiRateLimitService');
const { authenticate } = require('../middleware/auth');

// Create API key
router.post('/keys', authenticate, async (req, res) => {
  try {
    const apiKey = await ApiRateLimitService.createApiKey(req.user.id, req.body);
    res.status(201).json(apiKey);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get user API keys
router.get('/keys', authenticate, async (req, res) => {
  try {
    const keys = await ApiRateLimitService.getUserApiKeys(req.user.id);
    res.json(keys);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Check rate limit
router.post('/check-limit', async (req, res) => {
  try {
    const result = await ApiRateLimitService.checkRateLimit(req.body.apiKey);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Log API request
router.post('/log-request', async (req, res) => {
  try {
    const log = await ApiRateLimitService.logRequest(
      req.body.apiKey,
      req.body.endpoint,
      req.body.method,
      req.body.statusCode,
      req.body.responseTime
    );
    res.status(201).json(log);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get API usage
router.get('/usage/:apiKeyId', authenticate, async (req, res) => {
  try {
    const days = req.query.days || 30;
    const usage = await ApiRateLimitService.getApiUsage(req.params.apiKeyId, days);
    res.json(usage);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get API statistics
router.get('/stats/:apiKeyId', authenticate, async (req, res) => {
  try {
    const stats = await ApiRateLimitService.getApiStats(req.params.apiKeyId);
    res.json(stats);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get endpoint statistics
router.get('/endpoint-stats/:apiKeyId', authenticate, async (req, res) => {
  try {
    const stats = await ApiRateLimitService.getEndpointStats(req.params.apiKeyId);
    res.json(stats);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update rate limit
router.put('/keys/:apiKeyId/rate-limit', authenticate, async (req, res) => {
  try {
    await ApiRateLimitService.updateRateLimit(req.params.apiKeyId, req.body.newLimit);
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Disable API key
router.put('/keys/:apiKeyId/disable', authenticate, async (req, res) => {
  try {
    await ApiRateLimitService.disableApiKey(req.params.apiKeyId);
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Enable API key
router.put('/keys/:apiKeyId/enable', authenticate, async (req, res) => {
  try {
    await ApiRateLimitService.enableApiKey(req.params.apiKeyId);
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Delete API key
router.delete('/keys/:apiKeyId', authenticate, async (req, res) => {
  try {
    await ApiRateLimitService.deleteApiKey(req.params.apiKeyId);
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get rate limit alerts
router.get('/alerts', async (req, res) => {
  try {
    const alerts = await ApiRateLimitService.getRateLimitAlerts();
    res.json(alerts);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get API health
router.get('/health', async (req, res) => {
  try {
    const health = await ApiRateLimitService.getApiHealth();
    res.json(health);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get top endpoints
router.get('/top-endpoints', async (req, res) => {
  try {
    const limit = req.query.limit || 10;
    const endpoints = await ApiRateLimitService.getTopEndpoints(limit);
    res.json(endpoints);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get slowest endpoints
router.get('/slowest-endpoints', async (req, res) => {
  try {
    const limit = req.query.limit || 10;
    const endpoints = await ApiRateLimitService.getSlowestEndpoints(limit);
    res.json(endpoints);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
