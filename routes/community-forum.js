const express = require('express');
const router = express.Router();
const CommunityForumService = require('../src/services/communityForumService');

let communityForumService;

// Initialize service
router.use((req, res, next) => {
  if (!communityForumService) {
    communityForumService = new CommunityForumService();
    communityForumService.initialize(req.app.locals.dbConfig);
  }
  next();
});

/**
 * POST /api/community-forum/categories
 * Create forum category
 */
router.post('/categories', async (req, res) => {
  try {
    const { name, description, icon, order, isPublic } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Category name is required' });
    }

    const category = await communityForumService.createCategory({
      name,
      description,
      icon,
      order,
      isPublic
    });

    res.status(201).json(category);
  } catch (error) {
    console.error('Error creating category:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/community-forum/categories
 * Get forum categories
 */
router.get('/categories', async (req, res) => {
  try {
    const { isPublic = true, limit = 50, offset = 0 } = req.query;

    const categories = await communityForumService.getCategories({
      isPublic: isPublic === 'true',
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json(categories);
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/community-forum/threads
 * Create forum thread
 */
router.post('/threads', async (req, res) => {
  try {
    const { categoryId, userId, title, content, tags, isPinned, isLocked } = req.body;

    if (!categoryId || !userId || !title || !content) {
      return res.status(400).json({ 
        error: 'Category ID, user ID, title, and content are required' 
      });
    }

    const thread = await communityForumService.createThread({
      categoryId,
      userId,
      title,
      content,
      tags,
      isPinned,
      isLocked
    });

    res.status(201).json(thread);
  } catch (error) {
    console.error('Error creating thread:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/community-forum/categories/:categoryId/threads
 * Get threads by category
 */
router.get('/categories/:categoryId/threads', async (req, res) => {
  try {
    const { categoryId } = req.params;
    const { sortBy = 'recent', limit = 20, offset = 0 } = req.query;

    const threads = await communityForumService.getThreadsByCategory(categoryId, {
      sortBy,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json(threads);
  } catch (error) {
    console.error('Error fetching threads:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/community-forum/threads/:threadId
 * Get thread details
 */
router.get('/threads/:threadId', async (req, res) => {
  try {
    const { threadId } = req.params;

    const thread = await communityForumService.getThread(threadId);
    res.json(thread);
  } catch (error) {
    console.error('Error fetching thread:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/community-forum/posts
 * Create forum post/reply
 */
router.post('/posts', async (req, res) => {
  try {
    const { threadId, userId, content, attachments } = req.body;

    if (!threadId || !userId || !content) {
      return res.status(400).json({ 
        error: 'Thread ID, user ID, and content are required' 
      });
    }

    const post = await communityForumService.createPost({
      threadId,
      userId,
      content,
      attachments
    });

    res.status(201).json(post);
  } catch (error) {
    console.error('Error creating post:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/community-forum/threads/:threadId/posts
 * Get thread posts/replies
 */
router.get('/threads/:threadId/posts', async (req, res) => {
  try {
    const { threadId } = req.params;
    const { sortBy = 'recent', limit = 20, offset = 0 } = req.query;

    const posts = await communityForumService.getThreadPosts(threadId, {
      sortBy,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json(posts);
  } catch (error) {
    console.error('Error fetching posts:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/community-forum/like
 * Like thread or post
 */
router.post('/like', async (req, res) => {
  try {
    const { contentId, userId, contentType = 'thread' } = req.body;

    if (!contentId || !userId) {
      return res.status(400).json({ 
        error: 'Content ID and user ID are required' 
      });
    }

    const like = await communityForumService.likeContent(contentId, userId, contentType);
    res.status(201).json(like);
  } catch (error) {
    console.error('Error liking content:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/community-forum/search
 * Search forum
 */
router.get('/search', async (req, res) => {
  try {
    const { q, searchIn = 'all', categoryId, limit = 20, offset = 0 } = req.query;

    if (!q) {
      return res.status(400).json({ error: 'Search query is required' });
    }

    const results = await communityForumService.searchForum(q, {
      searchIn,
      categoryId,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json(results);
  } catch (error) {
    console.error('Error searching forum:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/community-forum/user/:userId/activity
 * Get user forum activity
 */
router.get('/user/:userId/activity', async (req, res) => {
  try {
    const { userId } = req.params;

    const activity = await communityForumService.getUserActivity(userId);
    res.json(activity);
  } catch (error) {
    console.error('Error fetching user activity:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/community-forum/stats
 * Get forum statistics
 */
router.get('/stats', async (req, res) => {
  try {
    const stats = await communityForumService.getForumStats();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching forum stats:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/community-forum/moderate
 * Moderate content
 */
router.post('/moderate', async (req, res) => {
  try {
    const { contentId, action, reason } = req.body;

    if (!contentId || !action) {
      return res.status(400).json({ 
        error: 'Content ID and action are required' 
      });
    }

    const moderation = await communityForumService.moderateContent(contentId, action, reason);
    res.json(moderation);
  } catch (error) {
    console.error('Error moderating content:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/community-forum/trending
 * Get trending topics
 */
router.get('/trending', async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    const trending = await communityForumService.getTrendingTopics(parseInt(limit));
    res.json(trending);
  } catch (error) {
    console.error('Error fetching trending topics:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
