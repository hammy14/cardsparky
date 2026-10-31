/**
 * P&L API Routes
 * Task 1211: Profit and Loss tracking endpoints
 */

import express from 'express';
import PnLService from '../src/services/pnlService.js';

const router = express.Router();
const pnlService = new PnLService();

/**
 * Initialize P&L service with database config
 */
export function initializePnLRoutes(dbConfig) {
  pnlService.initialize(dbConfig);
}

/**
 * GET /api/pnl/summary
 * Get P&L summary for seller
 */
router.get('/summary', async (req, res) => {
  try {
    const { sellerId, startDate, endDate } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const summary = await pnlService.getPnLSummary(
      parseInt(sellerId),
      startDate,
      endDate
    );

    res.json(summary);
  } catch (error) {
    console.error('Error fetching P&L summary:', error);
    res.status(500).json({ error: 'Failed to fetch P&L summary' });
  }
});

/**
 * GET /api/pnl/by-period
 * Get P&L by time period
 */
router.get('/by-period', async (req, res) => {
  try {
    const { sellerId, period = 'monthly' } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const pnlByPeriod = await pnlService.getPnLByPeriod(parseInt(sellerId), period);
    res.json(pnlByPeriod);
  } catch (error) {
    console.error('Error fetching P&L by period:', error);
    res.status(500).json({ error: 'Failed to fetch P&L by period' });
  }
});

/**
 * GET /api/pnl/by-player
 * Get P&L by player
 */
router.get('/by-player', async (req, res) => {
  try {
    const { sellerId, limit = 20 } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const pnlByPlayer = await pnlService.getPnLByPlayer(parseInt(sellerId), parseInt(limit));
    res.json(pnlByPlayer);
  } catch (error) {
    console.error('Error fetching P&L by player:', error);
    res.status(500).json({ error: 'Failed to fetch P&L by player' });
  }
});

/**
 * GET /api/pnl/by-year
 * Get P&L by card year
 */
router.get('/by-year', async (req, res) => {
  try {
    const { sellerId } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const pnlByYear = await pnlService.getPnLByYear(parseInt(sellerId));
    res.json(pnlByYear);
  } catch (error) {
    console.error('Error fetching P&L by year:', error);
    res.status(500).json({ error: 'Failed to fetch P&L by year' });
  }
});

/**
 * GET /api/pnl/by-grade
 * Get P&L by grade
 */
router.get('/by-grade', async (req, res) => {
  try {
    const { sellerId } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const pnlByGrade = await pnlService.getPnLByGrade(parseInt(sellerId));
    res.json(pnlByGrade);
  } catch (error) {
    console.error('Error fetching P&L by grade:', error);
    res.status(500).json({ error: 'Failed to fetch P&L by grade' });
  }
});

/**
 * GET /api/pnl/holding-period
 * Get holding period analysis
 */
router.get('/holding-period', async (req, res) => {
  try {
    const { sellerId } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const analysis = await pnlService.getHoldingPeriodAnalysis(parseInt(sellerId));
    res.json(analysis);
  } catch (error) {
    console.error('Error fetching holding period analysis:', error);
    res.status(500).json({ error: 'Failed to fetch holding period analysis' });
  }
});

/**
 * GET /api/pnl/extremes
 * Get best and worst performing cards
 */
router.get('/extremes', async (req, res) => {
  try {
    const { sellerId, limit = 10 } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const extremes = await pnlService.getPerformanceExtremes(parseInt(sellerId), parseInt(limit));
    res.json(extremes);
  } catch (error) {
    console.error('Error fetching performance extremes:', error);
    res.status(500).json({ error: 'Failed to fetch performance extremes' });
  }
});

/**
 * GET /api/pnl/tax-implications
 * Calculate tax implications for a year
 */
router.get('/tax-implications', async (req, res) => {
  try {
    const { sellerId, taxYear } = req.query;

    if (!sellerId || !taxYear) {
      return res.status(400).json({ error: 'Seller ID and tax year are required' });
    }

    const taxData = await pnlService.calculateTaxImplications(parseInt(sellerId), taxYear);
    res.json(taxData);
  } catch (error) {
    console.error('Error calculating tax implications:', error);
    res.status(500).json({ error: 'Failed to calculate tax implications' });
  }
});

export default router;
