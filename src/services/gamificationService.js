/**
 * Gamification Service
 * Handles gamification features including badges, achievements, points, and rewards
 * Task: 1266
 */

const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class GamificationService {
  /**
   * Create badge
   */
  static async createBadge(badgeData) {
    const badgeId = uuidv4();
    const createdAt = new Date();

    const query = `
      INSERT INTO badges (
        id, name, description, icon_url, color, points_value, rarity,
        unlock_condition, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      badgeId,
      badgeData.name,
      badgeData.description || null,
      badgeData.iconUrl || null,
      badgeData.color || '#000000',
      badgeData.pointsValue || 0,
      badgeData.rarity || 'common',
      badgeData.unlockCondition || null,
      createdAt,
      createdAt
    ];

    try {
      await db.query(query, values);
      return { id: badgeId, ...badgeData };
    } catch (error) {
      throw new Error(`Failed to create badge: ${error.message}`);
    }
  }

  /**
   * Get all badges
   */
  static async getAllBadges() {
    const query = `
      SELECT * FROM badges 
      ORDER BY rarity DESC, points_value DESC
    `;

    try {
      const [rows] = await db.query(query);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch badges: ${error.message}`);
    }
  }

  /**
   * Award badge to user
   */
  static async awardBadge(userId, badgeId) {
    const awardId = uuidv4();
    const query = `
      INSERT INTO user_badges (id, user_id, badge_id, awarded_at)
      VALUES (?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE awarded_at = NOW()
    `;

    try {
      await db.query(query, [awardId, userId, badgeId, new Date()]);
      
      // Get badge to add points
      const badge = await this.getBadge(badgeId);
      if (badge && badge.points_value > 0) {
        await this.addPoints(userId, badge.points_value, `Badge: ${badge.name}`);
      }

      return { id: awardId, userId, badgeId };
    } catch (error) {
      throw new Error(`Failed to award badge: ${error.message}`);
    }
  }

  /**
   * Get badge
   */
  static async getBadge(badgeId) {
    const query = `SELECT * FROM badges WHERE id = ?`;

    try {
      const [rows] = await db.query(query, [badgeId]);
      return rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to fetch badge: ${error.message}`);
    }
  }

  /**
   * Get user badges
   */
  static async getUserBadges(userId) {
    const query = `
      SELECT b.*, ub.awarded_at
      FROM user_badges ub
      JOIN badges b ON ub.badge_id = b.id
      WHERE ub.user_id = ?
      ORDER BY ub.awarded_at DESC
    `;

    try {
      const [rows] = await db.query(query, [userId]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch user badges: ${error.message}`);
    }
  }

  /**
   * Add points to user
   */
  static async addPoints(userId, points, reason = null) {
    const transactionId = uuidv4();
    const query = `
      INSERT INTO user_points (id, user_id, points, reason, created_at)
      VALUES (?, ?, ?, ?, ?)
    `;

    try {
      await db.query(query, [transactionId, userId, points, reason, new Date()]);
      
      // Update user total points
      await db.query(
        'UPDATE users SET total_points = total_points + ? WHERE id = ?',
        [points, userId]
      );

      return { id: transactionId, userId, points, reason };
    } catch (error) {
      throw new Error(`Failed to add points: ${error.message}`);
    }
  }

  /**
   * Get user points
   */
  static async getUserPoints(userId) {
    const query = `
      SELECT 
        u.total_points,
        (SELECT COUNT(*) FROM user_badges WHERE user_id = ?) as badge_count,
        (SELECT COUNT(*) FROM user_achievements WHERE user_id = ?) as achievement_count,
        (SELECT SUM(points) FROM user_points WHERE user_id = ?) as lifetime_points
      FROM users u
      WHERE u.id = ?
    `;

    try {
      const [rows] = await db.query(query, [userId, userId, userId, userId]);
      return rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to fetch user points: ${error.message}`);
    }
  }

  /**
   * Create achievement
   */
  static async createAchievement(achievementData) {
    const achievementId = uuidv4();
    const createdAt = new Date();

    const query = `
      INSERT INTO achievements (
        id, name, description, icon_url, points_value, progress_type,
        progress_target, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      achievementId,
      achievementData.name,
      achievementData.description || null,
      achievementData.iconUrl || null,
      achievementData.pointsValue || 0,
      achievementData.progressType || 'count',
      achievementData.progressTarget || 0,
      createdAt,
      createdAt
    ];

    try {
      await db.query(query, values);
      return { id: achievementId, ...achievementData };
    } catch (error) {
      throw new Error(`Failed to create achievement: ${error.message}`);
    }
  }

  /**
   * Get all achievements
   */
  static async getAllAchievements() {
    const query = `
      SELECT * FROM achievements 
      ORDER BY points_value DESC
    `;

    try {
      const [rows] = await db.query(query);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch achievements: ${error.message}`);
    }
  }

  /**
   * Update user achievement progress
   */
  static async updateAchievementProgress(userId, achievementId, progress) {
    const progressId = uuidv4();
    const query = `
      INSERT INTO user_achievements (id, user_id, achievement_id, progress, completed_at)
      VALUES (?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE progress = ?, completed_at = IF(? >= (SELECT progress_target FROM achievements WHERE id = ?), NOW(), NULL)
    `;

    try {
      await db.query(query, [progressId, userId, achievementId, progress, null, progress, progress, achievementId]);
      
      // Check if achievement is completed
      const achievement = await this.getAchievement(achievementId);
      if (achievement && progress >= achievement.progress_target) {
        await this.completeAchievement(userId, achievementId);
      }

      return { id: progressId, userId, achievementId, progress };
    } catch (error) {
      throw new Error(`Failed to update achievement progress: ${error.message}`);
    }
  }

  /**
   * Complete achievement
   */
  static async completeAchievement(userId, achievementId) {
    const achievement = await this.getAchievement(achievementId);
    if (!achievement) {
      throw new Error('Achievement not found');
    }

    const query = `
      UPDATE user_achievements 
      SET completed_at = NOW()
      WHERE user_id = ? AND achievement_id = ?
    `;

    try {
      await db.query(query, [userId, achievementId]);
      
      // Award points
      if (achievement.points_value > 0) {
        await this.addPoints(userId, achievement.points_value, `Achievement: ${achievement.name}`);
      }

      return true;
    } catch (error) {
      throw new Error(`Failed to complete achievement: ${error.message}`);
    }
  }

  /**
   * Get achievement
   */
  static async getAchievement(achievementId) {
    const query = `SELECT * FROM achievements WHERE id = ?`;

    try {
      const [rows] = await db.query(query, [achievementId]);
      return rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to fetch achievement: ${error.message}`);
    }
  }

  /**
   * Get user achievements
   */
  static async getUserAchievements(userId) {
    const query = `
      SELECT a.*, ua.progress, ua.completed_at
      FROM user_achievements ua
      JOIN achievements a ON ua.achievement_id = a.id
      WHERE ua.user_id = ?
      ORDER BY ua.completed_at DESC, a.points_value DESC
    `;

    try {
      const [rows] = await db.query(query, [userId]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch user achievements: ${error.message}`);
    }
  }

  /**
   * Create leaderboard entry
   */
  static async getLeaderboard(limit = 100) {
    const query = `
      SELECT u.id, u.username, u.avatar_url, u.total_points,
        (SELECT COUNT(*) FROM user_badges WHERE user_id = u.id) as badge_count,
        (SELECT COUNT(*) FROM user_achievements WHERE user_id = u.id AND completed_at IS NOT NULL) as achievement_count,
        ROW_NUMBER() OVER (ORDER BY u.total_points DESC) as rank
      FROM users u
      WHERE u.total_points > 0
      ORDER BY u.total_points DESC
      LIMIT ?
    `;

    try {
      const [rows] = await db.query(query, [limit]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch leaderboard: ${error.message}`);
    }
  }

  /**
   * Get user leaderboard position
   */
  static async getUserLeaderboardPosition(userId) {
    const query = `
      SELECT 
        u.id, u.username, u.total_points,
        (SELECT COUNT(*) FROM users WHERE total_points > u.total_points) + 1 as rank,
        (SELECT COUNT(*) FROM users WHERE total_points > 0) as total_users
      FROM users u
      WHERE u.id = ?
    `;

    try {
      const [rows] = await db.query(query, [userId]);
      return rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to fetch user leaderboard position: ${error.message}`);
    }
  }

  /**
   * Create reward
   */
  static async createReward(rewardData) {
    const rewardId = uuidv4();
    const createdAt = new Date();

    const query = `
      INSERT INTO rewards (
        id, name, description, points_cost, reward_type, reward_value,
        quantity_available, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      rewardId,
      rewardData.name,
      rewardData.description || null,
      rewardData.pointsCost,
      rewardData.rewardType,
      rewardData.rewardValue || null,
      rewardData.quantityAvailable || -1,
      createdAt,
      createdAt
    ];

    try {
      await db.query(query, values);
      return { id: rewardId, ...rewardData };
    } catch (error) {
      throw new Error(`Failed to create reward: ${error.message}`);
    }
  }

  /**
   * Get all rewards
   */
  static async getAllRewards() {
    const query = `
      SELECT * FROM rewards 
      WHERE quantity_available != 0
      ORDER BY points_cost ASC
    `;

    try {
      const [rows] = await db.query(query);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch rewards: ${error.message}`);
    }
  }

  /**
   * Redeem reward
   */
  static async redeemReward(userId, rewardId) {
    const redemptionId = uuidv4();
    
    // Get reward
    const reward = await this.getReward(rewardId);
    if (!reward) {
      throw new Error('Reward not found');
    }

    // Check user points
    const userPoints = await this.getUserPoints(userId);
    if (!userPoints || userPoints.total_points < reward.points_cost) {
      throw new Error('Insufficient points');
    }

    const query = `
      INSERT INTO user_rewards (id, user_id, reward_id, redeemed_at)
      VALUES (?, ?, ?, ?)
    `;

    try {
      await db.query(query, [redemptionId, userId, rewardId, new Date()]);
      
      // Deduct points
      await this.addPoints(userId, -reward.points_cost, `Redeemed: ${reward.name}`);
      
      // Update reward quantity
      if (reward.quantity_available > 0) {
        await db.query(
          'UPDATE rewards SET quantity_available = quantity_available - 1 WHERE id = ?',
          [rewardId]
        );
      }

      return { id: redemptionId, userId, rewardId, reward };
    } catch (error) {
      throw new Error(`Failed to redeem reward: ${error.message}`);
    }
  }

  /**
   * Get reward
   */
  static async getReward(rewardId) {
    const query = `SELECT * FROM rewards WHERE id = ?`;

    try {
      const [rows] = await db.query(query, [rewardId]);
      return rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to fetch reward: ${error.message}`);
    }
  }

  /**
   * Get user redeemed rewards
   */
  static async getUserRedeemedRewards(userId) {
    const query = `
      SELECT r.*, ur.redeemed_at
      FROM user_rewards ur
      JOIN rewards r ON ur.reward_id = r.id
      WHERE ur.user_id = ?
      ORDER BY ur.redeemed_at DESC
    `;

    try {
      const [rows] = await db.query(query, [userId]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch user redeemed rewards: ${error.message}`);
    }
  }

  /**
   * Get gamification stats
   */
  static async getGamificationStats() {
    const query = `
      SELECT 
        (SELECT COUNT(*) FROM badges) as total_badges,
        (SELECT COUNT(*) FROM achievements) as total_achievements,
        (SELECT COUNT(*) FROM rewards) as total_rewards,
        (SELECT COUNT(DISTINCT user_id) FROM user_badges) as users_with_badges,
        (SELECT COUNT(DISTINCT user_id) FROM user_achievements WHERE completed_at IS NOT NULL) as users_with_achievements,
        (SELECT AVG(total_points) FROM users WHERE total_points > 0) as avg_user_points
    `;

    try {
      const [rows] = await db.query(query);
      return rows[0];
    } catch (error) {
      throw new Error(`Failed to fetch gamification stats: ${error.message}`);
    }
  }
}

module.exports = GamificationService;
