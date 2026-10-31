/**
 * API Rate Limiting Service
 * Handles API rate limiting, monitoring, and quota management
 * Task: 1267
 */

const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class ApiRateLimitService {
  /**
   * Create API key
   */
  static async createApiKey(userId, keyData) {
    const keyId = uuidv4();
    const apiKey = this.generateApiKey();
    const createdAt = new Date();

    const query = `
      INSERT INTO api_keys (
        id, user_id, name, api_key, rate_limit, requests_per_minute,
        is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      keyId,
      userId,
      keyData.name,
      apiKey,
      keyData.rateLimit || 1000,
      keyData.requestsPerMinute || 60,
      true,
      createdAt,
      createdAt
    ];

    try {
      await db.query(query, values);
      return { id: keyId, userId, name: keyData.name, apiKey, rateLimit: keyData.rateLimit || 1000 };
    } catch (error) {
      throw new Error(`Failed to create API key: ${error.message}`);
    }
  }

  /**
   * Generate API key
   */
  static generateApiKey() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let key = 'sk_';
    for (let i = 0; i < 32; i++) {
      key += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return key;
  }

  /**
   * Get API key
   */
  static async getApiKey(apiKey) {
    const query = `SELECT * FROM api_keys WHERE api_key = ? AND is_active = true`;

    try {
      const [rows] = await db.query(query, [apiKey]);
      return rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to fetch API key: ${error.message}`);
    }
  }

  /**
   * Get user API keys
   */
  static async getUserApiKeys(userId) {
    const query = `
      SELECT id, name, api_key, rate_limit, requests_per_minute, is_active, created_at, updated_at
      FROM api_keys 
      WHERE user_id = ?
      ORDER BY created_at DESC
    `;

    try {
      const [rows] = await db.query(query, [userId]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch user API keys: ${error.message}`);
    }
  }

  /**
   * Check rate limit
   */
  static async checkRateLimit(apiKey) {
    const key = await this.getApiKey(apiKey);
    if (!key) {
      throw new Error('Invalid API key');
    }

    // Get request count in last minute
    const query = `
      SELECT COUNT(*) as count FROM api_requests 
      WHERE api_key_id = ? AND created_at >= DATE_SUB(NOW(), INTERVAL 1 MINUTE)
    `;

    try {
      const [rows] = await db.query(query, [key.id]);
      const requestCount = rows[0].count;

      if (requestCount >= key.requests_per_minute) {
        return { allowed: false, remaining: 0, resetTime: 60 };
      }

      return {
        allowed: true,
        remaining: key.requests_per_minute - requestCount - 1,
        resetTime: 60
      };
    } catch (error) {
      throw new Error(`Failed to check rate limit: ${error.message}`);
    }
  }

  /**
   * Log API request
   */
  static async logRequest(apiKey, endpoint, method, statusCode, responseTime) {
    const requestId = uuidv4();
    const key = await this.getApiKey(apiKey);
    if (!key) {
      throw new Error('Invalid API key');
    }

    const query = `
      INSERT INTO api_requests (
        id, api_key_id, endpoint, method, status_code, response_time_ms, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [requestId, key.id, endpoint, method, statusCode, responseTime, new Date()];

    try {
      await db.query(query, values);
      return { id: requestId };
    } catch (error) {
      throw new Error(`Failed to log request: ${error.message}`);
    }
  }

  /**
   * Get API usage
   */
  static async getApiUsage(apiKeyId, days = 30) {
    const query = `
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as request_count,
        AVG(response_time_ms) as avg_response_time,
        MAX(response_time_ms) as max_response_time,
        SUM(CASE WHEN status_code >= 400 THEN 1 ELSE 0 END) as error_count
      FROM api_requests
      WHERE api_key_id = ? AND created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `;

    try {
      const [rows] = await db.query(query, [apiKeyId, days]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch API usage: ${error.message}`);
    }
  }

  /**
   * Get API statistics
   */
  static async getApiStats(apiKeyId) {
    const query = `
      SELECT 
        COUNT(*) as total_requests,
        AVG(response_time_ms) as avg_response_time,
        MAX(response_time_ms) as max_response_time,
        MIN(response_time_ms) as min_response_time,
        SUM(CASE WHEN status_code >= 400 THEN 1 ELSE 0 END) as error_count,
        SUM(CASE WHEN status_code = 200 THEN 1 ELSE 0 END) as success_count,
        COUNT(DISTINCT DATE(created_at)) as days_active
      FROM api_requests
      WHERE api_key_id = ?
    `;

    try {
      const [rows] = await db.query(query, [apiKeyId]);
      return rows[0];
    } catch (error) {
      throw new Error(`Failed to fetch API stats: ${error.message}`);
    }
  }

  /**
   * Get endpoint statistics
   */
  static async getEndpointStats(apiKeyId) {
    const query = `
      SELECT 
        endpoint,
        method,
        COUNT(*) as request_count,
        AVG(response_time_ms) as avg_response_time,
        SUM(CASE WHEN status_code >= 400 THEN 1 ELSE 0 END) as error_count
      FROM api_requests
      WHERE api_key_id = ?
      GROUP BY endpoint, method
      ORDER BY request_count DESC
    `;

    try {
      const [rows] = await db.query(query, [apiKeyId]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch endpoint stats: ${error.message}`);
    }
  }

  /**
   * Update rate limit
   */
  static async updateRateLimit(apiKeyId, newLimit) {
    const query = `
      UPDATE api_keys 
      SET rate_limit = ?, updated_at = ?
      WHERE id = ?
    `;

    try {
      await db.query(query, [newLimit, new Date(), apiKeyId]);
      return true;
    } catch (error) {
      throw new Error(`Failed to update rate limit: ${error.message}`);
    }
  }

  /**
   * Disable API key
   */
  static async disableApiKey(apiKeyId) {
    const query = `
      UPDATE api_keys 
      SET is_active = false, updated_at = ?
      WHERE id = ?
    `;

    try {
      await db.query(query, [new Date(), apiKeyId]);
      return true;
    } catch (error) {
      throw new Error(`Failed to disable API key: ${error.message}`);
    }
  }

  /**
   * Enable API key
   */
  static async enableApiKey(apiKeyId) {
    const query = `
      UPDATE api_keys 
      SET is_active = true, updated_at = ?
      WHERE id = ?
    `;

    try {
      await db.query(query, [new Date(), apiKeyId]);
      return true;
    } catch (error) {
      throw new Error(`Failed to enable API key: ${error.message}`);
    }
  }

  /**
   * Delete API key
   */
  static async deleteApiKey(apiKeyId) {
    const query = `DELETE FROM api_keys WHERE id = ?`;

    try {
      await db.query(query, [apiKeyId]);
      return true;
    } catch (error) {
      throw new Error(`Failed to delete API key: ${error.message}`);
    }
  }

  /**
   * Get rate limit alerts
   */
  static async getRateLimitAlerts() {
    const query = `
      SELECT ak.id, ak.user_id, ak.name, ak.rate_limit,
        COUNT(ar.id) as request_count_last_hour,
        (ak.rate_limit * 0.8) as alert_threshold
      FROM api_keys ak
      LEFT JOIN api_requests ar ON ak.id = ar.api_key_id 
        AND ar.created_at >= DATE_SUB(NOW(), INTERVAL 1 HOUR)
      WHERE ak.is_active = true
      GROUP BY ak.id
      HAVING request_count_last_hour >= alert_threshold
      ORDER BY request_count_last_hour DESC
    `;

    try {
      const [rows] = await db.query(query);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch rate limit alerts: ${error.message}`);
    }
  }

  /**
   * Get API health
   */
  static async getApiHealth() {
    const query = `
      SELECT 
        COUNT(*) as total_requests_today,
        AVG(response_time_ms) as avg_response_time,
        SUM(CASE WHEN status_code >= 500 THEN 1 ELSE 0 END) as server_errors,
        SUM(CASE WHEN status_code >= 400 AND status_code < 500 THEN 1 ELSE 0 END) as client_errors,
        SUM(CASE WHEN status_code = 200 THEN 1 ELSE 0 END) as success_count,
        ROUND(SUM(CASE WHEN status_code = 200 THEN 1 ELSE 0 END) / COUNT(*) * 100, 2) as success_rate
      FROM api_requests
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 1 DAY)
    `;

    try {
      const [rows] = await db.query(query);
      return rows[0];
    } catch (error) {
      throw new Error(`Failed to fetch API health: ${error.message}`);
    }
  }

  /**
   * Get top endpoints
   */
  static async getTopEndpoints(limit = 10) {
    const query = `
      SELECT 
        endpoint,
        method,
        COUNT(*) as request_count,
        AVG(response_time_ms) as avg_response_time
      FROM api_requests
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 1 DAY)
      GROUP BY endpoint, method
      ORDER BY request_count DESC
      LIMIT ?
    `;

    try {
      const [rows] = await db.query(query, [limit]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch top endpoints: ${error.message}`);
    }
  }

  /**
   * Get slowest endpoints
   */
  static async getSlowestEndpoints(limit = 10) {
    const query = `
      SELECT 
        endpoint,
        method,
        COUNT(*) as request_count,
        AVG(response_time_ms) as avg_response_time,
        MAX(response_time_ms) as max_response_time
      FROM api_requests
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 1 DAY)
      GROUP BY endpoint, method
      ORDER BY avg_response_time DESC
      LIMIT ?
    `;

    try {
      const [rows] = await db.query(query, [limit]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch slowest endpoints: ${error.message}`);
    }
  }
}

module.exports = ApiRateLimitService;
