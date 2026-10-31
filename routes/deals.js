/**
 * Deal Finder API Routes
 * Task 1215: Deal detection and alerts
 */

import express from 'express';
import DealFinderService from '../src/services/dealFinderService.js';

const router = express.Router();
const dealService = new DealFinderService();

export function initializeDealRoutes(dbConfig) {
  dealService.initialize(dbConfig);
}

router.get('/find', async (req, res) => {
  try {
    const { sellerId, maxPrice, minGrade, playerName } = req.query;
    if (!sellerId) return res.status(400).json({ error: 'Seller ID required' });
    const deals = await dealService.findDeals(parseInt(sellerId), {
      maxPrice: maxPrice ? parseFloat(maxPrice) : null,
      minGrade: minGrade ? parseFloat(minGrade) : null,
      playerName
    });
    res.json(deals);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to find deals' });
  }
});

router.post('/alerts', async (req, res) => {
  try {
    const { sellerId, name, criteria } = req.body;
    if (!sellerId || !name) return res.status(400).json({ error: 'Missing required fields' });
    const alert = await dealService.createAlert(parseInt(sellerId), { name, criteria });
    res.status(201).json(alert);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to create alert' });
  }
});

router.get('/alerts', async (req, res) => {
  try {
    const { sellerId } = req.query;
    if (!sellerId) return res.status(400).json({ error: 'Seller ID required' });
    const alerts = await dealService.getAlerts(parseInt(sellerId));
    res.json(alerts);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch alerts' });
  }
});

router.get('/alerts/:alertId/history', async (req, res) => {
  try {
    const { alertId } = req.params;
    const { limit = 50 } = req.query;
    const history = await dealService.getAlertHistory(parseInt(alertId), parseInt(limit));
    res.json(history);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch alert history' });
  }
});

export default router;
