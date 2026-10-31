/**
 * Live Chat Service
 * Task 1333: Implement Live Chat Support System
 */

import mysql from 'mysql2/promise';

class LiveChatService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Start chat session
   */
  async startChatSession(userId, userType = 'customer') {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `INSERT INTO chat_sessions (user_id, user_type, status, started_at)
         VALUES (?, ?, 'active', NOW())`,
        [userId, userType]
      );

      connection.release();

      return {
        sessionId: result.insertId,
        userId,
        status: 'active',
        startedAt: new Date()
      };
    } catch (error) {
      console.error('Error starting chat session:', error);
      throw error;
    }
  }

  /**
   * Send chat message
   */
  async sendMessage(sessionId, senderId, senderType, message) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `INSERT INTO chat_messages (session_id, sender_id, sender_type, message, sent_at)
         VALUES (?, ?, ?, ?, NOW())`,
        [sessionId, senderId, senderType, message]
      );

      connection.release();

      return {
        messageId: result.insertId,
        sessionId,
        message,
        sentAt: new Date()
      };
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  }

  /**
   * Get chat messages
   */
  async getChatMessages(sessionId) {
    try {
      const connection = await this.pool.getConnection();

      const [messages] = await connection.query(
        `SELECT * FROM chat_messages WHERE session_id = ? ORDER BY sent_at ASC`,
        [sessionId]
      );

      connection.release();

      return messages;
    } catch (error) {
      console.error('Error fetching chat messages:', error);
      throw error;
    }
  }

  /**
   * Assign agent to chat
   */
  async assignAgent(sessionId, agentId) {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `UPDATE chat_sessions SET agent_id = ?, assigned_at = NOW() WHERE id = ?`,
        [agentId, sessionId]
      );

      connection.release();

      return { success: true, sessionId, agentId };
    } catch (error) {
      console.error('Error assigning agent:', error);
      throw error;
    }
  }

  /**
   * End chat session
   */
  async endChatSession(sessionId, rating = null, feedback = '') {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `UPDATE chat_sessions SET status = 'closed', ended_at = NOW(), rating = ?, feedback = ? WHERE id = ?`,
        [rating, feedback, sessionId]
      );

      connection.release();

      return { success: true, sessionId };
    } catch (error) {
      console.error('Error ending chat session:', error);
      throw error;
    }
  }

  /**
   * Get active chat sessions
   */
  async getActiveSessions() {
    try {
      const connection = await this.pool.getConnection();

      const [sessions] = await connection.query(
        `SELECT * FROM chat_sessions WHERE status = 'active' ORDER BY started_at ASC`
      );

      connection.release();

      return sessions;
    } catch (error) {
      console.error('Error fetching active sessions:', error);
      throw error;
    }
  }

  /**
   * Get agent statistics
   */
  async getAgentStatistics(agentId) {
    try {
      const connection = await this.pool.getConnection();

      const [stats] = await connection.query(
        `SELECT 
          COUNT(*) as total_chats,
          AVG(TIMESTAMPDIFF(MINUTE, started_at, ended_at)) as avg_duration_minutes,
          AVG(rating) as avg_rating,
          COUNT(CASE WHEN rating >= 4 THEN 1 END) as positive_ratings
         FROM chat_sessions WHERE agent_id = ? AND status = 'closed'`,
        [agentId]
      );

      connection.release();

      return stats[0];
    } catch (error) {
      console.error('Error fetching agent statistics:', error);
      throw error;
    }
  }

  /**
   * Get chat statistics
   */
  async getChatStatistics() {
    try {
      const connection = await this.pool.getConnection();

      const [stats] = await connection.query(
        `SELECT 
          COUNT(*) as total_sessions,
          COUNT(CASE WHEN status = 'active' THEN 1 END) as active_sessions,
          COUNT(CASE WHEN status = 'closed' THEN 1 END) as closed_sessions,
          AVG(TIMESTAMPDIFF(MINUTE, started_at, ended_at)) as avg_duration_minutes,
          AVG(rating) as avg_rating
         FROM chat_sessions`
      );

      connection.release();

      return stats[0];
    } catch (error) {
      console.error('Error fetching chat statistics:', error);
      throw error;
    }
  }
}

export default LiveChatService;
