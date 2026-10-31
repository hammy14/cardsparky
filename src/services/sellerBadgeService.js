/**
 * Seller Badge Service
 * Task 1199: Manages seller badges (New, Verified, Gold Star, Certified)
 */

import mysql from 'mysql2/promise';

class SellerBadgeService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Get all badges for a seller
   */
  async getSellerBadges(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [badges] = await connection.query(
        `SELECT * FROM seller_badges 
         WHERE seller_id = ? AND is_active = TRUE 
         ORDER BY earned_date DESC`,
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
   * Get badge requirements
   */
  async getBadgeRequirements(badgeType) {
    try {
      const connection = await this.pool.getConnection();

      const [requirements] = await connection.query(
        `SELECT * FROM seller_badge_requirements 
         WHERE badge_type = ?`,
        [badgeType]
      );

      connection.release();
      return requirements;
    } catch (error) {
      console.error('Error fetching badge requirements:', error);
      throw error;
    }
  }

  /**
   * Check if seller meets badge requirements
   */
  async checkBadgeEligibility(sellerId, badgeType) {
    try {
      const connection = await this.pool.getConnection();

      // Get seller metrics
      const [metrics] = await connection.query(
        `SELECT * FROM seller_metrics WHERE seller_id = ?`,
        [sellerId]
      );

      if (metrics.length === 0) {
        connection.release();
        return { eligible: false, reason: 'No seller metrics found' };
      }

      const sellerMetrics = metrics[0];

      // Get badge requirements
      const [requirements] = await connection.query(
        `SELECT * FROM seller_badge_requirements WHERE badge_type = ?`,
        [badgeType]
      );

      connection.release();

      // Check each requirement
      const requirementsMet = {};
      let allMet = true;

      for (const req of requirements) {
        const met = this.checkRequirement(sellerMetrics, req);
        requirementsMet[req.requirement_name] = met;
        if (!met) allMet = false;
      }

      return {
        eligible: allMet,
        requirementsMet,
        metrics: sellerMetrics
      };
    } catch (error) {
      console.error('Error checking badge eligibility:', error);
      throw error;
    }
  }

  /**
   * Check individual requirement
   */
  checkRequirement(metrics, requirement) {
    const value = parseFloat(requirement.requirement_value);

    switch (requirement.requirement_name) {
      case 'account_age_days':
        const accountAge = Math.floor(
          (Date.now() - new Date(metrics.created_at).getTime()) / (1000 * 60 * 60 * 24)
        );
        return accountAge >= value;

      case 'min_listings':
        return (metrics.total_listings || 0) >= value;

      case 'min_rating':
        return (metrics.average_rating || 0) >= value;

      case 'min_reviews':
        return (metrics.total_reviews || 0) >= value;

      case 'response_rate':
        return (metrics.response_rate || 0) >= value;

      case 'return_rate':
        return (metrics.return_rate || 0) <= value;

      default:
        return false;
    }
  }

  /**
   * Award badge to seller
   */
  async awardBadge(sellerId, badgeType, expiresDate = null) {
    try {
      const connection = await this.pool.getConnection();

      // Check if badge already exists
      const [existing] = await connection.query(
        `SELECT id FROM seller_badges 
         WHERE seller_id = ? AND badge_type = ?`,
        [sellerId, badgeType]
      );

      let badgeId;

      if (existing.length > 0) {
        // Update existing badge
        badgeId = existing[0].id;
        await connection.query(
          `UPDATE seller_badges 
           SET is_active = TRUE, earned_date = NOW(), expires_date = ? 
           WHERE id = ?`,
          [expiresDate, badgeId]
        );
      } else {
        // Create new badge
        const [result] = await connection.query(
          `INSERT INTO seller_badges (seller_id, badge_type, expires_date) 
           VALUES (?, ?, ?)`,
          [sellerId, badgeType, expiresDate]
        );
        badgeId = result.insertId;
      }

      // Record in history
      await connection.query(
        `INSERT INTO seller_badge_history (seller_id, badge_type, action, reason) 
         VALUES (?, ?, 'earned', 'Badge awarded')`,
        [sellerId, badgeType]
      );

      connection.release();
      return { id: badgeId, sellerId, badgeType, awarded: true };
    } catch (error) {
      console.error('Error awarding badge:', error);
      throw error;
    }
  }

  /**
   * Revoke badge from seller
   */
  async revokeBadge(sellerId, badgeType, reason = null) {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `UPDATE seller_badges 
         SET is_active = FALSE 
         WHERE seller_id = ? AND badge_type = ?`,
        [sellerId, badgeType]
      );

      // Record in history
      await connection.query(
        `INSERT INTO seller_badge_history (seller_id, badge_type, action, reason) 
         VALUES (?, ?, 'revoked', ?)`,
        [sellerId, badgeType, reason || 'Badge revoked']
      );

      connection.release();
      return { sellerId, badgeType, revoked: true };
    } catch (error) {
      console.error('Error revoking badge:', error);
      throw error;
    }
  }

  /**
   * Get badge history for seller
   */
  async getBadgeHistory(sellerId, limit = 50) {
    try {
      const connection = await this.pool.getConnection();

      const [history] = await connection.query(
        `SELECT * FROM seller_badge_history 
         WHERE seller_id = ? 
         ORDER BY created_at DESC 
         LIMIT ?`,
        [sellerId, limit]
      );

      connection.release();
      return history;
    } catch (error) {
      console.error('Error fetching badge history:', error);
      throw error;
    }
  }

  /**
   * Get badge statistics
   */
  async getBadgeStatistics() {
    try {
      const connection = await this.pool.getConnection();

      const [stats] = await connection.query(
        `SELECT 
           badge_type,
           COUNT(*) as total_sellers,
           COUNT(CASE WHEN is_active = TRUE THEN 1 END) as active_sellers,
           COUNT(CASE WHEN is_active = FALSE THEN 1 END) as inactive_sellers
         FROM seller_badges
         GROUP BY badge_type`
      );

      connection.release();
      return stats;
    } catch (error) {
      console.error('Error fetching badge statistics:', error);
      throw error;
    }
  }

  /**
   * Check and update badges for seller (runs periodically)
   */
  async updateSellerBadges(sellerId) {
    try {
      const badgeTypes = ['new', 'verified', 'gold_star', 'certified'];
      const results = [];

      for (const badgeType of badgeTypes) {
        const eligibility = await this.checkBadgeEligibility(sellerId, badgeType);

        if (eligibility.eligible) {
          const result = await this.awardBadge(sellerId, badgeType);
          results.push(result);
        } else {
          // Check if seller should lose badge
          const currentBadges = await this.getSellerBadges(sellerId);
          const hasBadge = currentBadges.some(b => b.badge_type === badgeType);

          if (hasBadge) {
            const result = await this.revokeBadge(
              sellerId,
              badgeType,
              'No longer meets requirements'
            );
            results.push(result);
          }
        }
      }

      return results;
    } catch (error) {
      console.error('Error updating seller badges:', error);
      throw error;
    }
  }

  /**
   * Get sellers with specific badge
   */
  async getSellersByBadge(badgeType, limit = 100) {
    try {
      const connection = await this.pool.getConnection();

      const [sellers] = await connection.query(
        `SELECT DISTINCT sb.seller_id, s.seller_name, s.average_rating, s.total_reviews
         FROM seller_badges sb
         JOIN sellers s ON sb.seller_id = s.id
         WHERE sb.badge_type = ? AND sb.is_active = TRUE
         LIMIT ?`,
        [badgeType, limit]
      );

      connection.release();
      return sellers;
    } catch (error) {
      console.error('Error fetching sellers by badge:', error);
      throw error;
    }
  }
}

export default SellerBadgeService;
