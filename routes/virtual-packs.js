/**
 * Virtual Pack Routes
 * Handles virtual pack opening, saved rips, odds display, social sharing, and leaderboards
 * Tasks: 1276-1280
 */

const express = require('express');
const router = express.Router();
const VirtualPackService = require('../src/services/virtualPackService');
const { authenticate } = require('../middleware/auth');

// Create pack (admin only)
router.post('/', authenticate, async (req, res) => {
  try {
    const pack = await VirtualPackService.createPack(req.body);
    res.status(201).json(pack);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get all packs
router.get('/', async (req, res) => {
  try {
    const limit = req.query.limit || 50;
    const offset = req.query.offset || 0;
    const packs = await VirtualPackService.getAllPacks(limit, offset);
    res.json(packs);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get pack by ID
router.get('/:packId', async (req, res) => {
  try {
    const pack = await VirtualPackService.getPack(req.params.packId);
    if (!pack) {
      return res.status(404).json({ error: 'Pack not found' });
    }
    res.json(pack);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Open pack
router.post('/:packId/open', authenticate, async (req, res) => {
  try {
    const rip = await VirtualPackService.openPack(req.user.id, req.params.packId);
    res.status(201).json(rip);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Save pack rip
router.post('/rips/:ripId/save', authenticate, async (req, res) => {
  try {
    const saved = await VirtualPackService.savePack(
      req.params.ripId,
      req.user.id,
      req.body.title,
      req.body.description
    );
    res.status(201).json(saved);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get saved pack rips
router.get('/user/saved', authenticate, async (req, res) => {
  try {
    const limit = req.query.limit || 50;
    const offset = req.query.offset || 0;
    const rips = await VirtualPackService.getSavedPackRips(req.user.id, limit, offset);
    res.json(rips);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get pack odds
router.get('/:packId/odds', async (req, res) => {
  try {
    const odds = await VirtualPackService.getPackOdds(req.params.packId);
    res.json(odds);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Share pack rip
router.post('/rips/:ripId/share', authenticate, async (req, res) => {
  try {
    const share = await VirtualPackService.sharePackRip(
      req.params.ripId,
      req.user.id,
      req.body.platform
    );
    res.status(201).json(share);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get pack rip shares
router.get('/rips/:ripId/shares', async (req, res) => {
  try {
    const shares = await VirtualPackService.getPackRipShares(req.params.ripId);
    res.json(shares);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get leaderboard
router.get('/:packId/leaderboard', async (req, res) => {
  try {
    const limit = req.query.limit || 100;
    const leaderboard = await VirtualPackService.getLeaderboard(req.params.packId, limit);
    res.json(leaderboard);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get user's leaderboard position
router.get('/:packId/leaderboard/user', authenticate, async (req, res) => {
  try {
    const position = await VirtualPackService.getUserLeaderboardPosition(req.user.id, req.params.packId);
    res.json(position);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get pack rip by ID
router.get('/rips/:ripId', async (req, res) => {
  try {
    const rip = await VirtualPackService.getPackRip(req.params.ripId);
    if (!rip) {
      return res.status(404).json({ error: 'Pack rip not found' });
    }
    res.json(rip);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get user's pack rips
router.get('/user/rips', authenticate, async (req, res) => {
  try {
    const limit = req.query.limit || 50;
    const offset = req.query.offset || 0;
    const rips = await VirtualPackService.getUserPackRips(req.user.id, limit, offset);
    res.json(rips);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get best pulls
router.get('/best-pulls', async (req, res) => {
  try {
    const limit = req.query.limit || 50;
    const pulls = await VirtualPackService.getBestPulls(limit);
    res.json(pulls);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
