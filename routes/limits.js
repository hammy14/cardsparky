/**
 * Limits API Routes
 * Task 1209-1210: Scan and grading limits management
 */

import express from 'express';
import ScanLimitService from '../src/services/scanLimitService.js';
import GradingLimitService from '../src/services/gradingLimitService.js';

const router = express.Router();
const scanLimitService = new ScanLimitService();
const gradingLimitService = new GradingLimitService();

/**
 * Initialize limit services with database config
 */
export function initializeLimitRoutes(dbConfig) {
  scanLimitService.initialize(dbConfig);
  gradingLimitService.initialize(dbConfig);
}

// ============================================================================
// SCAN LIMIT ENDPOINTS
// ============================================================================

/**
 * GET /api/limits/scans/usage
 * Get current scan usage for seller
 */
router.get('/scans/usage', async (req, res) => {
  try {
    const { sellerId } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const usage = await scanLimitService.getCurrentScanUsage(parseInt(sellerId));

    if (!usage) {
      return res.status(404).json({ error: 'No active subscription found' });
    }

    res.json(usage);
  } catch (error) {
    console.error('Error fetching scan usage:', error);
    res.status(500).json({ error: 'Failed to fetch scan usage' });
  }
});

/**
 * GET /api/limits/scans/statistics
 * Get scan statistics for seller
 */
router.get('/scans/statistics', async (req, res) => {
  try {
    const { sellerId } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const stats = await scanLimitService.getScanStatistics(parseInt(sellerId));
    res.json(stats);
  } catch (error) {
    console.error('Error fetching scan statistics:', error);
    res.status(500).json({ error: 'Failed to fetch scan statistics' });
  }
});

/**
 * POST /api/limits/scans/track
 * Track a card scan
 */
router.post('/scans/track', async (req, res) => {
  try {
    const { sellerId, cardData } = req.body;

    if (!sellerId || !cardData) {
      return res.status(400).json({ error: 'Seller ID and card data are required' });
    }

    const result = await scanLimitService.trackScan(parseInt(sellerId), cardData);
    res.status(201).json(result);
  } catch (error) {
    console.error('Error tracking scan:', error);
    res.status(500).json({ error: error.message || 'Failed to track scan' });
  }
});

/**
 * GET /api/limits/scans/history
 * Get scan history for seller
 */
router.get('/scans/history', async (req, res) => {
  try {
    const { sellerId, limit = 50 } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const history = await scanLimitService.getScanHistory(parseInt(sellerId), parseInt(limit));
    res.json(history);
  } catch (error) {
    console.error('Error fetching scan history:', error);
    res.status(500).json({ error: 'Failed to fetch scan history' });
  }
});

/**
 * POST /api/limits/scans/overage
 * Handle overage scan
 */
router.post('/scans/overage', async (req, res) => {
  try {
    const { sellerId, cardData } = req.body;

    if (!sellerId || !cardData) {
      return res.status(400).json({ error: 'Seller ID and card data are required' });
    }

    const result = await scanLimitService.handleOverageScan(parseInt(sellerId), cardData);
    res.status(201).json(result);
  } catch (error) {
    console.error('Error handling overage scan:', error);
    res.status(500).json({ error: error.message || 'Failed to handle overage scan' });
  }
});

/**
 * GET /api/limits/scans/overage-charges
 * Get overage charges for seller
 */
router.get('/scans/overage-charges', async (req, res) => {
  try {
    const { sellerId } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const charges = await scanLimitService.getOverageCharges(parseInt(sellerId));
    res.json(charges);
  } catch (error) {
    console.error('Error fetching overage charges:', error);
    res.status(500).json({ error: 'Failed to fetch overage charges' });
  }
});

// ============================================================================
// GRADING LIMIT ENDPOINTS
// ============================================================================

/**
 * GET /api/limits/gradings/usage
 * Get current grading usage for seller
 */
router.get('/gradings/usage', async (req, res) => {
  try {
    const { sellerId } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const usage = await gradingLimitService.getCurrentGradingUsage(parseInt(sellerId));

    if (!usage) {
      return res.status(404).json({ error: 'No active subscription found' });
    }

    res.json(usage);
  } catch (error) {
    console.error('Error fetching grading usage:', error);
    res.status(500).json({ error: 'Failed to fetch grading usage' });
  }
});

/**
 * GET /api/limits/gradings/statistics
 * Get grading statistics for seller
 */
router.get('/gradings/statistics', async (req, res) => {
  try {
    const { sellerId } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const stats = await gradingLimitService.getGradingStatistics(parseInt(sellerId));
    res.json(stats);
  } catch (error) {
    console.error('Error fetching grading statistics:', error);
    res.status(500).json({ error: 'Failed to fetch grading statistics' });
  }
});

/**
 * GET /api/limits/gradings/accuracy
 * Get grading accuracy metrics for seller
 */
router.get('/gradings/accuracy', async (req, res) => {
  try {
    const { sellerId } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const accuracy = await gradingLimitService.getGradingAccuracy(parseInt(sellerId));
    res.json(accuracy);
  } catch (error) {
    console.error('Error fetching grading accuracy:', error);
    res.status(500).json({ error: 'Failed to fetch grading accuracy' });
  }
});

/**
 * POST /api/limits/gradings/track
 * Track an AI grading
 */
router.post('/gradings/track', async (req, res) => {
  try {
    const { sellerId, cardId, gradingData } = req.body;

    if (!sellerId || !cardId || !gradingData) {
      return res.status(400).json({ error: 'Seller ID, card ID, and grading data are required' });
    }

    const result = await gradingLimitService.trackGrading(parseInt(sellerId), parseInt(cardId), gradingData);
    res.status(201).json(result);
  } catch (error) {
    console.error('Error tracking grading:', error);
    res.status(500).json({ error: error.message || 'Failed to track grading' });
  }
});

/**
 * GET /api/limits/gradings/history
 * Get grading history for seller
 */
router.get('/gradings/history', async (req, res) => {
  try {
    const { sellerId, limit = 50 } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const history = await gradingLimitService.getGradingHistory(parseInt(sellerId), parseInt(limit));
    res.json(history);
  } catch (error) {
    console.error('Error fetching grading history:', error);
    res.status(500).json({ error: 'Failed to fetch grading history' });
  }
});

/**
 * POST /api/limits/gradings/overage
 * Handle overage grading
 */
router.post('/gradings/overage', async (req, res) => {
  try {
    const { sellerId, cardId, gradingData } = req.body;

    if (!sellerId || !cardId || !gradingData) {
      return res.status(400).json({ error: 'Seller ID, card ID, and grading data are required' });
    }

    const result = await gradingLimitService.handleOverageGrading(parseInt(sellerId), parseInt(cardId), gradingData);
    res.status(201).json(result);
  } catch (error) {
    console.error('Error handling overage grading:', error);
    res.status(500).json({ error: error.message || 'Failed to handle overage grading' });
  }
});

/**
 * GET /api/limits/gradings/overage-charges
 * Get overage charges for seller
 */
router.get('/gradings/overage-charges', async (req, res) => {
  try {
    const { sellerId } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const charges = await gradingLimitService.getOverageCharges(parseInt(sellerId));
    res.json(charges);
  } catch (error) {
    console.error('Error fetching overage charges:', error);
    res.status(500).json({ error: 'Failed to fetch overage charges' });
  }
});

export default router;
