/**
 * Commission API Routes
 * Task 1204: Commission management and payouts
 */

import express from 'express';
import CommissionService from '../src/services/commissionService.js';

const router = express.Router();
const commissionService = new CommissionService();

/**
 * Initialize commission service with database config
 */
export function initializeCommissionRoutes(dbConfig) {
  commissionService.initialize(dbConfig);
}

/**
 * GET /api/commissions
 * Get seller's commissions
 */
router.get('/', async (req, res) => {
  try {
    const { sellerId, status, limit = 50, offset = 0 } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const commissions = await commissionService.getSellerCommissions(
      parseInt(sellerId),
      status,
      parseInt(limit),
      parseInt(offset)
    );

    res.json(commissions);
  } catch (error) {
    console.error('Error fetching commissions:', error);
    res.status(500).json({ error: 'Failed to fetch commissions' });
  }
});

/**
 * GET /api/commissions/:commissionId
 * Get commission details
 */
router.get('/:commissionId', async (req, res) => {
  try {
    const { commissionId } = req.params;
    const commission = await commissionService.getCommissionDetails(parseInt(commissionId));

    if (!commission) {
      return res.status(404).json({ error: 'Commission not found' });
    }

    res.json(commission);
  } catch (error) {
    console.error('Error fetching commission:', error);
    res.status(500).json({ error: 'Failed to fetch commission' });
  }
});

/**
 * POST /api/commissions
 * Record a commission
 */
router.post('/', async (req, res) => {
  try {
    const { sellerId, transactionData } = req.body;

    if (!sellerId || !transactionData) {
      return res.status(400).json({ error: 'Seller ID and transaction data are required' });
    }

    const result = await commissionService.recordCommission(parseInt(sellerId), transactionData);
    res.status(201).json(result);
  } catch (error) {
    console.error('Error recording commission:', error);
    res.status(500).json({ error: 'Failed to record commission' });
  }
});

/**
 * PUT /api/commissions/:commissionId/status
 * Update commission status
 */
router.put('/:commissionId/status', async (req, res) => {
  try {
    const { commissionId } = req.params;
    const { status, notes } = req.body;

    if (!status) {
      return res.status(400).json({ error: 'Status is required' });
    }

    const result = await commissionService.updateCommissionStatus(parseInt(commissionId), status, notes);

    if (!result.success) {
      return res.status(404).json({ error: 'Commission not found' });
    }

    res.json({ message: 'Commission status updated' });
  } catch (error) {
    console.error('Error updating commission status:', error);
    res.status(500).json({ error: 'Failed to update commission status' });
  }
});

/**
 * GET /api/commissions/payouts
 * Get payout history
 */
router.get('/payouts', async (req, res) => {
  try {
    const { sellerId, limit = 20 } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const payouts = await commissionService.getPayoutHistory(parseInt(sellerId), parseInt(limit));
    res.json(payouts);
  } catch (error) {
    console.error('Error fetching payouts:', error);
    res.status(500).json({ error: 'Failed to fetch payouts' });
  }
});

/**
 * POST /api/commissions/payouts/calculate
 * Calculate payout for period
 */
router.post('/payouts/calculate', async (req, res) => {
  try {
    const { sellerId, startDate, endDate } = req.body;

    if (!sellerId || !startDate || !endDate) {
      return res.status(400).json({ error: 'Seller ID, start date, and end date are required' });
    }

    const payout = await commissionService.calculatePayout(parseInt(sellerId), startDate, endDate);
    res.json(payout);
  } catch (error) {
    console.error('Error calculating payout:', error);
    res.status(500).json({ error: 'Failed to calculate payout' });
  }
});

/**
 * POST /api/commissions/payouts
 * Create payout record
 */
router.post('/payouts', async (req, res) => {
  try {
    const { sellerId, payoutData } = req.body;

    if (!sellerId || !payoutData) {
      return res.status(400).json({ error: 'Seller ID and payout data are required' });
    }

    const result = await commissionService.createPayout(parseInt(sellerId), payoutData);
    res.status(201).json(result);
  } catch (error) {
    console.error('Error creating payout:', error);
    res.status(500).json({ error: 'Failed to create payout' });
  }
});

/**
 * PUT /api/commissions/payouts/:payoutId/status
 * Update payout status
 */
router.put('/payouts/:payoutId/status', async (req, res) => {
  try {
    const { payoutId } = req.params;
    const { status, payoutDate, payoutReference } = req.body;

    if (!status) {
      return res.status(400).json({ error: 'Status is required' });
    }

    const result = await commissionService.updatePayoutStatus(
      parseInt(payoutId),
      status,
      payoutDate,
      payoutReference
    );

    if (!result.success) {
      return res.status(404).json({ error: 'Payout not found' });
    }

    res.json({ message: 'Payout status updated' });
  } catch (error) {
    console.error('Error updating payout status:', error);
    res.status(500).json({ error: 'Failed to update payout status' });
  }
});

/**
 * GET /api/commissions/settings
 * Get commission settings
 */
router.get('/settings', async (req, res) => {
  try {
    const { sellerId } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const settings = await commissionService.getCommissionSettings(parseInt(sellerId));
    res.json(settings || {});
  } catch (error) {
    console.error('Error fetching settings:', error);
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
});

/**
 * PUT /api/commissions/settings
 * Update commission settings
 */
router.put('/settings', async (req, res) => {
  try {
    const { sellerId } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const result = await commissionService.updateCommissionSettings(parseInt(sellerId), req.body);

    if (!result.success) {
      return res.status(404).json({ error: 'Settings not found' });
    }

    res.json({ message: 'Settings updated' });
  } catch (error) {
    console.error('Error updating settings:', error);
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

/**
 * POST /api/commissions/disputes
 * File a dispute
 */
router.post('/disputes', async (req, res) => {
  try {
    const { commissionId, sellerId, reason, description } = req.body;

    if (!commissionId || !sellerId || !reason) {
      return res.status(400).json({ error: 'Commission ID, seller ID, and reason are required' });
    }

    const result = await commissionService.fileDispute(
      parseInt(commissionId),
      parseInt(sellerId),
      reason,
      description
    );

    res.status(201).json(result);
  } catch (error) {
    console.error('Error filing dispute:', error);
    res.status(500).json({ error: 'Failed to file dispute' });
  }
});

/**
 * GET /api/commissions/disputes
 * Get seller disputes
 */
router.get('/disputes', async (req, res) => {
  try {
    const { sellerId } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const disputes = await commissionService.getSellerDisputes(parseInt(sellerId));
    res.json(disputes);
  } catch (error) {
    console.error('Error fetching disputes:', error);
    res.status(500).json({ error: 'Failed to fetch disputes' });
  }
});

export default router;
