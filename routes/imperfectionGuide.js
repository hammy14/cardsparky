/**
 * Imperfection Guide API Routes
 * Task 1190: Endpoints for card imperfection types and assessments
 */

import express from 'express';
import ImperfectionService from '../src/services/imperfectionService.js';

const router = express.Router();
const imperfectionService = new ImperfectionService();

/**
 * Initialize imperfection service with database config
 */
export function initializeImperfectionRoutes(dbConfig) {
  imperfectionService.initialize(dbConfig);
}

/**
 * GET /api/imperfections
 * Get all imperfection types
 */
router.get('/imperfections', async (req, res) => {
  try {
    const types = await imperfectionService.getAllImperfectionTypes();
    res.json(types);
  } catch (error) {
    console.error('Error fetching imperfection types:', error);
    res.status(500).json({ error: 'Failed to fetch imperfection types' });
  }
});

/**
 * GET /api/imperfections/with-details
 * Get all imperfection types with details
 */
router.get('/imperfections/with-details', async (req, res) => {
  try {
    const types = await imperfectionService.getAllImperfectionTypesWithDetails();
    res.json(types);
  } catch (error) {
    console.error('Error fetching imperfection types with details:', error);
    res.status(500).json({ error: 'Failed to fetch imperfection types' });
  }
});

/**
 * GET /api/imperfections/:id
 * Get imperfection type by ID
 */
router.get('/imperfections/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const type = await imperfectionService.getImperfectionTypeById(id);

    if (!type) {
      return res.status(404).json({ error: 'Imperfection type not found' });
    }

    res.json(type);
  } catch (error) {
    console.error('Error fetching imperfection type:', error);
    res.status(500).json({ error: 'Failed to fetch imperfection type' });
  }
});

/**
 * GET /api/imperfections/key/:key
 * Get imperfection type by key
 */
router.get('/imperfections/key/:key', async (req, res) => {
  try {
    const { key } = req.params;
    const type = await imperfectionService.getImperfectionTypeByKey(key);

    if (!type) {
      return res.status(404).json({ error: 'Imperfection type not found' });
    }

    res.json(type);
  } catch (error) {
    console.error('Error fetching imperfection type by key:', error);
    res.status(500).json({ error: 'Failed to fetch imperfection type' });
  }
});

/**
 * POST /api/cards/:cardId/imperfections
 * Record an imperfection on a card
 */
router.post('/cards/:cardId/imperfections', async (req, res) => {
  try {
    const { cardId } = req.params;
    const { imperfectionId, severityLevel, detectedBy, notes } = req.body;

    if (!imperfectionId) {
      return res.status(400).json({ error: 'Imperfection ID is required' });
    }

    const result = await imperfectionService.recordCardImperfection(
      cardId,
      imperfectionId,
      severityLevel,
      detectedBy,
      notes
    );

    res.status(201).json({
      id: result.insertId,
      cardId,
      imperfectionId,
      message: 'Imperfection recorded'
    });
  } catch (error) {
    console.error('Error recording card imperfection:', error);
    res.status(500).json({ error: 'Failed to record imperfection' });
  }
});

/**
 * GET /api/cards/:cardId/imperfections
 * Get imperfections for a card
 */
router.get('/cards/:cardId/imperfections', async (req, res) => {
  try {
    const { cardId } = req.params;
    const imperfections = await imperfectionService.getCardImperfections(cardId);
    res.json(imperfections);
  } catch (error) {
    console.error('Error fetching card imperfections:', error);
    res.status(500).json({ error: 'Failed to fetch imperfections' });
  }
});

/**
 * PUT /api/card-imperfections/:imperfectionId
 * Update a card imperfection
 */
router.put('/card-imperfections/:imperfectionId', async (req, res) => {
  try {
    const { imperfectionId } = req.params;
    const { severityLevel, notes } = req.body;

    if (!severityLevel) {
      return res.status(400).json({ error: 'Severity level is required' });
    }

    const result = await imperfectionService.updateCardImperfection(
      imperfectionId,
      severityLevel,
      notes
    );

    res.json({
      id: imperfectionId,
      message: 'Imperfection updated'
    });
  } catch (error) {
    console.error('Error updating card imperfection:', error);
    res.status(500).json({ error: 'Failed to update imperfection' });
  }
});

/**
 * DELETE /api/card-imperfections/:imperfectionId
 * Delete a card imperfection
 */
router.delete('/card-imperfections/:imperfectionId', async (req, res) => {
  try {
    const { imperfectionId } = req.params;

    const result = await imperfectionService.deleteCardImperfection(imperfectionId);

    res.json({
      id: imperfectionId,
      message: 'Imperfection deleted'
    });
  } catch (error) {
    console.error('Error deleting card imperfection:', error);
    res.status(500).json({ error: 'Failed to delete imperfection' });
  }
});

/**
 * GET /api/imperfections/statistics
 * Get imperfection statistics
 */
router.get('/imperfections/statistics', async (req, res) => {
  try {
    const stats = await imperfectionService.getImperfectionStatistics();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching imperfection statistics:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

/**
 * GET /api/imperfections/common
 * Get most common imperfections
 */
router.get('/imperfections/common', async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const imperfections = await imperfectionService.getMostCommonImperfections(parseInt(limit));
    res.json(imperfections);
  } catch (error) {
    console.error('Error fetching common imperfections:', error);
    res.status(500).json({ error: 'Failed to fetch imperfections' });
  }
});

export default router;
