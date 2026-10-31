/**
 * Seller Feedback API Routes
 * Task 1201: Manage seller feedback and reviews
 */

import express from 'express';
import FeedbackService from '../src/services/feedbackService.js';

const router = express.Router();
const feedbackService = new FeedbackService();

/**
 * Initialize feedback service with database config
 */
export function initializeSellerFeedbackRoutes(dbConfig) {
  feedbackService.initialize(dbConfig);
}

/**
 * POST /api/seller-feedback/:sellerId
 * Submit feedback for seller
 */
router.post('/:sellerId', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const feedbackData = req.body;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    if (!feedbackData.rating || !feedbackData.title || !feedbackData.comment) {
      return res.status(400).json({ error: 'Rating, title, and comment are required' });
    }

    const result = await feedbackService.submitFeedback({
      ...feedbackData,
      sellerId
    });

    res.status(201).json(result);
  } catch (error) {
    console.error('Error submitting feedback:', error);
    res.status(500).json({ error: 'Failed to submit feedback' });
  }
});

/**
 * GET /api/seller-feedback/:sellerId
 * Get feedback for seller
 */
router.get('/:sellerId', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const { limit = 50, offset = 0, filter = 'all', sort = 'recent' } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    let query = `SELECT * FROM seller_feedback WHERE seller_id = ?`;
    const params = [sellerId];

    // Apply filter
    if (filter !== 'all') {
      query += ` AND feedback_type = ?`;
      params.push(filter);
    }

    // Apply sort
    switch (sort) {
      case 'oldest':
        query += ` ORDER BY created_at ASC`;
        break;
      case 'highest':
        query += ` ORDER BY rating DESC`;
        break;
      case 'lowest':
        query += ` ORDER BY rating ASC`;
        break;
      case 'helpful':
        query += ` ORDER BY helpful_count DESC`;
        break;
      case 'recent':
      default:
        query += ` ORDER BY created_at DESC`;
    }

    query += ` LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), parseInt(offset));

    const result = await feedbackService.getSellerFeedback(
      sellerId,
      parseInt(limit),
      parseInt(offset)
    );

    res.json(result);
  } catch (error) {
    console.error('Error fetching feedback:', error);
    res.status(500).json({ error: 'Failed to fetch feedback' });
  }
});

/**
 * GET /api/seller-feedback/:sellerId/summary
 * Get feedback summary for seller
 */
router.get('/:sellerId/summary', async (req, res) => {
  try {
    const { sellerId } = req.params;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const summary = await feedbackService.getFeedbackSummary(sellerId);
    res.json(summary);
  } catch (error) {
    console.error('Error fetching feedback summary:', error);
    res.status(500).json({ error: 'Failed to fetch summary' });
  }
});

/**
 * POST /api/seller-feedback/:feedbackId/response
 * Add seller response to feedback
 */
router.post('/:feedbackId/response', async (req, res) => {
  try {
    const { feedbackId } = req.params;
    const { response } = req.body;

    if (!feedbackId || !response) {
      return res.status(400).json({ error: 'Feedback ID and response are required' });
    }

    const result = await feedbackService.addSellerResponse(feedbackId, response);
    res.json(result);
  } catch (error) {
    console.error('Error adding seller response:', error);
    res.status(500).json({ error: 'Failed to add response' });
  }
});

/**
 * POST /api/seller-feedback/:feedbackId/flag
 * Flag feedback for moderation
 */
router.post('/:feedbackId/flag', async (req, res) => {
  try {
    const { feedbackId } = req.params;
    const { reason } = req.body;

    if (!feedbackId || !reason) {
      return res.status(400).json({ error: 'Feedback ID and reason are required' });
    }

    const result = await feedbackService.flagFeedback(feedbackId, reason);
    res.json(result);
  } catch (error) {
    console.error('Error flagging feedback:', error);
    res.status(500).json({ error: 'Failed to flag feedback' });
  }
});

/**
 * GET /api/seller-feedback/:sellerId/analytics
 * Get feedback analytics for seller
 */
router.get('/:sellerId/analytics', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const { days = 30 } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const analytics = await feedbackService.getFeedbackAnalytics(sellerId, parseInt(days));
    res.json(analytics);
  } catch (error) {
    console.error('Error fetching feedback analytics:', error);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

/**
 * POST /api/seller-feedback/:sellerId/template
 * Create response template
 */
router.post('/:sellerId/template', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const templateData = req.body;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const result = await feedbackService.createResponseTemplate(sellerId, templateData);
    res.status(201).json(result);
  } catch (error) {
    console.error('Error creating response template:', error);
    res.status(500).json({ error: 'Failed to create template' });
  }
});

/**
 * GET /api/seller-feedback/:sellerId/templates
 * Get response templates for seller
 */
router.get('/:sellerId/templates', async (req, res) => {
  try {
    const { sellerId } = req.params;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const templates = await feedbackService.getResponseTemplates(sellerId);
    res.json(templates);
  } catch (error) {
    console.error('Error fetching response templates:', error);
    res.status(500).json({ error: 'Failed to fetch templates' });
  }
});

/**
 * POST /api/seller-feedback/:feedbackId/helpful
 * Mark feedback as helpful or unhelpful
 */
router.post('/:feedbackId/helpful', async (req, res) => {
  try {
    const { feedbackId } = req.params;
    const { helpful = true } = req.query;

    if (!feedbackId) {
      return res.status(400).json({ error: 'Feedback ID is required' });
    }

    const result = await feedbackService.markFeedbackHelpful(
      feedbackId,
      helpful === 'true'
    );
    res.json(result);
  } catch (error) {
    console.error('Error marking feedback:', error);
    res.status(500).json({ error: 'Failed to mark feedback' });
  }
});

export default router;
