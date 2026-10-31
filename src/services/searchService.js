/**
 * Search Service
 * Task 1329: Advanced search, filtering, and saved searches
 */

import mysql from 'mysql2/promise';

class SearchService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Perform advanced search with filters
   */
  async advancedSearch(query, filters = {}, sortBy = 'relevance', sortOrder = 'DESC', limit = 20, offset = 0) {
    try {
      const connection = await this.pool.getConnection();

      // Build search query
      let sqlQuery = `
        SELECT c.*, 
               COUNT(*) OVER() as total_count
        FROM cards c
        WHERE 1=1
      `;
      const params = [];

      // Add text search
      if (query) {
        sqlQuery += ` AND (c.name LIKE ? OR c.description LIKE ? OR c.player_name LIKE ?)`;
        const searchTerm = `%${query}%`;
        params.push(searchTerm, searchTerm, searchTerm);
      }

      // Add filters
      if (filters.brand) {
        sqlQuery += ` AND c.brand = ?`;
        params.push(filters.brand);
      }

      if (filters.sport) {
        sqlQuery += ` AND c.sport = ?`;
        params.push(filters.sport);
      }

      if (filters.year) {
        sqlQuery += ` AND c.year = ?`;
        params.push(filters.year);
      }

      if (filters.condition) {
        sqlQuery += ` AND c.condition = ?`;
        params.push(filters.condition);
      }

      if (filters.gradeMin && filters.gradeMax) {
        sqlQuery += ` AND c.grade BETWEEN ? AND ?`;
        params.push(filters.gradeMin, filters.gradeMax);
      }

      if (filters.priceMin && filters.priceMax) {
        sqlQuery += ` AND c.price BETWEEN ? AND ?`;
        params.push(filters.priceMin, filters.priceMax);
      }

      if (filters.rarity) {
        sqlQuery += ` AND c.rarity = ?`;
        params.push(filters.rarity);
      }

      // Add sorting
      const validSortFields = ['relevance', 'price', 'year', 'grade', 'created_at'];
      const sortField = validSortFields.includes(sortBy) ? sortBy : 'relevance';
      const order = sortOrder.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

      sqlQuery += ` ORDER BY c.${sortField} ${order}`;
      sqlQuery += ` LIMIT ? OFFSET ?`;
      params.push(limit, offset);

      // Record search history
      await this.recordSearchHistory(null, query, filters, limit);

      const [results] = await connection.query(sqlQuery, params);
      connection.release();

      return {
        results,
        total: results.length > 0 ? results[0].total_count : 0,
        limit,
        offset
      };
    } catch (error) {
      console.error('Error performing search:', error);
      throw error;
    }
  }

  /**
   * Get search suggestions/autocomplete
   */
  async getSuggestions(query, category = null, limit = 10) {
    try {
      const connection = await this.pool.getConnection();

      let sqlQuery = `
        SELECT suggestion_text, suggestion_type, category, popularity_score
        FROM search_suggestions
        WHERE is_active = TRUE
        AND suggestion_text LIKE ?
      `;
      const params = [`%${query}%`];

      if (category) {
        sqlQuery += ` AND (category = ? OR category = 'all')`;
        params.push(category);
      }

      sqlQuery += ` ORDER BY popularity_score DESC LIMIT ?`;
      params.push(limit);

      const [suggestions] = await connection.query(sqlQuery, params);
      connection.release();

      return suggestions;
    } catch (error) {
      console.error('Error fetching suggestions:', error);
      throw error;
    }
  }

  /**
   * Save a search
   */
  async saveSearch(userId, searchName, searchQuery, filters, sortBy = 'relevance', sortOrder = 'ASC') {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `INSERT INTO saved_searches (user_id, search_name, search_query, filters, sort_by, sort_order)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [userId, searchName, searchQuery, JSON.stringify(filters), sortBy, sortOrder]
      );

      connection.release();

      return {
        searchId: result.insertId,
        searchName,
        message: 'Search saved successfully'
      };
    } catch (error) {
      console.error('Error saving search:', error);
      throw error;
    }
  }

  /**
   * Get saved searches for user
   */
  async getSavedSearches(userId, limit = 20, offset = 0) {
    try {
      const connection = await this.pool.getConnection();

      const [searches] = await connection.query(
        `SELECT * FROM saved_searches
         WHERE user_id = ?
         ORDER BY is_favorite DESC, last_used_at DESC
         LIMIT ? OFFSET ?`,
        [userId, limit, offset]
      );

      connection.release();

      return searches.map(s => ({
        ...s,
        filters: JSON.parse(s.filters || '{}')
      }));
    } catch (error) {
      console.error('Error fetching saved searches:', error);
      throw error;
    }
  }

  /**
   * Get a saved search by ID
   */
  async getSavedSearch(searchId) {
    try {
      const connection = await this.pool.getConnection();

      const [searches] = await connection.query(
        `SELECT * FROM saved_searches WHERE id = ?`,
        [searchId]
      );

      connection.release();

      if (searches.length === 0) {
        return null;
      }

      const search = searches[0];
      return {
        ...search,
        filters: JSON.parse(search.filters || '{}')
      };
    } catch (error) {
      console.error('Error fetching saved search:', error);
      throw error;
    }
  }

  /**
   * Delete a saved search
   */
  async deleteSavedSearch(searchId, userId) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `DELETE FROM saved_searches WHERE id = ? AND user_id = ?`,
        [searchId, userId]
      );

      connection.release();

      return { success: result.affectedRows > 0 };
    } catch (error) {
      console.error('Error deleting saved search:', error);
      throw error;
    }
  }

  /**
   * Toggle favorite status of a saved search
   */
  async toggleFavorite(searchId, userId) {
    try {
      const connection = await this.pool.getConnection();

      const [searches] = await connection.query(
        `SELECT is_favorite FROM saved_searches WHERE id = ? AND user_id = ?`,
        [searchId, userId]
      );

      if (searches.length === 0) {
        throw new Error('Search not found');
      }

      const newFavoriteStatus = !searches[0].is_favorite;

      await connection.query(
        `UPDATE saved_searches SET is_favorite = ? WHERE id = ? AND user_id = ?`,
        [newFavoriteStatus, searchId, userId]
      );

      connection.release();

      return { isFavorite: newFavoriteStatus };
    } catch (error) {
      console.error('Error toggling favorite:', error);
      throw error;
    }
  }

  /**
   * Create a filter preset
   */
  async createFilterPreset(userId, presetName, filters, description = null, isDefault = false) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `INSERT INTO filter_presets (user_id, preset_name, filters, description, is_default)
         VALUES (?, ?, ?, ?, ?)`,
        [userId, presetName, JSON.stringify(filters), description, isDefault]
      );

      connection.release();

      return {
        presetId: result.insertId,
        presetName,
        message: 'Filter preset created'
      };
    } catch (error) {
      console.error('Error creating filter preset:', error);
      throw error;
    }
  }

  /**
   * Get filter presets for user
   */
  async getFilterPresets(userId) {
    try {
      const connection = await this.pool.getConnection();

      const [presets] = await connection.query(
        `SELECT * FROM filter_presets WHERE user_id = ? ORDER BY is_default DESC, created_at DESC`,
        [userId]
      );

      connection.release();

      return presets.map(p => ({
        ...p,
        filters: JSON.parse(p.filters || '{}')
      }));
    } catch (error) {
      console.error('Error fetching filter presets:', error);
      throw error;
    }
  }

  /**
   * Delete a filter preset
   */
  async deleteFilterPreset(presetId, userId) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `DELETE FROM filter_presets WHERE id = ? AND user_id = ?`,
        [presetId, userId]
      );

      connection.release();

      return { success: result.affectedRows > 0 };
    } catch (error) {
      console.error('Error deleting filter preset:', error);
      throw error;
    }
  }

  /**
   * Get faceted search results
   */
  async getFacetedResults(query, filters = {}) {
    try {
      const connection = await this.pool.getConnection();

      // Get facets for brands
      const [brandFacets] = await connection.query(
        `SELECT DISTINCT brand as facet_value, COUNT(*) as count
         FROM cards
         WHERE name LIKE ? OR description LIKE ?
         GROUP BY brand
         ORDER BY count DESC
         LIMIT 10`,
        [`%${query}%`, `%${query}%`]
      );

      // Get facets for years
      const [yearFacets] = await connection.query(
        `SELECT DISTINCT year as facet_value, COUNT(*) as count
         FROM cards
         WHERE name LIKE ? OR description LIKE ?
         GROUP BY year
         ORDER BY year DESC
         LIMIT 10`,
        [`%${query}%`, `%${query}%`]
      );

      // Get facets for conditions
      const [conditionFacets] = await connection.query(
        `SELECT DISTINCT condition as facet_value, COUNT(*) as count
         FROM cards
         WHERE name LIKE ? OR description LIKE ?
         GROUP BY condition
         ORDER BY count DESC`,
        [`%${query}%`, `%${query}%`]
      );

      connection.release();

      return {
        brands: brandFacets,
        years: yearFacets,
        conditions: conditionFacets
      };
    } catch (error) {
      console.error('Error fetching faceted results:', error);
      throw error;
    }
  }

  /**
   * Record search history
   */
  async recordSearchHistory(userId, searchQuery, filters, resultCount) {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `INSERT INTO search_history (user_id, search_query, filters, result_count)
         VALUES (?, ?, ?, ?)`,
        [userId, searchQuery, JSON.stringify(filters), resultCount]
      );

      connection.release();
    } catch (error) {
      console.error('Error recording search history:', error);
      // Don't throw - this is non-critical
    }
  }

  /**
   * Get search analytics
   */
  async getSearchAnalytics(limit = 20) {
    try {
      const connection = await this.pool.getConnection();

      const [analytics] = await connection.query(
        `SELECT * FROM search_analytics ORDER BY total_searches DESC LIMIT ?`,
        [limit]
      );

      connection.release();

      return analytics.map(a => ({
        ...a,
        popular_filters: JSON.parse(a.popular_filters || '{}')
      }));
    } catch (error) {
      console.error('Error fetching search analytics:', error);
      throw error;
    }
  }
}

export default SearchService;
