/**
 * Developer API Routes
 * Tasks 1300-1305: Pricing, Catalog, Collection, Affiliate, Documentation, Sandbox
 */

import express from 'express';
import DeveloperAPIService from '../src/services/developerAPIService.js';

const router = express.Router();
const apiService = new DeveloperAPIService();

export function initializeDeveloperAPIRoutes(dbConfig) {
  apiService.initialize(dbConfig);
}

// ============ PRICING DATA ENDPOINTS (Task 1300) ============

/**
 * GET /api/developer/pricing/:cardId
 * Get pricing data for a card
 */
router.get('/pricing/:cardId', async (req, res) => {
  try {
    const { cardId } = req.params;
    const pricing = await apiService.getPricingData(parseInt(cardId));
    res.json(pricing);
  } catch (error) {
    console.error('Error fetching pricing:', error);
    res.status(500).json({ error: 'Failed to fetch pricing data' });
  }
});

/**
 * POST /api/developer/pricing/batch
 * Get pricing data for multiple cards
 */
router.post('/pricing/batch', async (req, res) => {
  try {
    const { cardIds } = req.body;
    
    if (!cardIds || !Array.isArray(cardIds)) {
      return res.status(400).json({ error: 'cardIds array is required' });
    }

    const pricing = await apiService.getPricingDataBatch(cardIds);
    res.json(pricing);
  } catch (error) {
    console.error('Error fetching batch pricing:', error);
    res.status(500).json({ error: 'Failed to fetch pricing data' });
  }
});

/**
 * GET /api/developer/price-history/:cardId
 * Get price history for a card
 */
router.get('/price-history/:cardId', async (req, res) => {
  try {
    const { cardId } = req.params;
    const { days = 30 } = req.query;
    
    const history = await apiService.getPriceHistory(parseInt(cardId), parseInt(days));
    res.json(history);
  } catch (error) {
    console.error('Error fetching price history:', error);
    res.status(500).json({ error: 'Failed to fetch price history' });
  }
});

// ============ CATALOG/SEARCH ENDPOINTS (Task 1301) ============

/**
 * GET /api/developer/search
 * Search catalog
 */
router.get('/search', async (req, res) => {
  try {
    const { q, year, setName, gradeMin, gradeMax, priceMin, priceMax, limit = 20, offset = 0 } = req.query;
    
    if (!q) {
      return res.status(400).json({ error: 'Search query (q) is required' });
    }

    const filters = { year, setName, gradeMin, gradeMax, priceMin, priceMax };
    const results = await apiService.searchCatalog(q, filters, parseInt(limit), parseInt(offset));
    res.json(results);
  } catch (error) {
    console.error('Error searching catalog:', error);
    res.status(500).json({ error: 'Failed to search catalog' });
  }
});

/**
 * GET /api/developer/cards/:cardId
 * Get card details
 */
router.get('/cards/:cardId', async (req, res) => {
  try {
    const { cardId } = req.params;
    const card = await apiService.getCardDetails(parseInt(cardId));
    res.json(card);
  } catch (error) {
    console.error('Error fetching card details:', error);
    res.status(500).json({ error: 'Failed to fetch card details' });
  }
});

// ============ COLLECTION MANAGEMENT ENDPOINTS (Task 1302) ============

/**
 * GET /api/developer/collection/:userId
 * Get user's collection
 */
router.get('/collection/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 20, offset = 0 } = req.query;
    
    const collection = await apiService.getUserCollection(parseInt(userId), parseInt(limit), parseInt(offset));
    res.json(collection);
  } catch (error) {
    console.error('Error fetching collection:', error);
    res.status(500).json({ error: 'Failed to fetch collection' });
  }
});

/**
 * POST /api/developer/collection/:userId
 * Add card to collection
 */
router.post('/collection/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { cardId, quantity, purchasePrice } = req.body;
    
    if (!cardId || !quantity) {
      return res.status(400).json({ error: 'cardId and quantity are required' });
    }

    const result = await apiService.addToCollection(parseInt(userId), cardId, quantity, purchasePrice);
    res.json(result);
  } catch (error) {
    console.error('Error adding to collection:', error);
    res.status(500).json({ error: 'Failed to add to collection' });
  }
});

/**
 * PUT /api/developer/collection/:itemId
 * Update collection item
 */
router.put('/collection/:itemId', async (req, res) => {
  try {
    const { itemId } = req.params;
    const { quantity, purchasePrice } = req.body;
    
    if (!quantity) {
      return res.status(400).json({ error: 'quantity is required' });
    }

    const result = await apiService.updateCollectionItem(parseInt(itemId), quantity, purchasePrice);
    res.json(result);
  } catch (error) {
    console.error('Error updating collection item:', error);
    res.status(500).json({ error: 'Failed to update collection item' });
  }
});

/**
 * DELETE /api/developer/collection/:itemId
 * Remove from collection
 */
router.delete('/collection/:itemId', async (req, res) => {
  try {
    const { itemId } = req.params;
    const result = await apiService.removeFromCollection(parseInt(itemId));
    res.json(result);
  } catch (error) {
    console.error('Error removing from collection:', error);
    res.status(500).json({ error: 'Failed to remove from collection' });
  }
});

