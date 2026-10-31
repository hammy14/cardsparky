/**
 * Buyer Protection API Routes
 * Task 1233: Counterfeit detection
 * Task 1234: Buyer protection program
 * Task 1235: Refund policy
 * Task 1236: Dispute resolution
 */

import express from 'express';
import CounterfeitDetectionService from '../src/services/counterfeitDetectionService.js';
import BuyerProtectionService from '../src/services/buyerProtectionService.js';
import RefundPolicyService from '../src/services/refundPolicyService.js';
import DisputeResolutionService from '../src/services/disputeResolutionService.js';

const router = express.Router();
const counterfeitService = new CounterfeitDetectionService();
const protectionService = new BuyerProtectionService();
const refundService = new RefundPolicyService();
const disputeService = new DisputeResolutionService();

export function initializeBuyerProtectionRoutes(dbConfig) {
  counterfeitService.initialize(dbConfig);
  protectionService.initialize(dbConfig);
  refundService.initialize(dbConfig);
  disputeService.initialize(dbConfig);
}

// Counterfeit Detection
router.post('/counterfeit/analyze', async (req, res) => {
  try {
    const { cardData } = req.body;
    if (!cardData) return res.status(400).json({ error: 'Card data required' });
    const analysis = await counterfeitService.analyzeCard(cardData);
    res.json(analysis);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to analyze card' });
  }
});

router.post('/counterfeit/flag', async (req, res) => {
  try {
    const { cardId, reason, evidence } = req.body;
    if (!cardId || !reason) return res.status(400).json({ error: 'Card ID and reason required' });
    const result = await counterfeitService.flagAsCounterfeit(cardId, reason, evidence);
    res.status(201).json(result);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to flag card' });
  }
});

router.get('/counterfeit/report/:cardId', async (req, res) => {
  try {
    const { cardId } = req.params;
    const report = await counterfeitService.getCounterfeitReport(parseInt(cardId));
    res.json(report);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch counterfeit report' });
  }
});

// Buyer Protection Claims
router.post('/claims', async (req, res) => {
  try {
    const { buyerId, orderId, claimType, description, evidence } = req.body;
    if (!buyerId || !orderId || !claimType) return res.status(400).json({ error: 'Missing required fields' });
    const claim = await protectionService.createClaim(parseInt(buyerId), parseInt(orderId), claimType, description, evidence);
    res.status(201).json(claim);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to create claim' });
  }
});

router.get('/claims', async (req, res) => {
  try {
    const { buyerId } = req.query;
    if (!buyerId) return res.status(400).json({ error: 'Buyer ID required' });
    const claims = await protectionService.getBuyerClaims(parseInt(buyerId));
    res.json(claims);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch claims' });
  }
});

router.get('/claims/:claimId', async (req, res) => {
  try {
    const { claimId } = req.params;
    const claim = await protectionService.getClaimDetails(parseInt(claimId));
    if (!claim) return res.status(404).json({ error: 'Claim not found' });
    res.json(claim);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch claim' });
  }
});

router.post('/claims/:claimId/approve', async (req, res) => {
  try {
    const { claimId } = req.params;
    const { refundAmount, notes } = req.body;
    if (!refundAmount) return res.status(400).json({ error: 'Refund amount required' });
    const result = await protectionService.approveClaim(parseInt(claimId), parseFloat(refundAmount), notes);
    res.json(result);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to approve claim' });
  }
});

router.post('/claims/:claimId/reject', async (req, res) => {
  try {
    const { claimId } = req.params;
    const { reason } = req.body;
    const result = await protectionService.rejectClaim(parseInt(claimId), reason);
    res.json(result);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to reject claim' });
  }
});

router.get('/coverage', async (req, res) => {
  try {
    const { buyerId } = req.query;
    if (!buyerId) return res.status(400).json({ error: 'Buyer ID required' });
    const coverage = await protectionService.getProtectionCoverage(parseInt(buyerId));
    res.json(coverage);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch coverage' });
  }
});

