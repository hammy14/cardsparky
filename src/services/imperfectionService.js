/**
 * Imperfection Service
 * Task 1190: Manages card imperfection types and assessments
 */

import mysql from 'mysql2/promise';

class ImperfectionService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Get all imperfection types
   */
  async getAllImperfectionTypes() {
    try {
      const connection = await this.pool.getConnection();
      const [types] = await connection.query(
        `SELECT * FROM imperfection_types ORDER BY sort_order ASC`
      );
      connection.release();
      return types;
    } catch (error) {
      console.error('Error fetching imperfection types:', error);
      throw error;
    }
  }

  /**
   * Get imperfection type by ID with all details
   */
  async getImperfectionTypeById(typeId) {
    try {
      const connection = await this.pool.getConnection();
      const [types] = await connection.query(
        `SELECT * FROM imperfection_types WHERE id = ?`,
        [typeId]
      );

      if (types.length === 0) {
        connection.release();
        return null;
      }

      const type = types[0];

      // Get severity levels
      const [severities] = await connection.query(
        `SELECT * FROM imperfection_severity_levels WHERE imperfection_id = ? ORDER BY severity_order ASC`,
        [typeId]
      );

      // Get causes
      const [causes] = await connection.query(
        `SELECT * FROM imperfection_causes WHERE imperfection_id = ? ORDER BY sort_order ASC`,
        [typeId]
      );

      // Get prevention tips
      const [prevention] = await connection.query(
        `SELECT * FROM imperfection_prevention WHERE imperfection_id = ? ORDER BY sort_order ASC`,
        [typeId]
      );

      type.severities = severities;
      type.causes = causes;
      type.prevention = prevention;

      connection.release();
      return type;
    } catch (error) {
      console.error('Error fetching imperfection type:', error);
      throw error;
    }
  }

  /**
   * Get imperfection type by key
   */
  async getImperfectionTypeByKey(typeKey) {
    try {
      const connection = await this.pool.getConnection();
      const [types] = await connection.query(
        `SELECT * FROM imperfection_types WHERE imperfection_key = ?`,
        [typeKey]
      );

      if (types.length === 0) {
        connection.release();
        return null;
      }

      const type = types[0];

      // Get severity levels
      const [severities] = await connection.query(
        `SELECT * FROM imperfection_severity_levels WHERE imperfection_id = ? ORDER BY severity_order ASC`,
        [type.id]
      );

      // Get causes
      const [causes] = await connection.query(
        `SELECT * FROM imperfection_causes WHERE imperfection_id = ? ORDER BY sort_order ASC`,
        [type.id]
      );

      // Get prevention tips
      const [prevention] = await connection.query(
        `SELECT * FROM imperfection_prevention WHERE imperfection_id = ? ORDER BY sort_order ASC`,
        [type.id]
      );

      type.severities = severities;
      type.causes = causes;
      type.prevention = prevention;

      connection.release();
      return type;
    } catch (error) {
      console.error('Error fetching imperfection type by key:', error);
      throw error;
    }
  }

  /**
   * Get all imperfection types with details
   */
  async getAllImperfectionTypesWithDetails() {
    try {
      const connection = await this.pool.getConnection();
      const [types] = await connection.query(
        `SELECT * FROM imperfection_types ORDER BY sort_order ASC`
      );

      for (let type of types) {
        const [severities] = await connection.query(
          `SELECT * FROM imperfection_severity_levels WHERE imperfection_id = ? ORDER BY severity_order ASC`,
          [type.id]
        );

        const [causes] = await connection.query(
          `SELECT * FROM imperfection_causes WHERE imperfection_id = ? ORDER BY sort_order ASC`,
          [type.id]
        );

        const [prevention] = await connection.query(
          `SELECT * FROM imperfection_prevention WHERE imperfection_id = ? ORDER BY sort_order ASC`,
          [type.id]
        );

        type.severities = severities;
        type.causes = causes;
        type.prevention = prevention;
      }

      connection.release();
      return types;
    } catch (error) {
      console.error('Error fetching imperfection types with details:', error);
      throw error;
    }
  }

  /**
   * Record an imperfection on a card
   */
  async recordCardImperfection(cardId, imperfectionId, severityLevel, detectedBy, notes = null) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `INSERT INTO card_imperfections 
         (card_id, imperfection_id, severity_level, detected_by, notes) 
         VALUES (?, ?, ?, ?, ?)`,
        [cardId, imperfectionId, severityLevel, detectedBy, notes]
      );

      connection.release();
      return result;
    } catch (error) {
      console.error('Error recording card imperfection:', error);
      throw error;
    }
  }

  /**
   * Get imperfections for a card
   */
  async getCardImperfections(cardId) {
    try {
      const connection = await this.pool.getConnection();
      const [imperfections] = await connection.query(
        `SELECT ci.*, it.imperfection_name, it.icon, it.value_impact
         FROM card_imperfections ci
         LEFT JOIN imperfection_types it ON ci.imperfection_id = it.id
         WHERE ci.card_id = ?
         ORDER BY ci.detection_date DESC`,
        [cardId]
      );

      connection.release();
      return imperfections;
    } catch (error) {
      console.error('Error fetching card imperfections:', error);
      throw error;
    }
  }

  /**
   * Get imperfection statistics
   */
  async getImperfectionStatistics() {
    try {
      const connection = await this.pool.getConnection();

      const [stats] = await connection.query(
        `SELECT 
           it.imperfection_name,
           it.imperfection_key,
           COUNT(ci.id) as detection_count,
           COUNT(DISTINCT ci.card_id) as affected_cards,
           GROUP_CONCAT(DISTINCT ci.severity_level) as severity_levels
         FROM imperfection_types it
         LEFT JOIN card_imperfections ci ON it.id = ci.imperfection_id
         GROUP BY it.id, it.imperfection_name, it.imperfection_key
         ORDER BY it.sort_order ASC`
      );

      connection.release();
      return stats;
    } catch (error) {
      console.error('Error fetching imperfection statistics:', error);
      throw error;
    }
  }

  /**
   * Get most common imperfections
   */
  async getMostCommonImperfections(limit = 10) {
    try {
      const connection = await this.pool.getConnection();

      const [imperfections] = await connection.query(
        `SELECT 
           it.imperfection_name,
           it.icon,
           COUNT(ci.id) as count,
           COUNT(DISTINCT ci.card_id) as affected_cards
         FROM imperfection_types it
         LEFT JOIN card_imperfections ci ON it.id = ci.imperfection_id
         GROUP BY it.id, it.imperfection_name, it.icon
         ORDER BY count DESC
         LIMIT ?`,
        [limit]
      );

      connection.release();
      return imperfections;
    } catch (error) {
      console.error('Error fetching most common imperfections:', error);
      throw error;
    }
  }

  /**
   * Update card imperfection
   */
  async updateCardImperfection(imperfectionId, severityLevel, notes = null) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `UPDATE card_imperfections 
         SET severity_level = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [severityLevel, notes, imperfectionId]
      );

      connection.release();
      return result;
    } catch (error) {
      console.error('Error updating card imperfection:', error);
      throw error;
    }
  }

  /**
   * Delete card imperfection
   */
  async deleteCardImperfection(imperfectionId) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `DELETE FROM card_imperfections WHERE id = ?`,
        [imperfectionId]
      );

      connection.release();
      return result;
    } catch (error) {
      console.error('Error deleting card imperfection:', error);
      throw error;
    }
  }
}

export default ImperfectionService;
