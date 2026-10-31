/**
 * Tax API Routes
 * Task 1214: Tax reporting endpoints
 */

import express from 'express';
import TaxService from '../src/services/taxService.js';

const router = express.Router();
const taxService = new TaxService();

export function initializeTaxRoutes(dbConfig) {
  taxService.initialize(dbConfig);
}

router.get('/report', async (req, res) => {
  try {
    const { sellerId, taxYear } = req.query;
    if (!sellerId || !taxYear) return res.status(400).json({ error: 'Seller ID and tax year required' });
    const report = await taxService.generateTaxReport(parseInt(sellerId), taxYear);
    res.json(report);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to generate tax report' });
  }
});

router.post('/deductions', async (req, res) => {
  try {
    const { sellerId, taxYear, category, amount, description } = req.body;
    if (!sellerId || !taxYear || !category || !amount) return res.status(400).json({ error: 'Missing required fields' });
    const deduction = await taxService.addDeduction(parseInt(sellerId), taxYear, category, parseFloat(amount), description);
    res.status(201).json(deduction);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to add deduction' });
  }
});

router.get('/deductions', async (req, res) => {
  try {
    const { sellerId, taxYear } = req.query;
    if (!sellerId || !taxYear) return res.status(400).json({ error: 'Seller ID and tax year required' });
    const deductions = await taxService.getDeductions(parseInt(sellerId), taxYear);
    res.json(deductions);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch deductions' });
  }
});

router.get('/export', async (req, res) => {
  try {
    const { sellerId, taxYear } = req.query;
    if (!sellerId || !taxYear) return res.status(400).json({ error: 'Seller ID and tax year required' });
    const csv = await taxService.exportToCSV(parseInt(sellerId), taxYear);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="tax-report-${taxYear}.csv"`);
    res.send(csv);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to export report' });
  }
});

router.get('/quarterly', async (req, res) => {
  try {
    const { sellerId, taxYear } = req.query;
    if (!sellerId || !taxYear) return res.status(400).json({ error: 'Seller ID and tax year required' });
    const quarterly = await taxService.getQuarterlyEstimatedTax(parseInt(sellerId), taxYear);
    res.json(quarterly);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch quarterly estimates' });
  }
});

export default router;
