/**
 * Search API Routes
 * Task 1329: Advanced search, filtering, and saved searches
 */

import express from 'express';
import SearchService from '../src/services/searchService.js';

const router = express.Router();
const searchService = new SearchService();

/**
 * Initialize search service with database config
 */
export function initializeSearchRoutes(dbConfig) {
  searchService.initialize(dbConfig);
}

/**
 * POST /api/search/advanced
 * Perform advanced search with filters
 */
router.post('/advanced', async (req, res) => {
  try {
    const { query, filters = {}, sortBy = 'relevance', sortOrder = 'DESC', limit = 20, offset = 0 } = req.body;

    const results = await searchService.advancedSearch(
      query,
      filters,
      sortBy,
      sortOrder,
      limit,
      offset
    );

    res.json(results);
  } catch (error) {
    console.error('Error performing search:', error);
    res.status(500).json({ error: 'Search failed' });
  }
});

/**
 * GET /api/search/suggestions
 * Get search suggestions/autocomplete
 */
router.get('/suggestions', async (req, res) => {
  try {
    const { query, category, limit = 10 } = req.query;

    if (!query) {
      return res.status(400).json({ error: 'Query parameter is required' });
    }

    const suggestions = await searchService.getSuggestions(query, category, parseInt(limit));
    res.json(suggestions);
  } catch (error) {
    console.error('Error fetching suggestions:', error);
    res.status(500).json({ error: 'Failed to fetch suggestions' });
  }
});

/**
 * POST /api/search/save
 * Save a search
 */
router.post('/save', async (req, res) => {
  try {
    const { userId, searchName, searchQuery, filters, sortBy, sortOrder } = req.body;

    if (!userId || !searchName || !searchQuery) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const result = await searchService.saveSearch(
      userId,
      searchName,
      searchQuery,
      filters,
      sortBy,
      sortOrder
    );

    res.status(201).json(result);
  } catch (error) {
    console.error('Error saving search:', error);
    res.status(500).json({ error: 'Failed to save search' });
  }
});

/**
 * GET /api/search/saved
 * Get saved searches for user
 */
router.get('/saved', async (req, res) => {
  try {
    const { userId, limit = 20, offset = 0 } = req.query;

    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const searches = await searchService.getSavedSearches(userId, parseInt(limit), parseInt(offset));
    res.json(searches);
  } catch (error) {
    console.error('Error fetching saved searches:', error);
    res.status(500).json({ error: 'Failed to fetch saved searches' });
  }
});

/**
 * GET /api/search/saved/:searchId
 * Get a specific saved search
 */
router.get('/saved/:searchId', async (req, res) => {
  try {
    const { searchId } = req.params;
    const search = await searchService.getSavedSearch(searchId);

    if (!search) {
      return res.status(404).json({ error: 'Search not found' });
    }

    res.json(search);
  } catch (error) {
    console.error('Error fetching saved search:', error);
    res.status(500).json({ error: 'Failed to fetch saved search' });
  }
});

/**
 * DELETE /api/search/saved/:searchId
 * Delete a saved search
 */
router.delete('/saved/:searchId', async (req, res) => {
  try {
    const { searchId } = req.params;
    const { userId } = req.query;

    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const result = await searchService.deleteSavedSearch(searchId, userId);

    if (!result.success) {
      return res.status(404).json({ error: 'Search not found' });
    }

    res.json({ message: 'Search deleted' });
  } catch (error) {
    console.error('Error deleting saved search:', error);
    res.status(500).json({ error: 'Failed to delete search' });
  }
});

/**
 * POST /api/search/saved/:searchId/favorite
 * Toggle favorite status of a saved search
 */
router.post('/saved/:searchId/favorite', async (req, res) => {
  try {
    const { searchId } = req.params;
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const result = await searchService.toggleFavorite(searchId, userId);
    res.json(result);
  } catch (error) {
    console.error('Error toggling favorite:', error);
    res.status(500).json({ error: 'Failed to toggle favorite' });
  }
});

/**
 * POST /api/search/presets
 * Create a filter preset
 */
router.post('/presets', async (req, res) => {
  try {
    const { userId, presetName, filters, description, isDefault } = req.body;

    if (!userId || !presetName || !filters) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const result = await searchService.createFilterPreset(
      userId,
      presetName,
      filters,
      description,
      isDefault
    );

    res.status(201).json(result);
  } catch (error) {
    console.error('Error creating filter preset:', error);
    res.status(500).json({ error: 'Failed to create filter preset' });
  }
});

/**
 * GET /api/search/presets
 * Get filter presets for user
 */
router.get('/presets', async (req, res) => {
  try {
    const { userId } = req.query;

    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const presets = await searchService.getFilterPresets(userId);
    res.json(presets);
  } catch (error) {
    console.error('Error fetching filter presets:', error);
    res.status(500).json({ error: 'Failed to fetch filter presets' });
  }
});

/**
 * DELETE /api/search/presets/:presetId
 * Delete a filter preset
 */
router.delete('/presets/:presetId', async (req, res) => {
  try {
    const { presetId } = req.params;
    const { userId } = req.query;

    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const result = await searchService.deleteFilterPreset(presetId, userId);

    if (!result.success) {
      return res.status(404).json({ error: 'Preset not found' });
    }

    res.json({ message: 'Preset deleted' });
  } catch (error) {
    console.error('Error deleting filter preset:', error);
    res.status(500).json({ error: 'Failed to delete preset' });
  }
});

/**
 * GET /api/search/facets
 * Get faceted search results
 */
router.get('/facets', async (req, res) => {
  try {
    const { query, filters = {} } = req.query;

    if (!query) {
      return res.status(400).json({ error: 'Query parameter is required' });
    }

    const facets = await searchService.getFacetedResults(query, filters);
    res.json(facets);
  } catch (error) {
    console.error('Error fetching facets:', error);
    res.status(500).json({ error: 'Failed to fetch facets' });
  }
});

/**
 * GET /api/search/analytics
 * Get search analytics
 */
router.get('/analytics', async (req, res) => {
  try {
    const { limit = 20 } = req.query;
    const analytics = await searchService.getSearchAnalytics(parseInt(limit));
    res.json(analytics);
  } catch (error) {
    console.error('Error fetching search analytics:', error);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

export default router;
