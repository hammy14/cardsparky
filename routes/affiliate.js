const express = require('express');
const router = express.Router();
const AffiliateService = require('../src/services/affiliateService');

let affiliateService;

// Initialize service
router.use((req, res, next) => {
  if (!affiliateService) {
    affiliateService = new AffiliateService();
    affiliateService.initialize(req.app.locals.dbConfig);
  }
  next();
});

/**
 * POST /api/affiliate/register
 * Register a new affiliate account
 */
router.post('/register', async (req, res) => {
  try {
    const { userId, affiliateData } = req.body;
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const account = await affiliateService.createAffiliateAccount(userId, affiliateData);
    res.status(201).json(account);
  } catch (error) {
    console.error('Error registering affiliate:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/affiliate/account/:affiliateId
 * Get affiliate account details
 */
router.get('/account/:affiliateId', async (req, res) => {
  try {
    const { affiliateId } = req.params;

    const account = await affiliateService.getAffiliateAccount(affiliateId);
    
    if (!account) {
      return res.status(404).json({ error: 'Affiliate account not found' });
    }

    res.json(account);
  } catch (error) {
    console.error('Error fetching affiliate account:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/affiliate/track-click
 * Track affiliate click
 */
router.post('/track-click', async (req, res) => {
  try {
    const { affiliateCode, referrerUrl, ipAddress } = req.body;
    
    if (!affiliateCode) {
      return res.status(400).json({ error: 'Affiliate code is required' });
    }

    const click = await affiliateService.trackClick(
      affiliateCode,
      referrerUrl,
      ipAddress
    );
    
    res.json(click);
  } catch (error) {
    console.error('Error tracking click:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/affiliate/track-sale
 * Track affiliate sale
 */
router.post('/track-sale', async (req, res) => {
  try {
    const { affiliateCode, orderId, amount, currency = 'usd' } = req.body;
    
    if (!affiliateCode || !orderId || !amount) {
      return res.status(400).json({ 
        error: 'Affiliate code, order ID, and amount are required' 
      });
    }

    const sale = await affiliateService.trackSale(
      affiliateCode,
      orderId,
      amount,
      currency
    );
    
    res.json(sale);
  } catch (error) {
    console.error('Error tracking sale:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/affiliate/dashboard/:affiliateId
 * Get affiliate dashboard with stats
 */
router.get('/dashboard/:affiliateId', async (req, res) => {
  try {
    const { affiliateId } = req.params;
    const { startDate, endDate } = req.query;

    const dashboard = await affiliateService.getDashboard(
      affiliateId,
      startDate,
      endDate
    );
    
    res.json(dashboard);
  } catch (error) {
    console.error('Error fetching affiliate dashboard:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/affiliate/commissions/:affiliateId
 * Get affiliate commissions
 */
router.get('/commissions/:affiliateId', async (req, res) => {
  try {
    const { affiliateId } = req.params;
    const { status = 'all', limit = 50, offset = 0 } = req.query;

    const commissions = await affiliateService.getCommissions(
      affiliateId,
      status,
      limit,
      offset
    );
    
    res.json(commissions);
  } catch (error) {
    console.error('Error fetching commissions:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/affiliate/request-payout
 * Request payout of commissions
 */
router.post('/request-payout', async (req, res) => {
  try {
    const { affiliateId, amount, paymentMethod } = req.body;
    
    if (!affiliateId || !amount) {
      return res.status(400).json({ 
        error: 'Affiliate ID and amount are required' 
      });
    }

    const payout = await affiliateService.requestPayout(
      affiliateId,
      amount,
      paymentMethod
    );
    
    res.json(payout);
  } catch (error) {
    console.error('Error requesting payout:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/affiliate/payouts/:affiliateId
 * Get payout history
 */
router.get('/payouts/:affiliateId', async (req, res) => {
  try {
    const { affiliateId } = req.params;
    const { status = 'all', limit = 50, offset = 0 } = req.query;

    const payouts = await affiliateService.getPayoutHistory(
      affiliateId,
      status,
      limit,
      offset
    );
    
    res.json(payouts);
  } catch (error) {
    console.error('Error fetching payout history:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * PUT /api/affiliate/account/:affiliateId
 * Update affiliate account settings
 */
router.put('/account/:affiliateId', async (req, res) => {
  try {
    const { affiliateId } = req.params;
    const { updates } = req.body;

    const updated = await affiliateService.updateAffiliateAccount(affiliateId, updates);
    res.json(updated);
  } catch (error) {
    console.error('Error updating affiliate account:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
