/**
 * Seller Filter Service
 * Task 1202: Manages verified seller filtering and preferences
 */

import mysql from 'mysql2/promise';

class SellerFilterService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Get seller verification details
   */
  async getSellerVerification(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [sellers] = await connection.query(
        `SELECT * FROM seller_verification WHERE seller_id = ?`,
        [sellerId]
      );

      connection.release();

      return sellers.length > 0 ? sellers[0] : null;
    } catch (error) {
      console.error('Error fetching seller verification:', error);
      throw error;
    }
  }

  /**
   * Get seller badges
   */
  async getSellerBadges(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [badges] = await connection.query(
        `SELECT * FROM seller_badges WHERE seller_id = ? AND is_active = TRUE`,
        [sellerId]
      );

      connection.release();

      return badges;
    } catch (error) {
      console.error('Error fetching seller badges:', error);
      throw error;
    }
  }

  /**
   * Apply seller filters to search results
   */
  async applySellerFilters(userId, filters = {}) {
    try {
      const connection = await this.pool.getConnection();

      // Get user's filter preferences if not provided
      let filterCriteria = filters;
      if (Object.keys(filters).length === 0) {
        const [prefs] = await connection.query(
          `SELECT * FROM seller_filter_preferences WHERE user_id = ?`,
          [userId]
        );

        if (prefs.length > 0) {
          filterCriteria = {
            minVerificationScore: prefs[0].min_verification_score,
            requireVerifiedOnly: prefs[0].require_verified_only,
            minFeedbackPercentage: prefs[0].min_feedback_percentage,
            maxReturnRate: prefs[0].max_return_rate,
            minResponseTimeHours: prefs[0].min_response_time_hours,
            preferredBadges: prefs[0].preferred_badges ? JSON.parse(prefs[0].preferred_badges) : [],
            excludeSellers: prefs[0].exclude_sellers ? JSON.parse(prefs[0].exclude_sellers) : []
          };
        }
      }

      // Build query
      let query = `
        SELECT sv.*, sb.badge_type
        FROM seller_verification sv
        LEFT JOIN seller_badges sb ON sv.seller_id = sb.seller_id AND sb.is_active = TRUE
        WHERE 1=1
      `;
      const params = [];

      if (filterCriteria.requireVerifiedOnly) {
        query += ` AND sv.verification_status = 'verified'`;
      }

      if (filterCriteria.minVerificationScore) {
        query += ` AND sv.verification_score >= ?`;
        params.push(filterCriteria.minVerificationScore);
      }

      if (filterCriteria.minFeedbackPercentage) {
        query += ` AND sv.feedback_percentage >= ?`;
        params.push(filterCriteria.minFeedbackPercentage);
      }

      if (filterCriteria.maxReturnRate) {
        query += ` AND sv.return_rate <= ?`;
        params.push(filterCriteria.maxReturnRate);
      }

      if (filterCriteria.excludeSellers && filterCriteria.excludeSellers.length > 0) {
        query += ` AND sv.seller_id NOT IN (${filterCriteria.excludeSellers.map(() => '?').join(',')})`;
        params.push(...filterCriteria.excludeSellers);
      }

      query += ` ORDER BY sv.verification_score DESC`;

      const [sellers] = await connection.query(query, params);

      // Record filter usage
      await connection.query(
        `INSERT INTO seller_filter_history (user_id, filter_applied, results_count)
         VALUES (?, ?, ?)`,
        [userId, JSON.stringify(filterCriteria), sellers.length]
      );

      connection.release();

      return sellers;
    } catch (error) {
      console.error('Error applying seller filters:', error);
      throw error;
    }
  }

  /**
   * Get user's filter preferences
   */
  async getUserFilterPreferences(userId) {
    try {
      const connection = await this.pool.getConnection();

      const [prefs] = await connection.query(
        `SELECT * FROM seller_filter_preferences WHERE user_id = ?`,
        [userId]
      );

      connection.release();

      if (prefs.length === 0) {
        return null;
      }

      const pref = prefs[0];
      return {
        ...pref,
        preferredBadges: pref.preferred_badges ? JSON.parse(pref.preferred_badges) : [],
        excludeSellers: pref.exclude_sellers ? JSON.parse(pref.exclude_sellers) : []
      };
    } catch (error) {
      console.error('Error fetching filter preferences:', error);
      throw error;
    }
  }

  /**
   * Update user's filter preferences
   */
  async updateFilterPreferences(userId, preferences) {
    try {
      const connection = await this.pool.getConnection();

      const allowedFields = [
        'min_verification_score',
        'require_verified_only',
        'min_feedback_percentage',
        'max_return_rate',
        'min_response_time_hours',
        'preferred_badges',
        'exclude_sellers'
      ];

      const updateFields = [];
      const updateValues = [];

      for (const [key, value] of Object.entries(preferences)) {
        if (allowedFields.includes(key)) {
          updateFields.push(`${key} = ?`);
          if (typeof value === 'object') {
            updateValues.push(JSON.stringify(value));
          } else {
            updateValues.push(value);
          }
        }
      }

      if (updateFields.length === 0) {
        connection.release();
        return { success: false };
      }

      updateValues.push(userId);

      const [result] = await connection.query(
        `UPDATE seller_filter_preferences SET ${updateFields.join(', ')} WHERE user_id = ?`,
        updateValues
      );

      connection.release();

      return { success: result.affectedRows > 0 };
    } catch (error) {
      console.error('Error updating filter preferences:', error);
      throw error;
    }
  }

  /**
   * Create default filter preferences for user
   */
  async createDefaultPreferences(userId) {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `INSERT INTO seller_filter_preferences (user_id, min_verification_score, require_verified_only, min_feedback_percentage)
         VALUES (?, 0, FALSE, 0)
         ON DUPLICATE KEY UPDATE user_id = user_id`,
        [userId]
      );

      connection.release();

      return { success: true };
    } catch (error) {
      console.error('Error creating default preferences:', error);
      throw error;
    }
  }

  /**
   * Get verified sellers only
   */
  async getVerifiedSellers(limit = 50, offset = 0) {
    try {
      const connection = await this.pool.getConnection();

      const [sellers] = await connection.query(
        `SELECT sv.*, COUNT(sb.id) as badge_count
         FROM seller_verification sv
         LEFT JOIN seller_badges sb ON sv.seller_id = sb.seller_id AND sb.is_active = TRUE
         WHERE sv.verification_status = 'verified'
         GROUP BY sv.seller_id
         ORDER BY sv.verification_score DESC
         LIMIT ? OFFSET ?`,
        [limit, offset]
      );

      connection.release();

      return sellers;
    } catch (error) {
      console.error('Error fetching verified sellers:', error);
      throw error;
    }
  }

  /**
   * Get top rated sellers
   */
  async getTopRatedSellers(limit = 20) {
    try {
      const connection = await this.pool.getConnection();

      const [sellers] = await connection.query(
        `SELECT sv.*, COUNT(sb.id) as badge_count
         FROM seller_verification sv
         LEFT JOIN seller_badges sb ON sv.seller_id = sb.seller_id AND sb.is_active = TRUE
         WHERE sv.verification_status = 'verified'
         ORDER BY sv.feedback_percentage DESC, sv.verification_score DESC
         LIMIT ?`,
        [limit]
      );

      connection.release();

      return sellers;
    } catch (error) {
      console.error('Error fetching top rated sellers:', error);
      throw error;
    }
  }

  /**
   * Get filter history for user
   */
  async getFilterHistory(userId, limit = 20) {
    try {
      const connection = await this.pool.getConnection();

      const [history] = await connection.query(
        `SELECT * FROM seller_filter_history
         WHERE user_id = ?
         ORDER BY applied_at DESC
         LIMIT ?`,
        [userId, limit]
      );

      connection.release();

      return history;
    } catch (error) {
      console.error('Error fetching filter history:', error);
      throw error;
    }
  }

  /**
   * Add seller to exclude list
   */
  async addToExcludeList(userId, sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [prefs] = await connection.query(
        `SELECT exclude_sellers FROM seller_filter_preferences WHERE user_id = ?`,
        [userId]
      );

      let excludeList = [];
      if (prefs.length > 0 && prefs[0].exclude_sellers) {
        excludeList = JSON.parse(prefs[0].exclude_sellers);
      }

      if (!excludeList.includes(sellerId)) {
        excludeList.push(sellerId);
      }

      await connection.query(
        `UPDATE seller_filter_preferences SET exclude_sellers = ? WHERE user_id = ?`,
        [JSON.stringify(excludeList), userId]
      );

      connection.release();

      return { success: true };
    } catch (error) {
      console.error('Error adding to exclude list:', error);
      throw error;
    }
  }

  /**
   * Remove seller from exclude list
   */
  async removeFromExcludeList(userId, sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [prefs] = await connection.query(
        `SELECT exclude_sellers FROM seller_filter_preferences WHERE user_id = ?`,
        [userId]
      );

      if (prefs.length === 0) {
        connection.release();
        return { success: false };
      }

      let excludeList = prefs[0].exclude_sellers ? JSON.parse(prefs[0].exclude_sellers) : [];
      excludeList = excludeList.filter(id => id !== sellerId);

      await connection.query(
        `UPDATE seller_filter_preferences SET exclude_sellers = ? WHERE user_id = ?`,
        [JSON.stringify(excludeList), userId]
      );

      connection.release();

      return { success: true };
    } catch (error) {
      console.error('Error removing from exclude list:', error);
      throw error;
    }
  }
}

export default SellerFilterService;
