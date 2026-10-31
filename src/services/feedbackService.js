/**
 * Seller Feedback Service
 * Task 1201: Manages seller feedback and reviews
 */

import mysql from 'mysql2/promise';

class FeedbackService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Submit feedback for seller
   */
  async submitFeedback(feedbackData) {
    try {
      const connection = await this.pool.getConnection();

      const {
        sellerId,
        buyerId,
        orderId,
        rating,
        feedbackType,
        title,
        comment,
        categories,
        isAnonymous,
        isVerifiedPurchase
      } = feedbackData;

      // Validate rating
      if (rating < 1 || rating > 5) {
        throw new Error('Rating must be between 1 and 5');
      }

      // Insert feedback
      const [result] = await connection.query(
        `INSERT INTO seller_feedback 
         (seller_id, buyer_id, order_id, rating, feedback_type, title, comment, 
          categories, is_anonymous, is_verified_purchase)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          sellerId, buyerId, orderId, rating, feedbackType, title, comment,
          JSON.stringify(categories || {}), isAnonymous || false, isVerifiedPurchase || false
        ]
      );

      const feedbackId = result.insertId;

      // Insert category ratings if provided
      if (categories && Object.keys(categories).length > 0) {
        for (const [categoryName, categoryRating] of Object.entries(categories)) {
          await connection.query(
            `INSERT INTO seller_feedback_categories 
             (feedback_id, category_name, rating)
             VALUES (?, ?, ?)`,
            [feedbackId, categoryName, categoryRating]
          );
        }
      }

      // Update seller feedback summary
      await this.updateFeedbackSummary(connection, sellerId);

      connection.release();
      return { id: feedbackId, sellerId, submitted: true };
    } catch (error) {
      console.error('Error submitting feedback:', error);
      throw error;
    }
  }

  /**
   * Get feedback for seller
   */
  async getSellerFeedback(sellerId, limit = 50, offset = 0) {
    try {
      const connection = await this.pool.getConnection();

      const [feedback] = await connection.query(
        `SELECT * FROM seller_feedback 
         WHERE seller_id = ? 
         ORDER BY created_at DESC 
         LIMIT ? OFFSET ?`,
        [sellerId, limit, offset]
      );

      const [countResult] = await connection.query(
        `SELECT COUNT(*) as total FROM seller_feedback WHERE seller_id = ?`,
        [sellerId]
      );

      connection.release();

      return {
        feedback,
        total: countResult[0].total,
        limit,
        offset
      };
    } catch (error) {
      console.error('Error fetching seller feedback:', error);
      throw error;
    }
  }

  /**
   * Get feedback summary for seller
   */
  async getFeedbackSummary(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [summary] = await connection.query(
        `SELECT * FROM seller_feedback_summary WHERE seller_id = ?`,
        [sellerId]
      );

      connection.release();

      return summary.length > 0 ? summary[0] : null;
    } catch (error) {
      console.error('Error fetching feedback summary:', error);
      throw error;
    }
  }

  /**
   * Update feedback summary (called after new feedback)
   */
  async updateFeedbackSummary(connection, sellerId) {
    try {
      // Get aggregated feedback data
      const [feedbackStats] = await connection.query(
        `SELECT 
           COUNT(*) as total_feedback_count,
           AVG(rating) as average_rating,
           SUM(CASE WHEN feedback_type = 'positive' THEN 1 ELSE 0 END) as positive_count,
           SUM(CASE WHEN feedback_type = 'neutral' THEN 1 ELSE 0 END) as neutral_count,
           SUM(CASE WHEN feedback_type = 'negative' THEN 1 ELSE 0 END) as negative_count,
           MAX(created_at) as last_feedback_date
         FROM seller_feedback 
         WHERE seller_id = ?`,
        [sellerId]
      );

      // Get category averages
      const [categoryStats] = await connection.query(
        `SELECT 
           category_name,
           AVG(rating) as avg_rating
         FROM seller_feedback_categories sfc
         JOIN seller_feedback sf ON sfc.feedback_id = sf.id
         WHERE sf.seller_id = ?
         GROUP BY category_name`,
        [sellerId]
      );

      const stats = feedbackStats[0];
      const categoryAverages = {};

      for (const cat of categoryStats) {
        categoryAverages[cat.category_name] = cat.avg_rating;
      }

      // Check if summary exists
      const [existing] = await connection.query(
        `SELECT id FROM seller_feedback_summary WHERE seller_id = ?`,
        [sellerId]
      );

      if (existing.length > 0) {
        // Update existing
        await connection.query(
          `UPDATE seller_feedback_summary 
           SET total_feedback_count = ?,
               average_rating = ?,
               positive_count = ?,
               neutral_count = ?,
               negative_count = ?,
               communication_rating = ?,
               shipping_rating = ?,
               item_accuracy_rating = ?,
               packaging_rating = ?,
               last_feedback_date = ?
           WHERE seller_id = ?`,
          [
            stats.total_feedback_count,
            stats.average_rating || 0,
            stats.positive_count || 0,
            stats.neutral_count || 0,
            stats.negative_count || 0,
            categoryAverages['communication'] || 0,
            categoryAverages['shipping'] || 0,
            categoryAverages['item_accuracy'] || 0,
            categoryAverages['packaging'] || 0,
            stats.last_feedback_date,
            sellerId
          ]
        );
      } else {
        // Create new
        await connection.query(
          `INSERT INTO seller_feedback_summary 
           (seller_id, total_feedback_count, average_rating, positive_count, 
            neutral_count, negative_count, communication_rating, shipping_rating,
            item_accuracy_rating, packaging_rating, last_feedback_date)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            sellerId,
            stats.total_feedback_count,
            stats.average_rating || 0,
            stats.positive_count || 0,
            stats.neutral_count || 0,
            stats.negative_count || 0,
            categoryAverages['communication'] || 0,
            categoryAverages['shipping'] || 0,
            categoryAverages['item_accuracy'] || 0,
            categoryAverages['packaging'] || 0,
            stats.last_feedback_date
          ]
        );
      }
    } catch (error) {
      console.error('Error updating feedback summary:', error);
      throw error;
    }
  }

  /**
   * Add seller response to feedback
   */
  async addSellerResponse(feedbackId, response) {
    try {
      const connection = await this.pool.getConnection();

      const [feedback] = await connection.query(
        `SELECT seller_id FROM seller_feedback WHERE id = ?`,
        [feedbackId]
      );

      if (feedback.length === 0) {
        connection.release();
        throw new Error('Feedback not found');
      }

      await connection.query(
        `UPDATE seller_feedback 
         SET seller_response = ?, seller_response_date = NOW()
         WHERE id = ?`,
        [response, feedbackId]
      );

      connection.release();
      return { feedbackId, responded: true };
    } catch (error) {
      console.error('Error adding seller response:', error);
      throw error;
    }
  }

  /**
   * Flag feedback for moderation
   */
  async flagFeedback(feedbackId, reason) {
    try {
      const connection = await this.pool.getConnection();

      const [feedback] = await connection.query(
        `SELECT seller_id FROM seller_feedback WHERE id = ?`,
        [feedbackId]
      );

      if (feedback.length === 0) {
        connection.release();
        throw new Error('Feedback not found');
      }

      const sellerId = feedback[0].seller_id;

      await connection.query(
        `UPDATE seller_feedback 
         SET is_flagged = TRUE, flag_reason = ?
         WHERE id = ?`,
        [reason, feedbackId]
      );

      // Create moderation record
      await connection.query(
        `INSERT INTO seller_feedback_moderation 
         (feedback_id, seller_id, moderation_status, moderation_reason)
         VALUES (?, ?, 'pending', ?)`,
        [feedbackId, sellerId, reason]
      );

      connection.release();
      return { feedbackId, flagged: true };
    } catch (error) {
      console.error('Error flagging feedback:', error);
      throw error;
    }
  }

  /**
   * Get feedback analytics for seller
   */
  async getFeedbackAnalytics(sellerId, days = 30) {
    try {
      const connection = await this.pool.getConnection();

      const [analytics] = await connection.query(
        `SELECT * FROM seller_feedback_analytics 
         WHERE seller_id = ? AND period_date >= DATE_SUB(NOW(), INTERVAL ? DAY)
         ORDER BY period_date DESC`,
        [sellerId, days]
      );

      connection.release();
      return analytics;
    } catch (error) {
      console.error('Error fetching feedback analytics:', error);
      throw error;
    }
  }

  /**
   * Create response template
   */
  async createResponseTemplate(sellerId, templateData) {
    try {
      const connection = await this.pool.getConnection();

      const { templateName, templateContent, feedbackType } = templateData;

      const [result] = await connection.query(
        `INSERT INTO seller_feedback_response_template 
         (seller_id, template_name, template_content, feedback_type)
         VALUES (?, ?, ?, ?)`,
        [sellerId, templateName, templateContent, feedbackType]
      );

      connection.release();
      return { id: result.insertId, created: true };
    } catch (error) {
      console.error('Error creating response template:', error);
      throw error;
    }
  }

  /**
   * Get response templates for seller
   */
  async getResponseTemplates(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [templates] = await connection.query(
        `SELECT * FROM seller_feedback_response_template 
         WHERE seller_id = ? AND is_active = TRUE
         ORDER BY feedback_type, template_name`,
        [sellerId]
      );

      connection.release();
      return templates;
    } catch (error) {
      console.error('Error fetching response templates:', error);
      throw error;
    }
  }

  /**
   * Mark feedback as helpful
   */
  async markFeedbackHelpful(feedbackId, isHelpful = true) {
    try {
      const connection = await this.pool.getConnection();

      if (isHelpful) {
        await connection.query(
          `UPDATE seller_feedback 
           SET helpful_count = helpful_count + 1
           WHERE id = ?`,
          [feedbackId]
        );
      } else {
        await connection.query(
          `UPDATE seller_feedback 
           SET unhelpful_count = unhelpful_count + 1
           WHERE id = ?`,
          [feedbackId]
        );
      }

      connection.release();
      return { feedbackId, marked: true };
    } catch (error) {
      console.error('Error marking feedback:', error);
      throw error;
    }
  }
}

export default FeedbackService;
