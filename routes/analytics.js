/**
 * Analytics API Routes
 * Task 1213: Advanced analytics endpoints
 */

import express from 'express';
import AnalyticsService from '../src/services/analyticsService.js';

const router = express.Router();
const analyticsService = new AnalyticsService();

export function initializeAnalyticsRoutes(dbConfig) {
  analyticsService.initialize(dbConfig);
}

router.get('/dashboard', async (req, res) => {
  try {
    const { sellerId, startDate, endDate } = req.query;
    if (!sellerId) return res.status(400).json({ error: 'Seller ID required' });
    const dashboard = await analyticsService.getAnalyticsDashboard(parseInt(sellerId), startDate, endDate);
    res.json(dashboard);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard' });
  }
});

router.get('/trends', async (req, res) => {
  try {
    const { sellerId, period = 'daily', startDate, endDate } = req.query;
    if (!sellerId) return res.status(400).json({ error: 'Seller ID required' });
    const trends = await analyticsService.getSalesTrends(parseInt(sellerId), period, startDate, endDate);
    res.json(trends);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch trends' });
  }
});

router.get('/categories', async (req, res) => {
  try {
    const { sellerId } = req.query;
    if (!sellerId) return res.status(400).json({ error: 'Seller ID required' });
    const categories = await analyticsService.getCategoryPerformance(parseInt(sellerId));
    res.json(categories);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

router.get('/metrics', async (req, res) => {
  try {
    const { sellerId } = req.query;
    if (!sellerId) return res.status(400).json({ error: 'Seller ID required' });
    const metrics = await analyticsService.getSellerMetrics(parseInt(sellerId));
    res.json(metrics);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch metrics' });
  }
});

router.get('/customers', async (req, res) => {
  try {
    const { sellerId } = req.query;
    if (!sellerId) return res.status(400).json({ error: 'Seller ID required' });
    const customers = await analyticsService.getCustomerInsights(parseInt(sellerId));
    res.json(customers);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch customers' });
  }
});

router.post('/reports', async (req, res) => {
  try {
    const { sellerId, ...config } = req.body;
    if (!sellerId) return res.status(400).json({ error: 'Seller ID required' });
    const report = await analyticsService.generateCustomReport(parseInt(sellerId), config);
    res.status(201).json(report);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to generate report' });
  }
});

router.get('/reports', async (req, res) => {
  try {
    const { sellerId, limit = 20 } = req.query;
    if (!sellerId) return res.status(400).json({ error: 'Seller ID required' });
    const reports = await analyticsService.getSavedReports(parseInt(sellerId), parseInt(limit));
    res.json(reports);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

router.get('/reports/:reportId', async (req, res) => {
  try {
    const { reportId } = req.params;
    const report = await analyticsService.getReportDetails(parseInt(reportId));
    res.json(report);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch report' });
  }
});

export default router;
