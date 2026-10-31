/**
 * API Keys API Routes
 * Task 1216: API access management
 */

import express from 'express';
import ApiKeyService from '../src/services/apiKeyService.js';

const router = express.Router();
const apiKeyService = new ApiKeyService();

export function initializeApiKeyRoutes(dbConfig) {
  apiKeyService.initialize(dbConfig);
}

router.post('/keys', async (req, res) => {
  try {
    const { sellerId, keyName, permissions } = req.body;
    if (!sellerId || !keyName) return res.status(400).json({ error: 'Missing required fields' });
    const key = await apiKeyService.createApiKey(parseInt(sellerId), keyName, permissions || []);
    res.status(201).json(key);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to create API key' });
  }
});

router.get('/keys', async (req, res) => {
  try {
    const { sellerId } = req.query;
    if (!sellerId) return res.status(400).json({ error: 'Seller ID required' });
    const keys = await apiKeyService.getApiKeys(parseInt(sellerId));
    res.json(keys);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch API keys' });
  }
});

router.delete('/keys/:keyId', async (req, res) => {
  try {
    const { keyId } = req.params;
    const result = await apiKeyService.revokeApiKey(parseInt(keyId));
    res.json(result);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to revoke API key' });
  }
});

router.get('/usage', async (req, res) => {
  try {
    const { sellerId, days = 30 } = req.query;
    if (!sellerId) return res.status(400).json({ error: 'Seller ID required' });
    const usage = await apiKeyService.getApiUsage(parseInt(sellerId), parseInt(days));
    res.json(usage);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch API usage' });
  }
});

export default router;
