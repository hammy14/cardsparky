/**
 * Community Forum Advanced Routes
 * Handles advanced forum features including threads, posts, moderation, and analytics
 * Task: 1265
 */

const express = require('express');
const router = express.Router();
const CommunityForumAdvancedService = require('../src/services/communityForumAdvancedService');
const { authenticate } = require('../middleware/auth');

// Create category (admin only)
router.post('/categories', authenticate, async (req, res) => {
  try {
    const category = await CommunityForumAdvancedService.createCategory(req.body);
    res.status(201).json(category);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get all categories
router.get('/categories', async (req, res) => {
  try {
    const categories = await CommunityForumAdvancedService.getCategories();
    res.json(categories);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Create thread
router.post('/threads', authenticate, async (req, res) => {
  try {
    const thread = await CommunityForumAdvancedService.createThread(req.user.id, req.body);
    res.status(201).json(thread);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get thread
router.get('/threads/:threadId', async (req, res) => {
  try {
    const thread = await CommunityForumAdvancedService.getThread(req.params.threadId);
    if (!thread) {
      return res.status(404).json({ error: 'Thread not found' });
    }
    res.json(thread);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get threads by category
router.get('/categories/:categoryId/threads', async (req, res) => {
  try {
    const limit = req.query.limit || 50;
    const offset = req.query.offset || 0;
    const threads = await CommunityForumAdvancedService.getThreadsByCategory(
      req.params.categoryId,
      limit,
      offset
    );
    res.json(threads);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update thread
router.put('/threads/:threadId', authenticate, async (req, res) => {
  try {
    const thread = await CommunityForumAdvancedService.updateThread(req.params.threadId, req.body);
    res.json(thread);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Delete thread
router.delete('/threads/:threadId', authenticate, async (req, res) => {
  try {
    await CommunityForumAdvancedService.deleteThread(req.params.threadId);
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Create post (reply)
router.post('/threads/:threadId/posts', authenticate, async (req, res) => {
  try {
    const post = await CommunityForumAdvancedService.createPost(
      req.user.id,
      req.params.threadId,
      req.body
    );
    res.status(201).json(post);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get thread posts
router.get('/threads/:threadId/posts', async (req, res) => {
  try {
    const limit = req.query.limit || 50;
    const offset = req.query.offset || 0;
    const posts = await CommunityForumAdvancedService.getThreadPosts(
      req.params.threadId,
      limit,
      offset
    );
    res.json(posts);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Upvote post
router.post('/posts/:postId/upvote', authenticate, async (req, res) => {
  try {
    const vote = await CommunityForumAdvancedService.upvotePost(req.user.id, req.params.postId);
    res.status(201).json(vote);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Downvote post
router.post('/posts/:postId/downvote', authenticate, async (req, res) => {
  try {
    const vote = await CommunityForumAdvancedService.downvotePost(req.user.id, req.params.postId);
    res.status(201).json(vote);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Mark post as solution
router.put('/posts/:postId/solution', authenticate, async (req, res) => {
  try {
    await CommunityForumAdvancedService.markAsSolution(req.params.postId);
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Pin thread
router.put('/threads/:threadId/pin', authenticate, async (req, res) => {
  try {
    await CommunityForumAdvancedService.pinThread(req.params.threadId);
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Lock thread
router.put('/threads/:threadId/lock', authenticate, async (req, res) => {
  try {
    await CommunityForumAdvancedService.lockThread(req.params.threadId);
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Report content
router.post('/report', authenticate, async (req, res) => {
  try {
    const report = await CommunityForumAdvancedService.reportContent(
      req.user.id,
      req.body.contentType,
      req.body.contentId,
      req.body.reason
    );
    res.status(201).json(report);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get forum statistics
router.get('/stats', async (req, res) => {
  try {
    const stats = await CommunityForumAdvancedService.getForumStats();
    res.json(stats);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Search forum
router.get('/search', async (req, res) => {
  try {
    const results = await CommunityForumAdvancedService.searchForum(req.query.q, req.query);
    res.json(results);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get trending topics
router.get('/trending', async (req, res) => {
  try {
    const limit = req.query.limit || 10;
    const topics = await CommunityForumAdvancedService.getTrendingTopics(limit);
    res.json(topics);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get user activity
router.get('/user/activity', authenticate, async (req, res) => {
  try {
    const limit = req.query.limit || 50;
    const activity = await CommunityForumAdvancedService.getUserActivity(req.user.id, limit);
    res.json(activity);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
