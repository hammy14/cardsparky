/**
 * Seller Verification API Routes
 * Task 1200: Manage seller verification workflow
 */

import express from 'express';
import SellerVerificationService from '../src/services/sellerVerificationService.js';

const router = express.Router();
const verificationService = new SellerVerificationService();

/**
 * Initialize verification service with database config
 */
export function initializeSellerVerificationRoutes(dbConfig) {
  verificationService.initialize(dbConfig);
}

/**
 * POST /api/seller-verification/:sellerId/start
 * Start verification process
 */
router.post('/:sellerId/start', async (req, res) => {
  try {
    const { sellerId } = req.params;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const result = await verificationService.startVerification(sellerId);
    res.status(201).json(result);
  } catch (error) {
    console.error('Error starting verification:', error);
    res.status(500).json({ error: 'Failed to start verification' });
  }
});

/**
 * GET /api/seller-verification/:sellerId
 * Get verification status
 */
router.get('/:sellerId', async (req, res) => {
  try {
    const { sellerId } = req.params;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const status = await verificationService.getVerificationStatus(sellerId);

    if (!status) {
      return res.status(404).json({ error: 'Verification not found' });
    }

    res.json(status);
  } catch (error) {
    console.error('Error fetching verification status:', error);
    res.status(500).json({ error: 'Failed to fetch status' });
  }
});

/**
 * POST /api/seller-verification/:sellerId/step1
 * Submit Step 1 - Identity Verification
 */
router.post('/:sellerId/step1', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const identityData = req.body;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const result = await verificationService.submitIdentityVerification(sellerId, identityData);
    res.json(result);
  } catch (error) {
    console.error('Error submitting identity verification:', error);
    res.status(500).json({ error: 'Failed to submit identity verification' });
  }
});

/**
 * POST /api/seller-verification/:sellerId/step2
 * Submit Step 2 - Address Verification
 */
router.post('/:sellerId/step2', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const addressData = req.body;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const result = await verificationService.submitAddressVerification(sellerId, addressData);
    res.json(result);
  } catch (error) {
    console.error('Error submitting address verification:', error);
    res.status(500).json({ error: 'Failed to submit address verification' });
  }
});

/**
 * POST /api/seller-verification/:sellerId/step3
 * Submit Step 3 - Payment Verification
 */
router.post('/:sellerId/step3', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const paymentData = req.body;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const result = await verificationService.submitPaymentVerification(sellerId, paymentData);
    res.json(result);
  } catch (error) {
    console.error('Error submitting payment verification:', error);
    res.status(500).json({ error: 'Failed to submit payment verification' });
  }
});

/**
 * POST /api/seller-verification/:sellerId/complete
 * Complete verification process
 */
router.post('/:sellerId/complete', async (req, res) => {
  try {
    const { sellerId } = req.params;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const result = await verificationService.completeVerification(sellerId);
    res.json(result);
  } catch (error) {
    console.error('Error completing verification:', error);
    res.status(500).json({ error: 'Failed to complete verification' });
  }
});

/**
 * POST /api/seller-verification/:sellerId/reject
 * Reject verification (admin only)
 */
router.post('/:sellerId/reject', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const { reason } = req.body;

    if (!sellerId || !reason) {
      return res.status(400).json({ error: 'Seller ID and reason are required' });
    }

    const result = await verificationService.rejectVerification(sellerId, reason);
    res.json(result);
  } catch (error) {
    console.error('Error rejecting verification:', error);
    res.status(500).json({ error: 'Failed to reject verification' });
  }
});

/**
 * GET /api/seller-verification/:sellerId/audit
 * Get verification audit trail
 */
router.get('/:sellerId/audit', async (req, res) => {
  try {
    const { sellerId } = req.params;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const audit = await verificationService.getVerificationAudit(sellerId);
    res.json(audit);
  } catch (error) {
    console.error('Error fetching verification audit:', error);
    res.status(500).json({ error: 'Failed to fetch audit trail' });
  }
});

export default router;
