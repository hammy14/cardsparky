/**
 * Developer API Routes
 * Handles public API design, documentation, and management
 * Tasks: 1298-1299
 */

const express = require('express');
const router = express.Router();
const DeveloperApiService = require('../src/services/developerApiService');
const { authenticate } = require('../middleware/auth');

// Create API endpoint (admin only)
router.post('/endpoints', authenticate, async (req, res) => {
  try {
    const endpoint = await DeveloperApiService.createApiEndpoint(req.body);
    res.status(201).json(endpoint);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get API endpoint
router.get('/endpoints/:endpointId', async (req, res) => {
  try {
    const endpoint = await DeveloperApiService.getApiEndpoint(req.params.endpointId);
    if (!endpoint) {
      return res.status(404).json({ error: 'API endpoint not found' });
    }
    res.json(endpoint);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get all API endpoints
router.get('/endpoints', async (req, res) => {
  try {
    const endpoints = await DeveloperApiService.getAllApiEndpoints();
    res.json(endpoints);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Create developer API key
router.post('/keys', authenticate, async (req, res) => {
  try {
    const apiKey = await DeveloperApiService.createDeveloperApiKey(req.user.id, req.body);
    res.status(201).json(apiKey);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get developer API key
router.get('/keys/:apiKey', async (req, res) => {
  try {
    const key = await DeveloperApiService.getDeveloperApiKey(req.params.apiKey);
    if (!key) {
      return res.status(404).json({ error: 'API key not found' });
    }
    res.json(key);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get user developer API keys
router.get('/user/keys', authenticate, async (req, res) => {
  try {
    const keys = await DeveloperApiService.getUserDeveloperApiKeys(req.user.id);
    res.json(keys);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Disable developer API key
router.put('/keys/:keyId/disable', authenticate, async (req, res) => {
  try {
    await DeveloperApiService.disableDeveloperApiKey(req.params.keyId);
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Delete developer API key
router.delete('/keys/:keyId', authenticate, async (req, res) => {
  try {
    await DeveloperApiService.deleteDeveloperApiKey(req.params.keyId);
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Create API documentation
router.post('/documentation', authenticate, async (req, res) => {
  try {
    const doc = await DeveloperApiService.createApiDocumentation(req.body);
    res.status(201).json(doc);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get API documentation
router.get('/documentation/:docId', async (req, res) => {
  try {
    const doc = await DeveloperApiService.getApiDocumentation(req.params.docId);
    if (!doc) {
      return res.status(404).json({ error: 'Documentation not found' });
    }
    res.json(doc);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get API documentation by category
router.get('/documentation/category/:category', async (req, res) => {
  try {
    const docs = await DeveloperApiService.getApiDocumentationByCategory(req.params.category);
    res.json(docs);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get all API documentation
router.get('/documentation', async (req, res) => {
  try {
    const docs = await DeveloperApiService.getAllApiDocumentation();
    res.json(docs);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Create API sandbox
router.post('/sandboxes', authenticate, async (req, res) => {
  try {
    const sandbox = await DeveloperApiService.createApiSandbox(req.user.id, req.body);
    res.status(201).json(sandbox);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get user API sandboxes
router.get('/user/sandboxes', authenticate, async (req, res) => {
  try {
    const sandboxes = await DeveloperApiService.getUserApiSandboxes(req.user.id);
    res.json(sandboxes);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get API sandbox
router.get('/sandboxes/:sandboxId', async (req, res) => {
  try {
    const sandbox = await DeveloperApiService.getApiSandbox(req.params.sandboxId);
    if (!sandbox) {
      return res.status(404).json({ error: 'API sandbox not found' });
    }
    res.json(sandbox);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Log API call
router.post('/log-call', async (req, res) => {
  try {
    const log = await DeveloperApiService.logApiCall(
      req.body.apiKeyId,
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

// Get API usage statistics
router.get('/usage/:apiKeyId', authenticate, async (req, res) => {
  try {
    const days = req.query.days || 30;
    const stats = await DeveloperApiService.getApiUsageStats(req.params.apiKeyId, days);
    res.json(stats);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get API statistics
router.get('/stats', async (req, res) => {
  try {
    const stats = await DeveloperApiService.getApiStats();
    res.json(stats);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
