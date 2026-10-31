/**
 * Population Data API Routes
 * Task 1220-1224: Grading population data
 */

import express from 'express';
import PopulationService from '../src/services/populationService.js';

const router = express.Router();
const popService = new PopulationService();

export function initializePopulationRoutes(dbConfig) {
  popService.initialize(dbConfig);
}

router.get('/psa', async (req, res) => {
  try {
    const { cardName, year } = req.query;
    if (!cardName || !year) return res.status(400).json({ error: 'Card name and year required' });
    const data = await popService.getPSAPopulation(cardName, year);
    res.json(data);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch PSA population' });
  }
});

router.get('/bgs', async (req, res) => {
  try {
    const { cardName, year } = req.query;
    if (!cardName || !year) return res.status(400).json({ error: 'Card name and year required' });
    const data = await popService.getBGSPopulation(cardName, year);
    res.json(data);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch BGS population' });
  }
});

router.get('/sgc', async (req, res) => {
  try {
    const { cardName, year } = req.query;
    if (!cardName || !year) return res.status(400).json({ error: 'Card name and year required' });
    const data = await popService.getSGCPopulation(cardName, year);
    res.json(data);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch SGC population' });
  }
});

router.get('/cgc', async (req, res) => {
  try {
    const { cardName, year } = req.query;
    if (!cardName || !year) return res.status(400).json({ error: 'Card name and year required' });
    const data = await popService.getCGCPopulation(cardName, year);
    res.json(data);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch CGC population' });
  }
});

router.get('/combined', async (req, res) => {
  try {
    const { cardName, year } = req.query;
    if (!cardName || !year) return res.status(400).json({ error: 'Card name and year required' });
    const data = await popService.getCombinedPopulationReport(cardName, year);
    res.json(data);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch combined population' });
  }
});

router.get('/scarcity', async (req, res) => {
  try {
    const { cardName, year, grade } = req.query;
    if (!cardName || !year || !grade) return res.status(400).json({ error: 'Card name, year, and grade required' });
    const data = await popService.getScarcityIndicators(cardName, year, parseFloat(grade));
    res.json(data);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch scarcity indicators' });
  }
});

export default router;
