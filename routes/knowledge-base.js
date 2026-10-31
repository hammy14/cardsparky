const express = require('express');
const router = express.Router();
const KnowledgeBaseService = require('../src/services/knowledgeBaseService');

let knowledgeBaseService;

// Initialize service
router.use((req, res, next) => {
  if (!knowledgeBaseService) {
    knowledgeBaseService = new KnowledgeBaseService();
    knowledgeBaseService.initialize(req.app.locals.dbConfig);
  }
  next();
});

/**
 * POST /api/knowledge-base/articles
 * Create a new knowledge base article
 */
router.post('/articles', async (req, res) => {
  try {
    const { title, content, category, tags, author, status } = req.body;

    if (!title || !content || !category) {
      return res.status(400).json({ 
        error: 'Title, content, and category are required' 
      });
    }

    const article = await knowledgeBaseService.createArticle({
      title,
      content,
      category,
      tags,
      author,
      status
    });

    res.status(201).json(article);
  } catch (error) {
    console.error('Error creating article:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/knowledge-base/articles/:articleId
 * Get article by ID
 */
router.get('/articles/:articleId', async (req, res) => {
  try {
    const { articleId } = req.params;

    const article = await knowledgeBaseService.getArticle(articleId);
    
    if (!article) {
      return res.status(404).json({ error: 'Article not found' });
    }

    res.json(article);
  } catch (error) {
    console.error('Error fetching article:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/knowledge-base/search
 * Search knowledge base articles
 */
router.get('/search', async (req, res) => {
  try {
    const { q, category, tags, limit = 20, offset = 0 } = req.query;

    const results = await knowledgeBaseService.searchArticles(q, {
      category,
      tags: tags ? tags.split(',') : [],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json(results);
  } catch (error) {
    console.error('Error searching articles:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/knowledge-base/categories/:category
 * Get articles by category
 */
router.get('/categories/:category', async (req, res) => {
  try {
    const { category } = req.params;
    const { limit = 20, offset = 0 } = req.query;

    const articles = await knowledgeBaseService.getArticlesByCategory(
      category,
      parseInt(limit),
      parseInt(offset)
    );

    res.json(articles);
  } catch (error) {
    console.error('Error fetching articles by category:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/knowledge-base/popular
 * Get popular articles
 */
router.get('/popular', async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    const articles = await knowledgeBaseService.getPopularArticles(parseInt(limit));
    res.json(articles);
  } catch (error) {
    console.error('Error fetching popular articles:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * PUT /api/knowledge-base/articles/:articleId
 * Update article
 */
router.put('/articles/:articleId', async (req, res) => {
  try {
    const { articleId } = req.params;
    const { title, content, category, tags, status } = req.body;

    const updated = await knowledgeBaseService.updateArticle(articleId, {
      title,
      content,
      category,
      tags,
      status
    });

    res.json(updated);
  } catch (error) {
    console.error('Error updating article:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * DELETE /api/knowledge-base/articles/:articleId
 * Delete article
 */
router.delete('/articles/:articleId', async (req, res) => {
  try {
    const { articleId } = req.params;

    const result = await knowledgeBaseService.deleteArticle(articleId);
    res.json(result);
  } catch (error) {
    console.error('Error deleting article:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/knowledge-base/feedback
 * Submit article feedback
 */
router.post('/feedback', async (req, res) => {
  try {
    const { articleId, isHelpful, feedback } = req.body;

    if (!articleId || isHelpful === undefined) {
      return res.status(400).json({ 
        error: 'Article ID and feedback are required' 
      });
    }

    const result = await knowledgeBaseService.submitFeedback(
      articleId,
      isHelpful,
      feedback
    );

    res.status(201).json(result);
  } catch (error) {
    console.error('Error submitting feedback:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/knowledge-base/articles/:articleId/stats
 * Get article statistics
 */
router.get('/articles/:articleId/stats', async (req, res) => {
  try {
    const { articleId } = req.params;

    const stats = await knowledgeBaseService.getArticleStats(articleId);
    res.json(stats);
  } catch (error) {
    console.error('Error fetching article stats:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/knowledge-base/categories
 * Get all categories
 */
router.get('/categories', async (req, res) => {
  try {
    const categories = await knowledgeBaseService.getCategories();
    res.json(categories);
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/knowledge-base/faqs
 * Create FAQ entry
 */
router.post('/faqs', async (req, res) => {
  try {
    const { question, answer, category, order } = req.body;

    if (!question || !answer) {
      return res.status(400).json({ 
        error: 'Question and answer are required' 
      });
    }

    const faq = await knowledgeBaseService.createFAQ({
      question,
      answer,
      category,
      order
    });

    res.status(201).json(faq);
  } catch (error) {
    console.error('Error creating FAQ:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/knowledge-base/faqs/:category
 * Get FAQs by category
 */
router.get('/faqs/:category', async (req, res) => {
  try {
    const { category } = req.params;

    const faqs = await knowledgeBaseService.getFAQsByCategory(category);
    res.json(faqs);
  } catch (error) {
    console.error('Error fetching FAQs:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/knowledge-base/faqs
 * Get all FAQs
 */
router.get('/faqs', async (req, res) => {
  try {
    const faqs = await knowledgeBaseService.getAllFAQs();
    res.json(faqs);
  } catch (error) {
    console.error('Error fetching all FAQs:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/knowledge-base/articles/:articleId/related
 * Get related articles
 */
router.get('/articles/:articleId/related', async (req, res) => {
  try {
    const { articleId } = req.params;
    const { limit = 5 } = req.query;

    const related = await knowledgeBaseService.getRelatedArticles(
      articleId,
      parseInt(limit)
    );

    res.json(related);
  } catch (error) {
    console.error('Error fetching related articles:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
