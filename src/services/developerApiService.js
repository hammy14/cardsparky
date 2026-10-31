/**
 * Developer API Service
 * Tasks 1300-1305: API endpoints and developer tools
 */

import mysql from 'mysql2/promise';

class DeveloperAPIService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Get pricing data for a card
   */
  async getPricingData(cardId) {
    try {
      const connection = await this.pool.getConnection();
      const [pricing] = await connection.query(
        `SELECT id, card_id, current_price, market_value, price_history, trend, last_updated 
         FROM card_pricing 
         WHERE card_id = ?`,
        [cardId]
      );
      connection.release();
      return pricing[0] || null;
    } catch (error) {
      console.error('Error fetching pricing data:', error);
      throw error;
    }
  }

  /**
   * Get pricing data for multiple cards
   */
  async getPricingDataBatch(cardIds) {
    try {
      const connection = await this.pool.getConnection();
      const placeholders = cardIds.map(() => '?').join(',');
      const [pricing] = await connection.query(
        `SELECT id, card_id, current_price, market_value, price_history, trend, last_updated 
         FROM card_pricing 
         WHERE card_id IN (${placeholders})`,
        cardIds
      );
      connection.release();
      return pricing;
    } catch (error) {
      console.error('Error fetching batch pricing data:', error);
      throw error;
    }
  }

  /**
   * Get price history for a card
   */
  async getPriceHistory(cardId, days = 30) {
    try {
      const connection = await this.pool.getConnection();
      const [history] = await connection.query(
        `SELECT date, price FROM price_history 
         WHERE card_id = ? AND date >= DATE_SUB(NOW(), INTERVAL ? DAY)
         ORDER BY date ASC`,
        [cardId, days]
      );
      connection.release();
      return history;
    } catch (error) {
      console.error('Error fetching price history:', error);
      throw error;
    }
  }

  /**
   * Search catalog
   */
  async searchCatalog(query, filters = {}, limit = 20, offset = 0) {
    try {
      const connection = await this.pool.getConnection();
      
      let sql = `SELECT id, card_name, player_name, year, set_name, grade, current_price 
                 FROM cards 
                 WHERE (card_name LIKE ? OR player_name LIKE ?)`;
      const params = [`%${query}%`, `%${query}%`];

      if (filters.year) {
        sql += ` AND year = ?`;
        params.push(filters.year);
      }

      if (filters.setName) {
        sql += ` AND set_name = ?`;
        params.push(filters.setName);
      }

      if (filters.gradeMin) {
        sql += ` AND grade >= ?`;
        params.push(filters.gradeMin);
      }

      if (filters.gradeMax) {
        sql += ` AND grade <= ?`;
        params.push(filters.gradeMax);
      }

      if (filters.priceMin) {
        sql += ` AND current_price >= ?`;
        params.push(filters.priceMin);
      }

      if (filters.priceMax) {
        sql += ` AND current_price <= ?`;
        params.push(filters.priceMax);
      }

      sql += ` LIMIT ? OFFSET ?`;
      params.push(limit, offset);

      const [results] = await connection.query(sql, params);
      connection.release();
      return results;
    } catch (error) {
      console.error('Error searching catalog:', error);
      throw error;
    }
  }

  /**
   * Get card details
   */
  async getCardDetails(cardId) {
    try {
      const connection = await this.pool.getConnection();
      const [card] = await connection.query(
        `SELECT * FROM cards WHERE id = ?`,
        [cardId]
      );
      connection.release();
      return card[0] || null;
    } catch (error) {
      console.error('Error fetching card details:', error);
      throw error;
    }
  }

  /**
   * Get user's collection
   */
  async getUserCollection(userId, limit = 20, offset = 0) {
    try {
      const connection = await this.pool.getConnection();
      const [collection] = await connection.query(
        `SELECT id, card_id, quantity, purchase_price, current_value, notes 
         FROM user_collection 
         WHERE user_id = ? 
         LIMIT ? OFFSET ?`,
        [userId, limit, offset]
      );
      connection.release();
      return collection;
    } catch (error) {
      console.error('Error fetching user collection:', error);
      throw error;
    }
  }

  /**
   * Add card to collection
   */
  async addToCollection(userId, cardId, quantity, purchasePrice) {
    try {
      const connection = await this.pool.getConnection();
      const [result] = await connection.query(
        `INSERT INTO user_collection (user_id, card_id, quantity, purchase_price, created_at)
         VALUES (?, ?, ?, ?, NOW())`,
        [userId, cardId, quantity, purchasePrice]
      );
      connection.release();
      return { id: result.insertId };
    } catch (error) {
      console.error('Error adding to collection:', error);
      throw error;
    }
  }

  /**
   * Update collection item
   */
  async updateCollectionItem(itemId, quantity, purchasePrice) {
    try {
      const connection = await this.pool.getConnection();
      await connection.query(
        `UPDATE user_collection SET quantity = ?, purchase_price = ?, updated_at = NOW() WHERE id = ?`,
        [quantity, purchasePrice, itemId]
      );
      connection.release();
      return { success: true };
    } catch (error) {
      console.error('Error updating collection item:', error);
      throw error;
    }
  }

  /**
   * Remove from collection
   */
  async removeFromCollection(itemId) {
    try {
      const connection = await this.pool.getConnection();
      await connection.query(
        `DELETE FROM user_collection WHERE id = ?`,
        [itemId]
      );
      connection.release();
      return { success: true };
    } catch (error) {
      console.error('Error removing from collection:', error);
      throw error;
    }
  }

  /**
   * Get collection statistics
   */
  async getCollectionStats(userId) {
    try {
      const connection = await this.pool.getConnection();
      const [stats] = await connection.query(
        `SELECT 
          COUNT(*) as total_cards,
          SUM(quantity) as total_quantity,
          SUM(purchase_price * quantity) as total_invested,
          SUM(current_value) as current_value
         FROM user_collection 
         WHERE user_id = ?`,
        [userId]
      );
      connection.release();
      return stats[0] || {};
    } catch (error) {
      console.error('Error fetching collection stats:', error);
      throw error;
    }
  }

  /**
   * Get affiliate program info
   */
  async getAffiliateProgram() {
    try {
      const connection = await this.pool.getConnection();
      const [program] = await connection.query(
        `SELECT * FROM affiliate_programs WHERE is_active = true LIMIT 1`
      );
      connection.release();
      return program[0] || null;
    } catch (error) {
      console.error('Error fetching affiliate program:', error);
      throw error;
    }
  }

  /**
   * Get affiliate stats for user
   */
  async getAffiliateStats(userId) {
    try {
      const connection = await this.pool.getConnection();
      const [stats] = await connection.query(
        `SELECT * FROM affiliate_stats WHERE user_id = ?`,
        [userId]
      );
      connection.release();
      return stats[0] || null;
    } catch (error) {
      console.error('Error fetching affiliate stats:', error);
      throw error;
    }
  }

  /**
   * Track affiliate referral
   */
  async trackAffiliateReferral(affiliateId, referredUserId, commission) {
    try {
      const connection = await this.pool.getConnection();
      const [result] = await connection.query(
        `INSERT INTO affiliate_referrals (affiliate_id, referred_user_id, commission, status, created_at)
         VALUES (?, ?, ?, 'pending', NOW())`,
        [affiliateId, referredUserId, commission]
      );
      connection.release();
      return { id: result.insertId };
    } catch (error) {
      console.error('Error tracking affiliate referral:', error);
      throw error;
    }
  }

  /**
   * Get API documentation
   */
  async getAPIDocumentation() {
    try {
      const connection = await this.pool.getConnection();
      const [docs] = await connection.query(
        `SELECT * FROM api_documentation ORDER BY section, endpoint`
      );
      connection.release();
      return docs;
    } catch (error) {
      console.error('Error fetching API documentation:', error);
      throw error;
    }
  }

  /**
   * Get API endpoint documentation
   */
  async getEndpointDocumentation(endpoint) {
    try {
      const connection = await this.pool.getConnection();
      const [doc] = await connection.query(
        `SELECT * FROM api_documentation WHERE endpoint = ?`,
        [endpoint]
      );
      connection.release();
      return doc[0] || null;
    } catch (error) {
      console.error('Error fetching endpoint documentation:', error);
      throw error;
    }
  }

  /**
   * Create API sandbox session
   */
  async createSandboxSession(userId) {
    try {
      const connection = await this.pool.getConnection();
      const sandboxKey = `sandbox_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const [result] = await connection.query(
        `INSERT INTO api_sandbox_sessions (user_id, sandbox_key, status, created_at)
         VALUES (?, ?, 'active', NOW())`,
        [userId, sandboxKey]
      );
      
      connection.release();
      return { id: result.insertId, sandboxKey };
    } catch (error) {
      console.error('Error creating sandbox session:', error);
      throw error;
    }
  }

  /**
   * Get sandbox session
   */
  async getSandboxSession(sandboxKey) {
    try {
      const connection = await this.pool.getConnection();
      const [session] = await connection.query(
        `SELECT * FROM api_sandbox_sessions WHERE sandbox_key = ?`,
        [sandboxKey]
      );
      connection.release();
      return session[0] || null;
    } catch (error) {
      console.error('Error fetching sandbox session:', error);
      throw error;
    }
  }

  /**
   * Test API endpoint in sandbox
   */
  async testSandboxEndpoint(sandboxKey, endpoint, method, params) {
    try {
      const connection = await this.pool.getConnection();
      
      const [result] = await connection.query(
        `INSERT INTO sandbox_test_logs (sandbox_key, endpoint, method, params, status, created_at)
         VALUES (?, ?, ?, ?, 'executed', NOW())`,
        [sandboxKey, endpoint, method, JSON.stringify(params)]
      );
      
      connection.release();
      return { id: result.insertId, status: 'executed' };
    } catch (error) {
      console.error('Error testing sandbox endpoint:', error);
      throw error;
    }
  }

  /**
   * Get sandbox test logs
   */
  async getSandboxTestLogs(sandboxKey, limit = 20) {
    try {
      const connection = await this.pool.getConnection();
      const [logs] = await connection.query(
        `SELECT * FROM sandbox_test_logs 
         WHERE sandbox_key = ? 
         ORDER BY created_at DESC 
         LIMIT ?`,
        [sandboxKey, limit]
      );
      connection.release();
      return logs;
    } catch (error) {
      console.error('Error fetching sandbox test logs:', error);
      throw error;
    }
  }

  /**
   * Get API usage statistics
   */
  async getAPIUsageStats(userId) {
    try {
      const connection = await this.pool.getConnection();
      const [stats] = await connection.query(
        `SELECT 
          COUNT(*) as total_requests,
          SUM(CASE WHEN status = 200 THEN 1 ELSE 0 END) as successful_requests,
          SUM(CASE WHEN status != 200 THEN 1 ELSE 0 END) as failed_requests,
          AVG(response_time) as avg_response_time
         FROM api_usage_logs 
         WHERE user_id = ? AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)`,
        [userId]
      );
      connection.release();
      return stats[0] || {};
    } catch (error) {
      console.error('Error fetching API usage stats:', error);
      throw error;
    }
  }
}

export default DeveloperAPIService;
