const express = require('express');
const router = express.Router();
const MarketIndexService = require('../src/services/marketIndexService');

let marketIndexService;

// Initialize service
router.use((req, res, next) => {
  if (!marketIndexService) {
    marketIndexService = new MarketIndexService();
    marketIndexService.initialize(req.app.locals.dbConfig);
  }
  next();
});

/**
 * GET /api/market-indexes/player
 * Build player/character market indexes
 */
router.get('/player', async (req, res) => {
  try {
    const { sport = 'baseball', timeframe = '30d', limit = 100 } = req.query;

    const indexes = await marketIndexService.buildPlayerIndexes({
      sport,
      timeframe,
      limit: parseInt(limit)
    });

    res.json(indexes);
  } catch (error) {
    console.error('Error building player indexes:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/market-indexes/segment
 * Implement market segment indexes
 */
router.get('/segment', async (req, res) => {
  try {
    const { segment = 'vintage', timeframe = '30d' } = req.query;

    const indexes = await marketIndexService.buildSegmentIndexes({
      segment,
      timeframe
    });

    res.json(indexes);
  } catch (error) {
    console.error('Error building segment indexes:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/market-indexes/trends
 * Get market index trends
 */
router.get('/trends', async (req, res) => {
  try {
    const { timeframe = '30d' } = req.query;

    const trends = await marketIndexService.getMarketTrends(timeframe);
    res.json(trends);
  } catch (error) {
    console.error('Error fetching market trends:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/market-indexes/:indexId
 * Get market index by ID
 */
router.get('/:indexId', async (req, res) => {
  try {
    const { indexId } = req.params;

    const index = await marketIndexService.getMarketIndex(indexId);
    res.json(index);
  } catch (error) {
    console.error('Error fetching market index:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/market-indexes/:indexId/historical
 * Get historical market data
 */
router.get('/:indexId/historical', async (req, res) => {
  try {
    const { indexId } = req.params;
    const { timeframe = '1y' } = req.query;

    const data = await marketIndexService.getHistoricalData(indexId, timeframe);
    res.json(data);
  } catch (error) {
    console.error('Error fetching historical data:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/market-indexes/compare
 * Compare market indexes
 */
router.post('/compare', async (req, res) => {
  try {
    const { indexIds = [] } = req.body;

    const comparison = await marketIndexService.compareIndexes(indexIds);
    res.json(comparison);
  } catch (error) {
    console.error('Error comparing indexes:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/market-indexes/alerts/:userId
 * Get market alerts
 */
router.get('/alerts/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const alerts = await marketIndexService.getMarketAlerts(userId);
    res.json(alerts);
  } catch (error) {
    console.error('Error fetching market alerts:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
