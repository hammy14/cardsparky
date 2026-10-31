const express = require('express');
const router = express.Router();
const SetRegistryService = require('../src/services/setRegistryService');

let setRegistryService;

// Initialize service
router.use((req, res, next) => {
  if (!setRegistryService) {
    setRegistryService = new SetRegistryService();
    setRegistryService.initialize(req.app.locals.dbConfig);
  }
  next();
});

/**
 * POST /api/set-registry/create
 * Build set registry system
 */
router.post('/create', async (req, res) => {
  try {
    const { userId, setName, setYear, manufacturer, totalCards, description, isPublic } = req.body;

    if (!userId || !setName || !totalCards) {
      return res.status(400).json({ 
        error: 'User ID, set name, and total cards are required' 
      });
    }

    const registry = await setRegistryService.createRegistry({
      userId,
      setName,
      setYear,
      manufacturer,
      totalCards,
      description,
      isPublic
    });

    res.status(201).json(registry);
  } catch (error) {
    console.error('Error creating registry:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/set-registry/:registryId/add-card
 * Add card to registry
 */
router.post('/:registryId/add-card', async (req, res) => {
  try {
    const { registryId } = req.params;
    const { cardNumber, cardName, grade, purchasePrice, purchaseDate } = req.body;

    if (!cardNumber || !cardName) {
      return res.status(400).json({ 
        error: 'Card number and name are required' 
      });
    }

    const card = await setRegistryService.addCardToRegistry(registryId, {
      cardNumber,
      cardName,
      grade,
      purchasePrice,
      purchaseDate
    });

    res.status(201).json(card);
  } catch (error) {
    console.error('Error adding card to registry:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/set-registry/:registryId/gpa
 * Implement GPA calculation
 */
router.get('/:registryId/gpa', async (req, res) => {
  try {
    const { registryId } = req.params;

    const gpa = await setRegistryService.calculateGPA(registryId);
    res.json(gpa);
  } catch (error) {
    console.error('Error calculating GPA:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/set-registry/:registryId/completion
 * Build completion percentage tracking
 */
router.get('/:registryId/completion', async (req, res) => {
  try {
    const { registryId } = req.params;

    const completion = await setRegistryService.getCompletionPercentage(registryId);
    res.json(completion);
  } catch (error) {
    console.error('Error fetching completion:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/set-registry/leaderboards/:setId
 * Implement rankings/leaderboards
 */
router.get('/leaderboards/:setId', async (req, res) => {
  try {
    const { setId } = req.params;
    const { limit = 100 } = req.query;

    const leaderboards = await setRegistryService.getLeaderboards(setId, parseInt(limit));
    res.json(leaderboards);
  } catch (error) {
    console.error('Error fetching leaderboards:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/set-registry/custom
 * Build custom registry creation
 */
router.post('/custom', async (req, res) => {
  try {
    const { userId, registryName, cardList, description } = req.body;

    if (!userId || !registryName) {
      return res.status(400).json({ 
        error: 'User ID and registry name are required' 
      });
    }

    const customRegistry = await setRegistryService.createCustomRegistry(userId, {
      registryName,
      cardList,
      description
    });

    res.status(201).json(customRegistry);
  } catch (error) {
    console.error('Error creating custom registry:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/set-registry/:registryId/share
 * Implement registry sharing
 */
router.post('/:registryId/share', async (req, res) => {
  try {
    const { registryId } = req.params;
    const { sharedWith = [], shareType = 'view', expiresAt } = req.body;

    const share = await setRegistryService.shareRegistry(registryId, {
      sharedWith,
      shareType,
      expiresAt
    });

    res.status(201).json(share);
  } catch (error) {
    console.error('Error sharing registry:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/set-registry/:registryId
 * Get registry details
 */
router.get('/:registryId', async (req, res) => {
  try {
    const { registryId } = req.params;

    const registry = await setRegistryService.getRegistry(registryId);
    res.json(registry);
  } catch (error) {
    console.error('Error fetching registry:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/set-registry/:registryId/stats
 * Get registry statistics
 */
router.get('/:registryId/stats', async (req, res) => {
  try {
    const { registryId } = req.params;

    const stats = await setRegistryService.getRegistryStats(registryId);
    res.json(stats);
  } catch (error) {
    console.error('Error fetching registry stats:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/set-registry/compare
 * Compare registries
 */
router.post('/compare', async (req, res) => {
  try {
    const { registryId1, registryId2 } = req.body;

    if (!registryId1 || !registryId2) {
      return res.status(400).json({ 
        error: 'Two registry IDs are required' 
      });
    }

    const comparison = await setRegistryService.compareRegistries(registryId1, registryId2);
    res.json(comparison);
  } catch (error) {
    console.error('Error comparing registries:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
