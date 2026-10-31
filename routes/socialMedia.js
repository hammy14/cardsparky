/**
 * Social Media Integration Routes
 * Task 1323: Social media integration routes
 */

import express from 'express';
import socialMediaService from '../src/services/socialMediaService.js';

const router = express.Router();

/**
 * Initialize social media service
 */
router.post('/initialize', (req, res) => {
  try {
    const { config } = req.body;
    socialMediaService.initialize(config || {});
    res.json({ success: true, message: 'Social media service initialized' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/social/providers
 * Get available social providers
 */
router.get('/providers', (req, res) => {
  try {
    const providers = socialMediaService.getAvailableProviders();
    res.json({ success: true, providers });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/social/login/:provider
 * Get social login URL
 */
router.get('/login/:provider', (req, res) => {
  try {
    const { provider } = req.params;
    const { redirectUri } = req.query;

    if (!redirectUri) {
      return res.status(400).json({ error: 'redirectUri is required' });
    }

    const loginUrl = socialMediaService.getSocialLoginUrl(provider, redirectUri);
    res.json({ success: true, loginUrl });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/social/callback/:provider
 * Handle social login callback
 */
router.post('/callback/:provider', async (req, res) => {
  try {
    const { provider } = req.params;
    const { code, state } = req.body;

    if (!code) {
      return res.status(400).json({ error: 'code is required' });
    }

    const socialAccount = await socialMediaService.handleSocialLoginCallback(provider, code, state);
    res.json({ success: true, socialAccount });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/social/link
 * Link social account to user
 */
router.post('/link', (req, res) => {
  try {
    const { userId, socialAccount } = req.body;

    if (!userId || !socialAccount) {
      return res.status(400).json({ error: 'userId and socialAccount are required' });
    }

    const linked = socialMediaService.linkSocialAccount(userId, socialAccount);
    res.json({ success: true, linked });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/social/unlink
 * Unlink social account
 */
router.post('/unlink', (req, res) => {
  try {
    const { userId, provider } = req.body;

    if (!userId || !provider) {
      return res.status(400).json({ error: 'userId and provider are required' });
    }

    const result = socialMediaService.unlinkSocialAccount(userId, provider);
    res.json({ success: true, result });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/social/accounts/:userId
 * Get user's social accounts
 */
router.get('/accounts/:userId', (req, res) => {
  try {
    const accounts = socialMediaService.getUserSocialAccounts(req.params.userId);
    res.json({ success: true, accounts });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/social/share
 * Share content on social media
 */
router.post('/share', async (req, res) => {
  try {
    const { provider, content } = req.body;

    if (!provider || !content) {
      return res.status(400).json({ error: 'provider and content are required' });
    }

    const result = await socialMediaService.shareContent(provider, content);
    res.json({ success: true, result });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/social/share-multiple
 * Share to multiple platforms
 */
router.post('/share-multiple', async (req, res) => {
  try {
    const { platforms, content } = req.body;

    if (!platforms || !content) {
      return res.status(400).json({ error: 'platforms and content are required' });
    }

    const results = await socialMediaService.shareToMultiplePlatforms(platforms, content);
    res.json({ success: true, results });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/social/share/:shareId/metrics
 * Get share metrics
 */
router.get('/share/:shareId/metrics', (req, res) => {
  try {
    const metrics = socialMediaService.getShareMetrics(req.params.shareId);

    if (!metrics) {
      return res.status(404).json({ error: 'Share not found' });
    }

    res.json({ success: true, metrics });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * PUT /api/social/share/:shareId/metrics
 * Update share metrics
 */
router.put('/share/:shareId/metrics', (req, res) => {
  try {
    const { metrics } = req.body;

    if (!metrics) {
      return res.status(400).json({ error: 'metrics are required' });
    }

    const updated = socialMediaService.updateShareMetrics(req.params.shareId, metrics);
    res.json({ success: true, updated });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/social/share-buttons
 * Get social share buttons config
 */
router.get('/share-buttons', (req, res) => {
  try {
    const { content } = req.query;

    if (!content) {
      return res.status(400).json({ error: 'content is required' });
    }

    const buttons = socialMediaService.getSocialShareButtons(JSON.parse(content));
    res.json({ success: true, buttons });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/social/feed/:provider/:userId
 * Get social feed
 */
router.get('/feed/:provider/:userId', async (req, res) => {
  try {
    const feed = await socialMediaService.getSocialFeed(req.params.provider, req.params.userId);
    res.json({ success: true, feed });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/social/post
 * Post to social media
 */
router.post('/post', async (req, res) => {
  try {
    const { provider, userId, content } = req.body;

    if (!provider || !userId || !content) {
      return res.status(400).json({ error: 'provider, userId, and content are required' });
    }

    const post = await socialMediaService.postToSocial(provider, userId, content);
    res.json({ success: true, post });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
