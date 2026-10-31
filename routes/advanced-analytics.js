const express = require('express');
const router = express.Router();
const AdvancedAnalyticsService = require('../src/services/advancedAnalyticsService');

let advancedAnalyticsService;

// Initialize service
router.use((req, res, next) => {
  if (!advancedAnalyticsService) {
    advancedAnalyticsService = new AdvancedAnalyticsService();
    advancedAnalyticsService.initialize(req.app.locals.dbConfig);
  }
  next();
});

/**
 * GET /api/advanced-analytics/dashboard/:sellerId
 * Get comprehensive analytics dashboard
 */
router.get('/dashboard/:sellerId', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const { startDate, endDate } = req.query;

    const dashboard = await advancedAnalyticsService.getDashboard(
      sellerId,
      startDate,
      endDate
    );
    
    res.json(dashboard);
  } catch (error) {
    console.error('Error fetching analytics dashboard:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/advanced-analytics/segmentation/:sellerId
 * Get customer segmentation analysis
 */
router.get('/segmentation/:sellerId', async (req, res) => {
  try {
    const { sellerId } = req.params;

    const segmentation = await advancedAnalyticsService.getSegmentationAnalysis(sellerId);
    res.json(segmentation);
  } catch (error) {
    console.error('Error fetching segmentation analysis:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/advanced-analytics/predictive/:sellerId
 * Get predictive analytics and forecasts
 */
router.get('/predictive/:sellerId', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const { period = 30 } = req.query;

    const predictive = await advancedAnalyticsService.getPredictiveAnalytics(
      sellerId,
      parseInt(period)
    );
    
    res.json(predictive);
  } catch (error) {
    console.error('Error fetching predictive analytics:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/advanced-analytics/kpi/:sellerId
 * Get key performance indicators
 */
router.get('/kpi/:sellerId', async (req, res) => {
  try {
    const { sellerId } = req.params;

    const kpis = await advancedAnalyticsService.getKPIs(sellerId);
    res.json(kpis);
  } catch (error) {
    console.error('Error fetching KPIs:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/advanced-analytics/cohort/:sellerId
 * Get cohort analysis
 */
router.get('/cohort/:sellerId', async (req, res) => {
  try {
    const { sellerId } = req.params;

    const cohort = await advancedAnalyticsService.getCohortAnalysis(sellerId);
    res.json(cohort);
  } catch (error) {
    console.error('Error fetching cohort analysis:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/advanced-analytics/retention/:sellerId
 * Get customer retention metrics
 */
router.get('/retention/:sellerId', async (req, res) => {
  try {
    const { sellerId } = req.params;

    const retention = await advancedAnalyticsService.getRetentionMetrics(sellerId);
    res.json(retention);
  } catch (error) {
    console.error('Error fetching retention metrics:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/advanced-analytics/export
 * Export analytics data
 */
router.post('/export', async (req, res) => {
  try {
    const { sellerId, format = 'csv', startDate, endDate } = req.body;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const exportData = await advancedAnalyticsService.exportAnalytics(
      sellerId,
      format,
      startDate,
      endDate
    );
    
    res.json(exportData);
  } catch (error) {
    console.error('Error exporting analytics:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