/**
 * GET /api/developer/collection-stats/:userId
 * Get collection statistics
 */
router.get('/collection-stats/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const stats = await apiService.getCollectionStats(parseInt(userId));
    res.json(stats);
  } catch (error) {
    console.error('Error fetching collection stats:', error);
    res.status(500).json({ error: 'Failed to fetch collection stats' });
  }
});

// ============ AFFILIATE PROGRAM ENDPOINTS (Task 1303) ============

/**
 * GET /api/developer/affiliate/program
 * Get affiliate program info
 */
router.get('/affiliate/program', async (req, res) => {
  try {
    const program = await apiService.getAffiliateProgram();
    res.json(program);
  } catch (error) {
    console.error('Error fetching affiliate program:', error);
    res.status(500).json({ error: 'Failed to fetch affiliate program' });
  }
});

/**
 * GET /api/developer/affiliate/stats/:userId
 * Get affiliate stats for user
 */
router.get('/affiliate/stats/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const stats = await apiService.getAffiliateStats(parseInt(userId));
    res.json(stats);
  } catch (error) {
    console.error('Error fetching affiliate stats:', error);
    res.status(500).json({ error: 'Failed to fetch affiliate stats' });
  }
});

/**
 * POST /api/developer/affiliate/referral
 * Track affiliate referral
 */
router.post('/affiliate/referral', async (req, res) => {
  try {
    const { affiliateId, referredUserId, commission } = req.body;
    
    if (!affiliateId || !referredUserId || !commission) {
      return res.status(400).json({ error: 'affiliateId, referredUserId, and commission are required' });
    }

    const result = await apiService.trackAffiliateReferral(affiliateId, referredUserId, commission);
    res.json(result);
  } catch (error) {
    console.error('Error tracking affiliate referral:', error);
    res.status(500).json({ error: 'Failed to track affiliate referral' });
  }
});

// ============ DOCUMENTATION ENDPOINTS (Task 1304) ============

/**
 * GET /api/developer/docs
 * Get API documentation
 */
router.get('/docs', async (req, res) => {
  try {
    const docs = await apiService.getAPIDocumentation();
    res.json(docs);
  } catch (error) {
    console.error('Error fetching API documentation:', error);
    res.status(500).json({ error: 'Failed to fetch API documentation' });
  }
});

/**
 * GET /api/developer/docs/:endpoint
 * Get endpoint documentation
 */
router.get('/docs/:endpoint', async (req, res) => {
  try {
    const { endpoint } = req.params;
    const doc = await apiService.getEndpointDocumentation(endpoint);
    res.json(doc);
  } catch (error) {
    console.error('Error fetching endpoint documentation:', error);
    res.status(500).json({ error: 'Failed to fetch endpoint documentation' });
  }
});

// ============ SANDBOX ENDPOINTS (Task 1305) ============

/**
 * POST /api/developer/sandbox/session
 * Create API sandbox session
 */
router.post('/sandbox/session', async (req, res) => {
  try {
    const { userId } = req.body;
    
    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }

    const session = await apiService.createSandboxSession(userId);
    res.json(session);
  } catch (error) {
    console.error('Error creating sandbox session:', error);
    res.status(500).json({ error: 'Failed to create sandbox session' });
  }
});

/**
 * GET /api/developer/sandbox/session/:sandboxKey
 * Get sandbox session
 */
router.get('/sandbox/session/:sandboxKey', async (req, res) => {
  try {
    const { sandboxKey } = req.params;
    const session = await apiService.getSandboxSession(sandboxKey);
    res.json(session);
  } catch (error) {
    console.error('Error fetching sandbox session:', error);
    res.status(500).json({ error: 'Failed to fetch sandbox session' });
  }
});

/**
 * POST /api/developer/sandbox/test
 * Test API endpoint in sandbox
 */
router.post('/sandbox/test', async (req, res) => {
  try {
    const { sandboxKey, endpoint, method, params } = req.body;
    
    if (!sandboxKey || !endpoint || !method) {
      return res.status(400).json({ error: 'sandboxKey, endpoint, and method are required' });
    }

    const result = await apiService.testSandboxEndpoint(sandboxKey, endpoint, method, params);
    res.json(result);
  } catch (error) {
    console.error('Error testing sandbox endpoint:', error);
    res.status(500).json({ error: 'Failed to test sandbox endpoint' });
  }
});

/**
 * GET /api/developer/sandbox/logs/:sandboxKey
 * Get sandbox test logs
 */
router.get('/sandbox/logs/:sandboxKey', async (req, res) => {
  try {
    const { sandboxKey } = req.params;
    const { limit = 20 } = req.query;
    
    const logs = await apiService.getSandboxTestLogs(sandboxKey, parseInt(limit));
    res.json(logs);
  } catch (error) {
    console.error('Error fetching sandbox logs:', error);
    res.status(500).json({ error: 'Failed to fetch sandbox logs' });
  }
});

/**
 * GET /api/developer/usage-stats/:userId
 * Get API usage statistics
 */
router.get('/usage-stats/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const stats = await apiService.getAPIUsageStats(parseInt(userId));
    res.json(stats);
  } catch (error) {
    console.error('Error fetching API usage stats:', error);
    res.status(500).json({ error: 'Failed to fetch API usage stats' });
  }
});

export default router;
