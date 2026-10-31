/**
 * Grading Integration Routes
 * Handles grading company partnerships, submission workflows, pricing, and tracking
 * Tasks: 1281-1284
 */

const express = require('express');
const router = express.Router();
const GradingIntegrationService = require('../src/services/gradingIntegrationService');
const { authenticate } = require('../middleware/auth');

// Create submission
router.post('/submissions', authenticate, async (req, res) => {
  try {
    const submission = await GradingIntegrationService.createSubmission(req.user.id, req.body);
    res.status(201).json(submission);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Add card to submission
router.post('/submissions/:submissionId/cards', authenticate, async (req, res) => {
  try {
    const card = await GradingIntegrationService.addCardToSubmission(req.params.submissionId, req.body);
    res.status(201).json(card);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get submission
router.get('/submissions/:submissionId', async (req, res) => {
  try {
    const submission = await GradingIntegrationService.getSubmission(req.params.submissionId);
    if (!submission) {
      return res.status(404).json({ error: 'Submission not found' });
    }
    res.json(submission);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get submission cards
router.get('/submissions/:submissionId/cards', async (req, res) => {
  try {
    const cards = await GradingIntegrationService.getSubmissionCards(req.params.submissionId);
    res.json(cards);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get partnership pricing
router.get('/pricing/:gradingCompany/:serviceLevel', async (req, res) => {
  try {
    const pricing = await GradingIntegrationService.getPartnershipPricing(
      req.params.gradingCompany,
      req.params.serviceLevel
    );
    res.json(pricing);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get all partnership pricing
router.get('/pricing', async (req, res) => {
  try {
    const pricing = await GradingIntegrationService.getAllPartnershipPricing();
    res.json(pricing);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Calculate submission cost
router.post('/calculate-cost', async (req, res) => {
  try {
    const cost = await GradingIntegrationService.calculateSubmissionCost(
      req.body.gradingCompany,
      req.body.cardCount,
      req.body.serviceLevel
    );
    res.json(cost);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Track submission
router.get('/submissions/:submissionId/track', async (req, res) => {
  try {
    const tracking = await GradingIntegrationService.trackSubmission(req.params.submissionId);
    res.json(tracking);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update submission status
router.put('/submissions/:submissionId/status', authenticate, async (req, res) => {
  try {
    const tracking = await GradingIntegrationService.updateSubmissionStatus(
      req.params.submissionId,
      req.body.status,
      req.body.trackingNumber
    );
    res.json(tracking);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get user submissions
router.get('/user/submissions', authenticate, async (req, res) => {
  try {
    const limit = req.query.limit || 50;
    const offset = req.query.offset || 0;
    const submissions = await GradingIntegrationService.getUserSubmissions(req.user.id, limit, offset);
    res.json(submissions);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Create grade and list order
router.post('/grade-and-list', authenticate, async (req, res) => {
  try {
    const order = await GradingIntegrationService.createGradeAndListOrder(req.user.id, req.body);
    res.status(201).json(order);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Add card to grade and list order
router.post('/grade-and-list/:orderId/cards', authenticate, async (req, res) => {
  try {
    const card = await GradingIntegrationService.addCardToGradeAndListOrder(req.params.orderId, req.body);
    res.status(201).json(card);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get grade and list order
router.get('/grade-and-list/:orderId', async (req, res) => {
  try {
    const order = await GradingIntegrationService.getGradeAndListOrder(req.params.orderId);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    res.json(order);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get grade and list order cards
router.get('/grade-and-list/:orderId/cards', async (req, res) => {
  try {
    const cards = await GradingIntegrationService.getGradeAndListOrderCards(req.params.orderId);
    res.json(cards);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update grade and list order status
router.put('/grade-and-list/:orderId/status', authenticate, async (req, res) => {
  try {
    const order = await GradingIntegrationService.updateGradeAndListOrderStatus(
      req.params.orderId,
      req.body.status,
      req.body.listingUrl
    );
    res.json(order);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get user grade and list orders
router.get('/user/grade-and-list', authenticate, async (req, res) => {
  try {
    const limit = req.query.limit || 50;
    const offset = req.query.offset || 0;
    const orders = await GradingIntegrationService.getUserGradeAndListOrders(req.user.id, limit, offset);
    res.json(orders);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get grading companies
router.get('/companies', async (req, res) => {
  try {
    const companies = await GradingIntegrationService.getGradingCompanies();
    res.json(companies);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get service levels for company
router.get('/companies/:gradingCompany/service-levels', async (req, res) => {
  try {
    const levels = await GradingIntegrationService.getServiceLevels(req.params.gradingCompany);
    res.json(levels);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