router.get('/statistics', async (req, res) => {
  try {
    const stats = await protectionService.getProtectionStatistics();
    res.json(stats);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

// Refund Policy
router.get('/refund-policy', async (req, res) => {
  try {
    const { sellerId } = req.query;
    const policy = await refundService.getRefundPolicy(sellerId ? parseInt(sellerId) : null);
    res.json(policy);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch refund policy' });
  }
});

router.post('/refund-policy', async (req, res) => {
  try {
    const { sellerId, policyData } = req.body;
    if (!sellerId || !policyData) return res.status(400).json({ error: 'Missing required fields' });
    const policy = await refundService.createRefundPolicy(parseInt(sellerId), policyData);
    res.status(201).json(policy);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to create refund policy' });
  }
});

router.post('/refund-eligibility/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;
    const eligibility = await refundService.checkRefundEligibility(parseInt(orderId));
    res.json(eligibility);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to check refund eligibility' });
  }
});

router.post('/refund/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;
    const { reason } = req.body;
    const result = await refundService.processRefund(parseInt(orderId), reason);
    res.json(result);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to process refund' });
  }
});

router.get('/refund/:refundId', async (req, res) => {
  try {
    const { refundId } = req.params;
    const status = await refundService.getRefundStatus(parseInt(refundId));
    if (!status) return res.status(404).json({ error: 'Refund not found' });
    res.json(status);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch refund status' });
  }
});

// Dispute Resolution
router.post('/disputes', async (req, res) => {
  try {
    const { orderId, initiatorId, initiatorType, reason, description, evidence } = req.body;
    if (!orderId || !initiatorId || !initiatorType || !reason) return res.status(400).json({ error: 'Missing required fields' });
    const dispute = await disputeService.createDispute(parseInt(orderId), parseInt(initiatorId), initiatorType, reason, description, evidence);
    res.status(201).json(dispute);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to create dispute' });
  }
});

router.get('/disputes/:disputeId', async (req, res) => {
  try {
    const { disputeId } = req.params;
    const dispute = await disputeService.getDisputeDetails(parseInt(disputeId));
    if (!dispute) return res.status(404).json({ error: 'Dispute not found' });
    res.json(dispute);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch dispute' });
  }
});

router.post('/disputes/:disputeId/messages', async (req, res) => {
  try {
    const { disputeId } = req.params;
    const { senderId, senderType, message } = req.body;
    if (!senderId || !senderType || !message) return res.status(400).json({ error: 'Missing required fields' });
    const msg = await disputeService.addDisputeMessage(parseInt(disputeId), parseInt(senderId), senderType, message);
    res.status(201).json(msg);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to add message' });
  }
});

router.get('/disputes/:disputeId/messages', async (req, res) => {
  try {
    const { disputeId } = req.params;
    const messages = await disputeService.getDisputeMessages(parseInt(disputeId));
    res.json(messages);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

router.post('/disputes/:disputeId/resolve', async (req, res) => {
  try {
    const { disputeId } = req.params;
    const { resolution, resolutionDetails } = req.body;
    if (!resolution) return res.status(400).json({ error: 'Resolution required' });
    const result = await disputeService.resolveDispute(parseInt(disputeId), resolution, resolutionDetails);
    res.json(result);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to resolve dispute' });
  }
});

router.post('/disputes/:disputeId/escalate', async (req, res) => {
  try {
    const { disputeId } = req.params;
    const { reason } = req.body;
    const result = await disputeService.escalateDispute(parseInt(disputeId), reason);
    res.json(result);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to escalate dispute' });
  }
});

router.get('/user-disputes', async (req, res) => {
  try {
    const { userId, userType } = req.query;
    if (!userId || !userType) return res.status(400).json({ error: 'User ID and type required' });
    const disputes = await disputeService.getUserDisputes(parseInt(userId), userType);
    res.json(disputes);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch disputes' });
  }
});

router.get('/dispute-statistics', async (req, res) => {
  try {
    const stats = await disputeService.getDisputeStatistics();
    res.json(stats);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

export default router;
