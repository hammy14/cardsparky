/**
 * API Key Service
 * Task 1216: API access management
 */

import mysql from 'mysql2/promise';
import crypto from 'crypto';

class ApiKeyService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Generate API key
   */
  generateKey() {
    return crypto.randomBytes(32).toString('hex');
  }

  /**
   * Create API key
   */
  async createApiKey(sellerId, keyName, permissions = []) {
    try {
      const connection = await this.pool.getConnection();

      const apiKey = this.generateKey();
      const hashedKey = crypto.createHash('sha256').update(apiKey).digest('hex');

      const [result] = await connection.query(
        `INSERT INTO api_keys (seller_id, key_name, api_key_hash, permissions, is_active)
         VALUES (?, ?, ?, ?, 1)`,
        [sellerId, keyName, hashedKey, JSON.stringify(permissions)]
      );

      connection.release();

      return {
        keyId: result.insertId,
        keyName,
        apiKey, // Only shown once
        permissions
      };
    } catch (error) {
      console.error('Error creating API key:', error);
      throw error;
    }
  }

  /**
   * Get API keys
   */
  async getApiKeys(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [keys] = await connection.query(
        `SELECT id, key_name, permissions, is_active, created_at, last_used FROM api_keys 
         WHERE seller_id = ? 
         ORDER BY created_at DESC`,
        [sellerId]
      );

      connection.release();

      return keys.map(k => ({
        ...k,
        permissions: JSON.parse(k.permissions)
      }));
    } catch (error) {
      console.error('Error fetching API keys:', error);
      throw error;
    }
  }

  /**
   * Revoke API key
   */
  async revokeApiKey(keyId) {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `UPDATE api_keys SET is_active = 0 WHERE id = ?`,
        [keyId]
      );

      connection.release();

      return { success: true };
    } catch (error) {
      console.error('Error revoking API key:', error);
      throw error;
    }
  }

  /**
   * Validate API key
   */
  async validateApiKey(apiKey) {
    try {
      const connection = await this.pool.getConnection();

      const hashedKey = crypto.createHash('sha256').update(apiKey).digest('hex');

      const [keys] = await connection.query(
        `SELECT * FROM api_keys WHERE api_key_hash = ? AND is_active = 1`,
        [hashedKey]
      );

      if (keys.length === 0) {
        connection.release();
        return null;
      }

      const key = keys[0];

      // Update last used
      await connection.query(
        `UPDATE api_keys SET last_used = NOW() WHERE id = ?`,
        [key.id]
      );

      connection.release();

      return {
        keyId: key.id,
        sellerId: key.seller_id,
        permissions: JSON.parse(key.permissions)
      };
    } catch (error) {
      console.error('Error validating API key:', error);
      throw error;
    }
  }

  /**
   * Get API usage
   */
  async getApiUsage(sellerId, days = 30) {
    try {
      const connection = await this.pool.getConnection();

      const [usage] = await connection.query(
        `SELECT 
          DATE(request_date) as date,
          COUNT(*) as request_count,
          SUM(response_time_ms) as total_response_time
         FROM api_requests 
         WHERE seller_id = ? AND request_date >= DATE_SUB(NOW(), INTERVAL ? DAY)
         GROUP BY DATE(request_date)
         ORDER BY date DESC`,
        [sellerId, days]
      );

      connection.release();

      return usage;
    } catch (error) {
      console.error('Error fetching API usage:', error);
      throw error;
    }
  }
}

export default ApiKeyService;
