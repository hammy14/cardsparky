/**
 * Portfolio API Routes
 * Task 1211: Portfolio management endpoints
 */

import express from 'express';
import PortfolioService from '../src/services/portfolioService.js';

const router = express.Router();
const portfolioService = new PortfolioService();

/**
 * Initialize portfolio service with database config
 */
export function initializePortfolioRoutes(dbConfig) {
  portfolioService.initialize(dbConfig);
}

/**
 * GET /api/portfolio/overview
 * Get portfolio overview for seller
 */
router.get('/overview', async (req, res) => {
  try {
    const { sellerId } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const overview = await portfolioService.getPortfolioOverview(parseInt(sellerId));
    res.json(overview);
  } catch (error) {
    console.error('Error fetching portfolio overview:', error);
    res.status(500).json({ error: 'Failed to fetch portfolio overview' });
  }
});

/**
 * GET /api/portfolio/cards
 * Get portfolio cards with pagination and filters
 */
router.get('/cards', async (req, res) => {
  try {
    const { sellerId, page = 1, limit = 20, playerName, cardName, gradeMin, gradeMax, yearMin, yearMax } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const filters = {
      playerName,
      cardName,
      gradeMin: gradeMin ? parseFloat(gradeMin) : null,
      gradeMax: gradeMax ? parseFloat(gradeMax) : null,
      yearMin: yearMin ? parseInt(yearMin) : null,
      yearMax: yearMax ? parseInt(yearMax) : null
    };

    const result = await portfolioService.getPortfolioCards(
      parseInt(sellerId),
      parseInt(page),
      parseInt(limit),
      filters
    );

    res.json(result);
  } catch (error) {
    console.error('Error fetching portfolio cards:', error);
    res.status(500).json({ error: 'Failed to fetch portfolio cards' });
  }
});

/**
 * POST /api/portfolio/cards
 * Add card to portfolio
 */
router.post('/cards', async (req, res) => {
  try {
    const { sellerId, cardName, playerName, cardYear, grade, purchasePrice, currentValue, purchaseDate } = req.body;

    if (!sellerId || !cardName || !playerName) {
      return res.status(400).json({ error: 'Seller ID, card name, and player name are required' });
    }

    const cardData = {
      cardName,
      playerName,
      cardYear: parseInt(cardYear),
      grade: parseFloat(grade),
      purchasePrice: parseFloat(purchasePrice),
      currentValue: parseFloat(currentValue),
      purchaseDate
    };

    const result = await portfolioService.addCardToPortfolio(parseInt(sellerId), cardData);
    res.status(201).json(result);
  } catch (error) {
    console.error('Error adding card to portfolio:', error);
    res.status(500).json({ error: 'Failed to add card to portfolio' });
  }
});

/**
 * PUT /api/portfolio/cards/:cardId
 * Update card in portfolio
 */
router.put('/cards/:cardId', async (req, res) => {
  try {
    const { cardId } = req.params;
    const { currentValue, grade, notes } = req.body;

    const result = await portfolioService.updatePortfolioCard(parseInt(cardId), {
      currentValue: currentValue ? parseFloat(currentValue) : undefined,
      grade: grade ? parseFloat(grade) : undefined,
      notes
    });

    if (!result.success) {
      return res.status(404).json({ error: 'Card not found' });
    }

    res.json({ message: 'Card updated successfully' });
  } catch (error) {
    console.error('Error updating portfolio card:', error);
    res.status(500).json({ error: 'Failed to update card' });
  }
});

/**
 * DELETE /api/portfolio/cards/:cardId
 * Remove card from portfolio (mark as sold)
 */
router.delete('/cards/:cardId', async (req, res) => {
  try {
    const { cardId } = req.params;
    const { sellPrice } = req.body;

    const result = await portfolioService.removeCardFromPortfolio(
      parseInt(cardId),
      sellPrice ? parseFloat(sellPrice) : null
    );

    res.json(result);
  } catch (error) {
    console.error('Error removing card from portfolio:', error);
    res.status(500).json({ error: error.message || 'Failed to remove card' });
  }
});

/**
 * GET /api/portfolio/history
 * Get portfolio sales history
 */
router.get('/history', async (req, res) => {
  try {
    const { sellerId, limit = 50 } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const history = await portfolioService.getPortfolioHistory(parseInt(sellerId), parseInt(limit));
    res.json(history);
  } catch (error) {
    console.error('Error fetching portfolio history:', error);
    res.status(500).json({ error: 'Failed to fetch portfolio history' });
  }
});

/**
 * GET /api/portfolio/statistics
 * Get portfolio statistics
 */
router.get('/statistics', async (req, res) => {
  try {
    const { sellerId } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const stats = await portfolioService.getPortfolioStatistics(parseInt(sellerId));
    res.json(stats);
  } catch (error) {
    console.error('Error fetching portfolio statistics:', error);
    res.status(500).json({ error: 'Failed to fetch portfolio statistics' });
  }
});

/**
 * GET /api/portfolio/grade-distribution
 * Get portfolio grade distribution
 */
router.get('/grade-distribution', async (req, res) => {
  try {
    const { sellerId } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const distribution = await portfolioService.getGradeDistribution(parseInt(sellerId));
    res.json(distribution);
  } catch (error) {
    console.error('Error fetching grade distribution:', error);
    res.status(500).json({ error: 'Failed to fetch grade distribution' });
  }
});

/**
 * GET /api/portfolio/year-distribution
 * Get portfolio year distribution
 */
router.get('/year-distribution', async (req, res) => {
  try {
    const { sellerId } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const distribution = await portfolioService.getYearDistribution(parseInt(sellerId));
    res.json(distribution);
  } catch (error) {
    console.error('Error fetching year distribution:', error);
    res.status(500).json({ error: 'Failed to fetch year distribution' });
  }
});

export default router;
