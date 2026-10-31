/**
 * Condition Service
 * Task 1189: Manages card condition standards and assessments
 */

import mysql from 'mysql2/promise';

class ConditionService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Get all condition levels
   */
  async getAllConditions() {
    try {
      const connection = await this.pool.getConnection();
      const [conditions] = await connection.query(
        `SELECT * FROM card_conditions ORDER BY sort_order ASC`
      );
      connection.release();
      return conditions;
    } catch (error) {
      console.error('Error fetching conditions:', error);
      throw error;
    }
  }

  /**
   * Get condition by ID
   */
  async getConditionById(conditionId) {
    try {
      const connection = await this.pool.getConnection();
      const [conditions] = await connection.query(
        `SELECT * FROM card_conditions WHERE id = ?`,
        [conditionId]
      );
      
      if (conditions.length === 0) {
        connection.release();
        return null;
      }

      const condition = conditions[0];

      // Get criteria for this condition
      const [criteria] = await connection.query(
        `SELECT * FROM condition_criteria WHERE condition_id = ? ORDER BY sort_order ASC`,
        [conditionId]
      );

      condition.criteria = criteria;
      connection.release();
      return condition;
    } catch (error) {
      console.error('Error fetching condition:', error);
      throw error;
    }
  }

  /**
   * Get condition by key
   */
  async getConditionByKey(conditionKey) {
    try {
      const connection = await this.pool.getConnection();
      const [conditions] = await connection.query(
        `SELECT * FROM card_conditions WHERE condition_key = ?`,
        [conditionKey]
      );
      
      if (conditions.length === 0) {
        connection.release();
        return null;
      }

      const condition = conditions[0];

      // Get criteria for this condition
      const [criteria] = await connection.query(
        `SELECT * FROM condition_criteria WHERE condition_id = ? ORDER BY sort_order ASC`,
        [condition.id]
      );

      condition.criteria = criteria;
      connection.release();
      return condition;
    } catch (error) {
      console.error('Error fetching condition by key:', error);
      throw error;
    }
  }

  /**
   * Get all conditions with their criteria
   */
  async getAllConditionsWithCriteria() {
    try {
      const connection = await this.pool.getConnection();
      const [conditions] = await connection.query(
        `SELECT * FROM card_conditions ORDER BY sort_order ASC`
      );

      for (let condition of conditions) {
        const [criteria] = await connection.query(
          `SELECT * FROM condition_criteria WHERE condition_id = ? ORDER BY sort_order ASC`,
          [condition.id]
        );
        condition.criteria = criteria;
      }

      connection.release();
      return conditions;
    } catch (error) {
      console.error('Error fetching conditions with criteria:', error);
      throw error;
    }
  }

  /**
   * Assess a card's condition
   */
  async assessCardCondition(cardId, conditionId, assessedBy, notes = null, confidenceLevel = 'medium') {
    try {
      const connection = await this.pool.getConnection();
      
      const [result] = await connection.query(
        `INSERT INTO card_condition_assessments 
         (card_id, condition_id, assessed_by, notes, confidence_level) 
         VALUES (?, ?, ?, ?, ?)`,
        [cardId, conditionId, assessedBy, notes, confidenceLevel]
      );

      connection.release();
      return result;
    } catch (error) {
      console.error('Error assessing card condition:', error);
      throw error;
    }
  }

  /**
   * Get card condition assessment
   */
  async getCardConditionAssessment(cardId) {
    try {
      const connection = await this.pool.getConnection();
      const [assessments] = await connection.query(
        `SELECT a.*, c.condition_name, c.grade_range, c.icon
         FROM card_condition_assessments a
         LEFT JOIN card_conditions c ON a.condition_id = c.id
         WHERE a.card_id = ?
         ORDER BY a.assessment_date DESC
         LIMIT 1`,
        [cardId]
      );

      connection.release();
      return assessments.length > 0 ? assessments[0] : null;
    } catch (error) {
      console.error('Error fetching card condition assessment:', error);
      throw error;
    }
  }

  /**
   * Get card condition history
   */
  async getCardConditionHistory(cardId) {
    try {
      const connection = await this.pool.getConnection();
      const [assessments] = await connection.query(
        `SELECT a.*, c.condition_name, c.grade_range, c.icon
         FROM card_condition_assessments a
         LEFT JOIN card_conditions c ON a.condition_id = c.id
         WHERE a.card_id = ?
         ORDER BY a.assessment_date DESC`,
        [cardId]
      );

      connection.release();
      return assessments;
    } catch (error) {
      console.error('Error fetching card condition history:', error);
      throw error;
    }
  }

  /**
   * Update card condition assessment
   */
  async updateCardConditionAssessment(assessmentId, conditionId, notes = null, confidenceLevel = 'medium') {
    try {
      const connection = await this.pool.getConnection();
      
      const [result] = await connection.query(
        `UPDATE card_condition_assessments 
         SET condition_id = ?, notes = ?, confidence_level = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [conditionId, notes, confidenceLevel, assessmentId]
      );

      connection.release();
      return result;
    } catch (error) {
      console.error('Error updating card condition assessment:', error);
      throw error;
    }
  }

  /**
   * Get condition statistics
   */
  async getConditionStatistics() {
    try {
      const connection = await this.pool.getConnection();
      
      const [stats] = await connection.query(
        `SELECT 
           c.condition_name,
           c.condition_key,
           COUNT(a.id) as assessment_count,
           AVG(CASE WHEN a.confidence_level = 'high' THEN 1 ELSE 0 END) as high_confidence_ratio
         FROM card_conditions c
         LEFT JOIN card_condition_assessments a ON c.id = a.condition_id
         GROUP BY c.id, c.condition_name, c.condition_key
         ORDER BY c.sort_order ASC`
      );

      connection.release();
      return stats;
    } catch (error) {
      console.error('Error fetching condition statistics:', error);
      throw error;
    }
  }

  /**
   * Get conditions by category
   */
  async getConditionsByCategory(category) {
    try {
      const connection = await this.pool.getConnection();
      
      const [criteria] = await connection.query(
        `SELECT DISTINCT c.*, cc.category
         FROM card_conditions c
         JOIN condition_criteria cc ON c.id = cc.condition_id
         WHERE cc.category = ?
         ORDER BY c.sort_order ASC`,
        [category]
      );

      connection.release();
      return criteria;
    } catch (error) {
      console.error('Error fetching conditions by category:', error);
      throw error;
    }
  }
}

export default ConditionService;
