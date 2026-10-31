/**
 * Condition Guide API Routes
 * Task 1189: Endpoints for card condition standards and assessments
 */

import express from 'express';
import ConditionService from '../src/services/conditionService.js';

const router = express.Router();
const conditionService = new ConditionService();

/**
 * Initialize condition service with database config
 */
export function initializeConditionRoutes(dbConfig) {
  conditionService.initialize(dbConfig);
}

/**
 * GET /api/conditions
 * Get all condition levels
 */
router.get('/conditions', async (req, res) => {
  try {
    const conditions = await conditionService.getAllConditions();
    res.json(conditions);
  } catch (error) {
    console.error('Error fetching conditions:', error);
    res.status(500).json({ error: 'Failed to fetch conditions' });
  }
});

/**
 * GET /api/conditions/with-criteria
 * Get all conditions with their grading criteria
 */
router.get('/conditions/with-criteria', async (req, res) => {
  try {
    const conditions = await conditionService.getAllConditionsWithCriteria();
    res.json(conditions);
  } catch (error) {
    console.error('Error fetching conditions with criteria:', error);
    res.status(500).json({ error: 'Failed to fetch conditions' });
  }
});

/**
 * GET /api/conditions/:id
 * Get condition by ID with criteria
 */
router.get('/conditions/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const condition = await conditionService.getConditionById(id);
    
    if (!condition) {
      return res.status(404).json({ error: 'Condition not found' });
    }
    
    res.json(condition);
  } catch (error) {
    console.error('Error fetching condition:', error);
    res.status(500).json({ error: 'Failed to fetch condition' });
  }
});

/**
 * GET /api/conditions/key/:key
 * Get condition by key
 */
router.get('/conditions/key/:key', async (req, res) => {
  try {
    const { key } = req.params;
    const condition = await conditionService.getConditionByKey(key);
    
    if (!condition) {
      return res.status(404).json({ error: 'Condition not found' });
    }
    
    res.json(condition);
  } catch (error) {
    console.error('Error fetching condition by key:', error);
    res.status(500).json({ error: 'Failed to fetch condition' });
  }
});

/**
 * POST /api/cards/:cardId/condition-assessment
 * Assess a card's condition
 */
router.post('/cards/:cardId/condition-assessment', async (req, res) => {
  try {
    const { cardId } = req.params;
    const { conditionId, assessedBy, notes, confidenceLevel = 'medium' } = req.body;

    if (!conditionId) {
      return res.status(400).json({ error: 'Condition ID is required' });
    }

    const result = await conditionService.assessCardCondition(
      cardId,
      conditionId,
      assessedBy,
      notes,
      confidenceLevel
    );

    res.status(201).json({
      id: result.insertId,
      cardId,
      conditionId,
      message: 'Condition assessment recorded'
    });
  } catch (error) {
    console.error('Error assessing card condition:', error);
    res.status(500).json({ error: 'Failed to assess card condition' });
  }
});

/**
 * GET /api/cards/:cardId/condition-assessment
 * Get latest condition assessment for a card
 */
router.get('/cards/:cardId/condition-assessment', async (req, res) => {
  try {
    const { cardId } = req.params;
    const assessment = await conditionService.getCardConditionAssessment(cardId);
    
    if (!assessment) {
      return res.status(404).json({ error: 'No condition assessment found' });
    }
    
    res.json(assessment);
  } catch (error) {
    console.error('Error fetching card condition assessment:', error);
    res.status(500).json({ error: 'Failed to fetch condition assessment' });
  }
});

/**
 * GET /api/cards/:cardId/condition-history
 * Get condition assessment history for a card
 */
router.get('/cards/:cardId/condition-history', async (req, res) => {
  try {
    const { cardId } = req.params;
    const history = await conditionService.getCardConditionHistory(cardId);
    res.json(history);
  } catch (error) {
    console.error('Error fetching card condition history:', error);
    res.status(500).json({ error: 'Failed to fetch condition history' });
  }
});

/**
 * PUT /api/condition-assessments/:assessmentId
 * Update a condition assessment
 */
router.put('/condition-assessments/:assessmentId', async (req, res) => {
  try {
    const { assessmentId } = req.params;
    const { conditionId, notes, confidenceLevel = 'medium' } = req.body;

    if (!conditionId) {
      return res.status(400).json({ error: 'Condition ID is required' });
    }

    const result = await conditionService.updateCardConditionAssessment(
      assessmentId,
      conditionId,
      notes,
      confidenceLevel
    );

    res.json({
      id: assessmentId,
      message: 'Condition assessment updated'
    });
  } catch (error) {
    console.error('Error updating condition assessment:', error);
    res.status(500).json({ error: 'Failed to update condition assessment' });
  }
});

/**
 * GET /api/conditions/statistics
 * Get condition statistics
 */
router.get('/conditions/statistics', async (req, res) => {
  try {
    const stats = await conditionService.getConditionStatistics();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching condition statistics:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

/**
 * GET /api/conditions/category/:category
 * Get conditions by category
 */
router.get('/conditions/category/:category', async (req, res) => {
  try {
    const { category } = req.params;
    const conditions = await conditionService.getConditionsByCategory(category);
    res.json(conditions);
  } catch (error) {
    console.error('Error fetching conditions by category:', error);
    res.status(500).json({ error: 'Failed to fetch conditions' });
  }
});

export default router;
