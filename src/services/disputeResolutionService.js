/**
 * Dispute Resolution Service
 * Task 1236: Dispute resolution workflow
 */

import mysql from 'mysql2/promise';

class DisputeResolutionService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Create dispute
   */
  async createDispute(orderId, initiatorId, initiatorType, reason, description, evidence = []) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `INSERT INTO disputes (order_id, initiator_id, initiator_type, reason, description, evidence, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'open', NOW())`,
        [orderId, initiatorId, initiatorType, reason, description, JSON.stringify(evidence)]
      );

      connection.release();

      return {
        disputeId: result.insertId,
        orderId,
        status: 'open',
        createdAt: new Date()
      };
    } catch (error) {
      console.error('Error creating dispute:', error);
      throw error;
    }
  }

  /**
   * Get dispute details
   */
  async getDisputeDetails(disputeId) {
    try {
      const connection = await this.pool.getConnection();

      const [disputes] = await connection.query(
        `SELECT * FROM disputes WHERE id = ?`,
        [disputeId]
      );

      connection.release();

      if (disputes.length === 0) {
        return null;
      }

      const dispute = disputes[0];
      return {
        ...dispute,
        evidence: JSON.parse(dispute.evidence)
      };
    } catch (error) {
      console.error('Error fetching dispute details:', error);
      throw error;
    }
  }

  /**
   * Add dispute message
   */
  async addDisputeMessage(disputeId, senderId, senderType, message) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `INSERT INTO dispute_messages (dispute_id, sender_id, sender_type, message, created_at)
         VALUES (?, ?, ?, ?, NOW())`,
        [disputeId, senderId, senderType, message]
      );

      connection.release();

      return {
        messageId: result.insertId,
        disputeId,
        senderId,
        message,
        timestamp: new Date()
      };
    } catch (error) {
      console.error('Error adding dispute message:', error);
      throw error;
    }
  }

  /**
   * Get dispute messages
   */
  async getDisputeMessages(disputeId) {
    try {
      const connection = await this.pool.getConnection();

      const [messages] = await connection.query(
        `SELECT * FROM dispute_messages WHERE dispute_id = ? ORDER BY created_at ASC`,
        [disputeId]
      );

      connection.release();

      return messages;
    } catch (error) {
      console.error('Error fetching dispute messages:', error);
      throw error;
    }
  }

  /**
   * Resolve dispute
   */
  async resolveDispute(disputeId, resolution, resolutionDetails = {}) {
    try {
      const connection = await this.pool.getConnection();

      // resolution: 'buyer_wins', 'seller_wins', 'partial_refund', 'no_action'

      await connection.query(
        `UPDATE disputes SET status = 'resolved', resolution = ?, resolution_details = ?, resolved_at = NOW() WHERE id = ?`,
        [resolution, JSON.stringify(resolutionDetails), disputeId]
      );

      connection.release();

      return { success: true, disputeId, resolution };
    } catch (error) {
      console.error('Error resolving dispute:', error);
      throw error;
    }
  }

  /**
   * Escalate dispute
   */
  async escalateDispute(disputeId, reason = '') {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `UPDATE disputes SET status = 'escalated', escalation_reason = ?, escalated_at = NOW() WHERE id = ?`,
        [reason, disputeId]
      );

      connection.release();

      return { success: true, disputeId };
    } catch (error) {
      console.error('Error escalating dispute:', error);
      throw error;
    }
  }

  /**
   * Get user disputes
   */
  async getUserDisputes(userId, userType) {
    try {
      const connection = await this.pool.getConnection();

      const [disputes] = await connection.query(
        `SELECT * FROM disputes 
         WHERE (initiator_id = ? AND initiator_type = ?) OR 
               (respondent_id = ? AND respondent_type = ?)
         ORDER BY created_at DESC`,
        [userId, userType, userId, userType]
      );

      connection.release();

      return disputes.map(d => ({
        ...d,
        evidence: JSON.parse(d.evidence),
        resolutionDetails: d.resolution_details ? JSON.parse(d.resolution_details) : null
      }));
    } catch (error) {
      console.error('Error fetching user disputes:', error);
      throw error;
    }
  }

  /**
   * Get dispute statistics
   */
  async getDisputeStatistics() {
    try {
      const connection = await this.pool.getConnection();

      const [stats] = await connection.query(
        `SELECT 
          COUNT(*) as total_disputes,
          COUNT(CASE WHEN status = 'open' THEN 1 END) as open_disputes,
          COUNT(CASE WHEN status = 'resolved' THEN 1 END) as resolved_disputes,
          COUNT(CASE WHEN status = 'escalated' THEN 1 END) as escalated_disputes,
          COUNT(CASE WHEN resolution = 'buyer_wins' THEN 1 END) as buyer_wins,
          COUNT(CASE WHEN resolution = 'seller_wins' THEN 1 END) as seller_wins,
          AVG(DATEDIFF(resolved_at, created_at)) as avg_resolution_days
         FROM disputes`
      );

      connection.release();

      return stats[0];
    } catch (error) {
      console.error('Error fetching dispute statistics:', error);
      throw error;
    }
  }
}

export default DisputeResolutionService;
