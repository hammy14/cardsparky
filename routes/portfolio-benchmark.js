const express = require('express');
const router = express.Router();
const PortfolioBenchmarkService = require('../src/services/portfolioBenchmarkService');

let portfolioBenchmarkService;

// Initialize service
router.use((req, res, next) => {
  if (!portfolioBenchmarkService) {
    portfolioBenchmarkService = new PortfolioBenchmarkService();
    portfolioBenchmarkService.initialize(req.app.locals.dbConfig);
  }
  next();
});

/**
 * POST /api/portfolio-benchmark/benchmark
 * Build portfolio performance benchmarking
 */
router.post('/benchmark', async (req, res) => {
  try {
    const { portfolioId, benchmarkType = 'market_index', timeframe = '1y' } = req.body;

    if (!portfolioId) {
      return res.status(400).json({ error: 'Portfolio ID is required' });
    }

    const benchmark = await portfolioBenchmarkService.benchmarkPortfolio(portfolioId, {
      benchmarkType,
      timeframe
    });

    res.json(benchmark);
  } catch (error) {
    console.error('Error benchmarking portfolio:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/portfolio-benchmark/:portfolioId/metrics
 * Get performance metrics
 */
router.get('/:portfolioId/metrics', async (req, res) => {
  try {
    const { portfolioId } = req.params;
    const { timeframe = '1y' } = req.query;

    const metrics = await portfolioBenchmarkService.getPerformanceMetrics(portfolioId, timeframe);
    res.json(metrics);
  } catch (error) {
    console.error('Error fetching performance metrics:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/portfolio-benchmark/:portfolioId/compare-peer
 * Compare with peer group
 */
router.post('/:portfolioId/compare-peer', async (req, res) => {
  try {
    const { portfolioId } = req.params;
    const { peerGroupId } = req.body;

    if (!peerGroupId) {
      return res.status(400).json({ error: 'Peer group ID is required' });
    }

    const comparison = await portfolioBenchmarkService.comparePeerGroup(portfolioId, peerGroupId);
    res.json(comparison);
  } catch (error) {
    console.error('Error comparing peer group:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/portfolio-benchmark/:portfolioId/attribution
 * Get attribution analysis
 */
router.get('/:portfolioId/attribution', async (req, res) => {
  try {
    const { portfolioId } = req.params;

    const attribution = await portfolioBenchmarkService.getAttributionAnalysis(portfolioId);
    res.json(attribution);
  } catch (error) {
    console.error('Error fetching attribution analysis:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/portfolio-benchmark/:portfolioId/risk
 * Get risk analysis
 */
router.get('/:portfolioId/risk', async (req, res) => {
  try {
    const { portfolioId } = req.params;

    const riskAnalysis = await portfolioBenchmarkService.getRiskAnalysis(portfolioId);
    res.json(riskAnalysis);
  } catch (error) {
    console.error('Error fetching risk analysis:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/portfolio-benchmark/:portfolioId/diversification
 * Get diversification analysis
 */
router.get('/:portfolioId/diversification', async (req, res) => {
  try {
    const { portfolioId } = req.params;

    const diversification = await portfolioBenchmarkService.getDiversificationAnalysis(portfolioId);
    res.json(diversification);
  } catch (error) {
    console.error('Error fetching diversification analysis:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/portfolio-benchmark/:portfolioId/historical
 * Get historical performance
 */
router.get('/:portfolioId/historical', async (req, res) => {
  try {
    const { portfolioId } = req.params;
    const { timeframe = '1y' } = req.query;

    const performance = await portfolioBenchmarkService.getHistoricalPerformance(portfolioId, timeframe);
    res.json(performance);
  } catch (error) {
    console.error('Error fetching historical performance:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/portfolio-benchmark/:portfolioId/chart/:benchmarkId
 * Get benchmark comparison chart data
 */
router.get('/:portfolioId/chart/:benchmarkId', async (req, res) => {
  try {
    const { portfolioId, benchmarkId } = req.params;

    const chartData = await portfolioBenchmarkService.getBenchmarkChartData(portfolioId, benchmarkId);
    res.json(chartData);
  } catch (error) {
    console.error('Error fetching chart data:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
