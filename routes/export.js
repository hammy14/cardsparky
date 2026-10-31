/**
 * Export API Routes
 * Task 1217: Data export functionality
 */

import express from 'express';
import ExportService from '../src/services/exportService.js';

const router = express.Router();
const exportService = new ExportService();

export function initializeExportRoutes(dbConfig) {
  exportService.initialize(dbConfig);
}

router.get('/portfolio/csv', async (req, res) => {
  try {
    const { sellerId } = req.query;
    if (!sellerId) return res.status(400).json({ error: 'Seller ID required' });
    const csv = await exportService.exportPortfolioCSV(parseInt(sellerId));
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="portfolio.csv"');
    res.send(csv);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to export portfolio' });
  }
});

router.get('/sales/csv', async (req, res) => {
  try {
    const { sellerId } = req.query;
    if (!sellerId) return res.status(400).json({ error: 'Seller ID required' });
    const csv = await exportService.exportSalesCSV(parseInt(sellerId));
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="sales.csv"');
    res.send(csv);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to export sales' });
  }
});

router.get('/portfolio/json', async (req, res) => {
  try {
    const { sellerId } = req.query;
    if (!sellerId) return res.status(400).json({ error: 'Seller ID required' });
    const json = await exportService.exportPortfolioJSON(parseInt(sellerId));
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="portfolio.json"');
    res.send(json);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to export portfolio' });
  }
});

router.post('/schedule', async (req, res) => {
  try {
    const { sellerId, type, frequency, email } = req.body;
    if (!sellerId || !type || !frequency) return res.status(400).json({ error: 'Missing required fields' });
    const scheduled = await exportService.scheduleExport(parseInt(sellerId), { type, frequency, email });
    res.status(201).json(scheduled);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to schedule export' });
  }
});

router.get('/scheduled', async (req, res) => {
  try {
    const { sellerId } = req.query;
    if (!sellerId) return res.status(400).json({ error: 'Seller ID required' });
    const exports = await exportService.getScheduledExports(parseInt(sellerId));
    res.json(exports);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch scheduled exports' });
  }
});

export default router;
