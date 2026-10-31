/**
 * Live Break Routes
 * Handles live break integration with Whatnot and Fanatics Live
 * Tasks: 1289-1293
 */

const express = require('express');
const router = express.Router();
const LiveBreakService = require('../src/services/liveBreakService');
const { authenticate } = require('../middleware/auth');

// Create live break (admin only)
router.post('/', authenticate, async (req, res) => {
  try {
    const liveBreak = await LiveBreakService.createLiveBreak(req.body);
    res.status(201).json(liveBreak);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get live break
router.get('/:breakId', async (req, res) => {
  try {
    const liveBreak = await LiveBreakService.getLiveBreak(req.params.breakId);
    if (!liveBreak) {
      return res.status(404).json({ error: 'Live break not found' });
    }
    res.json(liveBreak);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get active live breaks
router.get('/', async (req, res) => {
  try {
    const breaks = await LiveBreakService.getActiveLiveBreaks();
    res.json(breaks);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get live breaks by platform
router.get('/platform/:platform', async (req, res) => {
  try {
    const breaks = await LiveBreakService.getLiveBreaksByPlatform(req.params.platform);
    res.json(breaks);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get break schedule
router.get('/schedule', async (req, res) => {
  try {
    const schedule = await LiveBreakService.getBreakSchedule(
      req.query.startDate,
      req.query.endDate
    );
    res.json(schedule);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get upcoming breaks
router.get('/upcoming', async (req, res) => {
  try {
    const limit = req.query.limit || 50;
    const breaks = await LiveBreakService.getUpcomingBreaks(limit);
    res.json(breaks);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Create break alert
router.post('/:breakId/alert', authenticate, async (req, res) => {
  try {
    const alert = await LiveBreakService.createBreakAlert(
      req.user.id,
      req.params.breakId,
      req.body.alertType
    );
    res.status(201).json(alert);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get user break alerts
router.get('/user/alerts', authenticate, async (req, res) => {
  try {
    const alerts = await LiveBreakService.getUserBreakAlerts(req.user.id);
    res.json(alerts);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Buy break spot
router.post('/:breakId/buy-spot', authenticate, async (req, res) => {
  try {
    const spot = await LiveBreakService.buyBreakSpot(
      req.user.id,
      req.params.breakId,
      req.body.spotNumber
    );
    res.status(201).json(spot);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Create break result
router.post('/:breakId/results', authenticate, async (req, res) => {
  try {
    const result = await LiveBreakService.createBreakResult(req.params.breakId, req.body);
    res.status(201).json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get break results
router.get('/:breakId/results', async (req, res) => {
  try {
    const results = await LiveBreakService.getBreakResults(req.params.breakId);
    res.json(results);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get user break history
router.get('/user/history', authenticate, async (req, res) => {
  try {
    const limit = req.query.limit || 50;
    const history = await LiveBreakService.getUserBreakHistory(req.user.id, limit);
    res.json(history);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update break status
router.put('/:breakId/status', authenticate, async (req, res) => {
  try {
    const liveBreak = await LiveBreakService.updateBreakStatus(req.params.breakId, req.body.status);
    res.json(liveBreak);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get break statistics
router.get('/stats', async (req, res) => {
  try {
    const stats = await LiveBreakService.getBreakStats();
    res.json(stats);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
