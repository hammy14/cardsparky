const express = require('express');
const router = express.Router();
const PredictivePricingService = require('../src/services/predictivePricingService');

let predictivePricingService;

// Initialize service
router.use((req, res, next) => {
  if (!predictivePricingService) {
    predictivePricingService = new PredictivePricingService();
    predictivePricingService.initialize(req.app.locals.dbConfig);
  }
  next();
});

/**
 * POST /api/predictive-pricing/predict
 * Build predictive pricing algorithm
 */
router.post('/predict', async (req, res) => {
  try {
    const cardData = req.body;

    if (!cardData.cardId) {
      return res.status(400).json({ error: 'Card ID is required' });
    }

    const prediction = await predictivePricingService.predictPrice(cardData);
    res.json(prediction);
  } catch (error) {
    console.error('Error predicting price:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/predictive-pricing/batch-predict
 * Predict prices for multiple cards
 */
router.post('/batch-predict', async (req, res) => {
  try {
    const { cards = [] } = req.body;

    if (!Array.isArray(cards)) {
      return res.status(400).json({ error: 'Cards array is required' });
    }

    const predictions = await Promise.all(
      cards.map(cardData => predictivePricingService.predictPrice(cardData))
    );

    res.json({ predictions });
  } catch (error) {
    console.error('Error batch predicting prices:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/predictive-pricing/forecast/:cardId
 * Get price forecast
 */
router.get('/forecast/:cardId', async (req, res) => {
  try {
    const { cardId } = req.params;
    const { days = 30 } = req.query;

    const forecast = await predictivePricingService.getPriceForecast(
      cardId,
      parseInt(days)
    );

    res.json(forecast);
  } catch (error) {
    console.error('Error fetching price forecast:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/predictive-pricing/compare/:cardId
 * Compare predicted vs actual prices
 */
router.get('/compare/:cardId', async (req, res) => {
  try {
    const { cardId } = req.params;

    const comparison = await predictivePricingService.compareActualVsPredicted(cardId);
    res.json(comparison);
  } catch (error) {
    console.error('Error comparing prices:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/predictive-pricing/sensitivity/:cardId
 * Get price sensitivity analysis
 */
router.get('/sensitivity/:cardId', async (req, res) => {
  try {
    const { cardId } = req.params;

    const sensitivity = await predictivePricingService.getPriceSensitivity(cardId);
    res.json(sensitivity);
  } catch (error) {
    console.error('Error fetching price sensitivity:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/predictive-pricing/recommendations/:cardId
 * Get price recommendations
 */
router.get('/recommendations/:cardId', async (req, res) => {
  try {
    const { cardId } = req.params;
    const { currentPrice = 100 } = req.query;

    const recommendations = await predictivePricingService.getPriceRecommendations(
      cardId,
      parseFloat(currentPrice)
    );

    res.json(recommendations);
  } catch (error) {
    console.error('Error fetching price recommendations:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
