/**
 * Gamification Routes
 * Handles gamification features including badges, achievements, points, and rewards
 * Task: 1266
 */

const express = require('express');
const router = express.Router();
const GamificationService = require('../src/services/gamificationService');
const { authenticate } = require('../middleware/auth');

// Create badge (admin only)
router.post('/badges', authenticate, async (req, res) => {
  try {
    const badge = await GamificationService.createBadge(req.body);
    res.status(201).json(badge);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get all badges
router.get('/badges', async (req, res) => {
  try {
    const badges = await GamificationService.getAllBadges();
    res.json(badges);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get badge
router.get('/badges/:badgeId', async (req, res) => {
  try {
    const badge = await GamificationService.getBadge(req.params.badgeId);
    if (!badge) {
      return res.status(404).json({ error: 'Badge not found' });
    }
    res.json(badge);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Award badge to user (admin only)
router.post('/badges/:badgeId/award', authenticate, async (req, res) => {
  try {
    const award = await GamificationService.awardBadge(req.body.userId, req.params.badgeId);
    res.status(201).json(award);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get user badges
router.get('/user/badges', authenticate, async (req, res) => {
  try {
    const badges = await GamificationService.getUserBadges(req.user.id);
    res.json(badges);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Add points to user (admin only)
router.post('/points', authenticate, async (req, res) => {
  try {
    const transaction = await GamificationService.addPoints(
      req.body.userId,
      req.body.points,
      req.body.reason
    );
    res.status(201).json(transaction);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get user points
router.get('/user/points', authenticate, async (req, res) => {
  try {
    const points = await GamificationService.getUserPoints(req.user.id);
    res.json(points);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Create achievement (admin only)
router.post('/achievements', authenticate, async (req, res) => {
  try {
    const achievement = await GamificationService.createAchievement(req.body);
    res.status(201).json(achievement);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get all achievements
router.get('/achievements', async (req, res) => {
  try {
    const achievements = await GamificationService.getAllAchievements();
    res.json(achievements);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get achievement
router.get('/achievements/:achievementId', async (req, res) => {
  try {
    const achievement = await GamificationService.getAchievement(req.params.achievementId);
    if (!achievement) {
      return res.status(404).json({ error: 'Achievement not found' });
    }
    res.json(achievement);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update achievement progress
router.put('/achievements/:achievementId/progress', authenticate, async (req, res) => {
  try {
    const progress = await GamificationService.updateAchievementProgress(
      req.user.id,
      req.params.achievementId,
      req.body.progress
    );
    res.json(progress);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get user achievements
router.get('/user/achievements', authenticate, async (req, res) => {
  try {
    const achievements = await GamificationService.getUserAchievements(req.user.id);
    res.json(achievements);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get leaderboard
router.get('/leaderboard', async (req, res) => {
  try {
    const limit = req.query.limit || 100;
    const leaderboard = await GamificationService.getLeaderboard(limit);
    res.json(leaderboard);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get user leaderboard position
router.get('/user/leaderboard-position', authenticate, async (req, res) => {
  try {
    const position = await GamificationService.getUserLeaderboardPosition(req.user.id);
    res.json(position);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Create reward (admin only)
router.post('/rewards', authenticate, async (req, res) => {
  try {
    const reward = await GamificationService.createReward(req.body);
    res.status(201).json(reward);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get all rewards
router.get('/rewards', async (req, res) => {
  try {
    const rewards = await GamificationService.getAllRewards();
    res.json(rewards);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get reward
router.get('/rewards/:rewardId', async (req, res) => {
  try {
    const reward = await GamificationService.getReward(req.params.rewardId);
    if (!reward) {
      return res.status(404).json({ error: 'Reward not found' });
    }
    res.json(reward);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Redeem reward
router.post('/rewards/:rewardId/redeem', authenticate, async (req, res) => {
  try {
    const redemption = await GamificationService.redeemReward(req.user.id, req.params.rewardId);
    res.status(201).json(redemption);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get user redeemed rewards
router.get('/user/redeemed-rewards', authenticate, async (req, res) => {
  try {
    const rewards = await GamificationService.getUserRedeemedRewards(req.user.id);
    res.json(rewards);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get gamification statistics
router.get('/stats', async (req, res) => {
  try {
    const stats = await GamificationService.getGamificationStats();
    res.json(stats);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
