const express = require('express');
const router = express.Router();
const AIGradingService = require('../src/services/aiGradingService');

let aiGradingService;

// Initialize service
router.use((req, res, next) => {
  if (!aiGradingService) {
    aiGradingService = new AIGradingService();
    aiGradingService.initialize(req.app.locals.dbConfig);
  }
  next();
});

/**
 * POST /api/ai-grading/grade
 * Grade a card using AI model
 */
router.post('/grade', async (req, res) => {
  try {
    const { cardData } = req.body;
    
    if (!cardData) {
      return res.status(400).json({ error: 'Card data is required' });
    }

    const result = await aiGradingService.gradeCard(cardData);
    res.json(result);
  } catch (error) {
    console.error('Error grading card:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/ai-grading/batch-grade
 * Grade multiple cards in batch
 */
router.post('/batch-grade', async (req, res) => {
  try {
    const { cards } = req.body;
    
    if (!Array.isArray(cards)) {
      return res.status(400).json({ error: 'Cards array is required' });
    }

    const results = await Promise.all(
      cards.map(cardData => aiGradingService.gradeCard(cardData))
    );
    
    res.json({ results });
  } catch (error) {
    console.error('Error batch grading cards:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/ai-grading/model-performance
 * Get AI model performance metrics
 */
router.get('/model-performance', async (req, res) => {
  try {
    const performance = await aiGradingService.getModelPerformance();
    res.json(performance);
  } catch (error) {
    console.error('Error fetching model performance:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/ai-grading/feedback
 * Submit feedback on AI grading for model improvement
 */
router.post('/feedback', async (req, res) => {
  try {
    const { gradeId, actualGrade, feedback } = req.body;
    
    if (!gradeId || !actualGrade) {
      return res.status(400).json({ error: 'Grade ID and actual grade are required' });
    }

    const result = await aiGradingService.submitFeedback(gradeId, actualGrade, feedback);
    res.json(result);
  } catch (error) {
    console.error('Error submitting feedback:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/ai-grading/history/:sellerId
 * Get grading history for a seller
 */
router.get('/history/:sellerId', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const { limit = 50, offset = 0 } = req.query;

    const history = await aiGradingService.getGradingHistory(sellerId, limit, offset);
    res.json(history);
  } catch (error) {
    console.error('Error fetching grading history:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/ai-grading/compare
 * Compare AI grade with professional grading services
 */
router.post('/compare', async (req, res) => {
  try {
    const { cardData, professionalGrades } = req.body;
    
    if (!cardData) {
      return res.status(400).json({ error: 'Card data is required' });
    }

    const aiGrade = await aiGradingService.gradeCard(cardData);
    const comparison = {
      aiGrade,
      professionalGrades: professionalGrades || [],
      accuracy: aiGradingService.calculateAccuracy(aiGrade, professionalGrades)
    };
    
    res.json(comparison);
  } catch (error) {
    console.error('Error comparing grades:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
