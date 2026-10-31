/**
 * Content Scaling Service
 * Task 1311: YouTube channel
 * Task 1312: Podcast
 * Task 1313: Contributor program
 * Task 1314: User-generated content
 * Task 1315: Video content integration
 * Task 1316: International content strategy
 * Task 1317: Content moderation
 */

import mysql from 'mysql2/promise';

class ContentScalingService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Get YouTube channel info
   */
  async getYouTubeChannelInfo() {
    try {
      const connection = await this.pool.getConnection();
      const [channel] = await connection.query(
        `SELECT * FROM youtube_channels WHERE is_active = true LIMIT 1`
      );
      connection.release();
      return channel[0] || null;
    } catch (error) {
      console.error('Error fetching YouTube channel info:', error);
      throw error;
    }
  }

  /**
   * Get YouTube videos
   */
  async getYouTubeVideos(limit = 20, offset = 0) {
    try {
      const connection = await this.pool.getConnection();
      const [videos] = await connection.query(
        `SELECT id, title, description, video_id, thumbnail_url, view_count, like_count, published_at 
         FROM youtube_videos 
         ORDER BY published_at DESC 
         LIMIT ? OFFSET ?`,
        [limit, offset]
      );
      connection.release();
      return videos;
    } catch (error) {
      console.error('Error fetching YouTube videos:', error);
      throw error;
    }
  }

  /**
   * Get podcast info
   */
  async getPodcastInfo() {
    try {
      const connection = await this.pool.getConnection();
      const [podcast] = await connection.query(
        `SELECT * FROM podcasts WHERE is_active = true LIMIT 1`
      );
      connection.release();
      return podcast[0] || null;
    } catch (error) {
      console.error('Error fetching podcast info:', error);
      throw error;
    }
  }

  /**
   * Get podcast episodes
   */
  async getPodcastEpisodes(limit = 20, offset = 0) {
    try {
      const connection = await this.pool.getConnection();
      const [episodes] = await connection.query(
        `SELECT id, title, description, episode_number, audio_url, duration, published_at, guest_name 
         FROM podcast_episodes 
         ORDER BY published_at DESC 
         LIMIT ? OFFSET ?`,
        [limit, offset]
      );
      connection.release();
      return episodes;
    } catch (error) {
      console.error('Error fetching podcast episodes:', error);
      throw error;
    }
  }

  /**
   * Get contributor program info
   */
  async getContributorProgramInfo() {
    try {
      const connection = await this.pool.getConnection();
      const [program] = await connection.query(
        `SELECT * FROM contributor_programs WHERE is_active = true LIMIT 1`
      );
      connection.release();
      return program[0] || null;
    } catch (error) {
      console.error('Error fetching contributor program info:', error);
      throw error;
    }
  }

  /**
   * Get contributors
   */
  async getContributors(limit = 20, offset = 0) {
    try {
      const connection = await this.pool.getConnection();
      const [contributors] = await connection.query(
        `SELECT id, user_id, name, bio, profile_image_url, contribution_count, total_views, status, joined_at 
         FROM contributors 
         WHERE status = 'active' 
         ORDER BY total_views DESC 
         LIMIT ? OFFSET ?`,
        [limit, offset]
      );
      connection.release();
      return contributors;
    } catch (error) {
      console.error('Error fetching contributors:', error);
      throw error;
    }
  }

  /**
   * Apply to contributor program
   */
  async applyForContributor(userId, name, bio, profileImageUrl) {
    try {
      const connection = await this.pool.getConnection();
      const [result] = await connection.query(
        `INSERT INTO contributors (user_id, name, bio, profile_image_url, status, joined_at)
         VALUES (?, ?, ?, ?, 'pending', NOW())`,
        [userId, name, bio, profileImageUrl]
      );
      connection.release();
      return { id: result.insertId, status: 'pending' };
    } catch (error) {
      console.error('Error applying for contributor:', error);
      throw error;
    }
  }

  /**
   * Get user-generated content
   */
  async getUserGeneratedContent(limit = 20, offset = 0, contentType = null) {
    try {
      const connection = await this.pool.getConnection();
      let query = `SELECT id, user_id, content_type, title, description, content_url, thumbnail_url, view_count, like_count, status, created_at 
                   FROM user_generated_content 
                   WHERE status = 'approved'`;
      const params = [];

      if (contentType) {
        query += ` AND content_type = ?`;
        params.push(contentType);
      }

      query += ` ORDER BY created_at DESC LIMIT ? OFFSET ?`;
      params.push(limit, offset);

      const [content] = await connection.query(query, params);
      connection.release();
      return content;
    } catch (error) {
      console.error('Error fetching user-generated content:', error);
      throw error;
    }
  }

  /**
   * Submit user-generated content
   */
  async submitUserContent(userId, contentType, title, description, contentUrl, thumbnailUrl) {
    try {
      const connection = await this.pool.getConnection();
      const [result] = await connection.query(
        `INSERT INTO user_generated_content (user_id, content_type, title, description, content_url, thumbnail_url, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'pending_review', NOW())`,
        [userId, contentType, title, description, contentUrl, thumbnailUrl]
      );
      connection.release();
      return { id: result.insertId, status: 'pending_review' };
    } catch (error) {
      console.error('Error submitting user content:', error);
      throw error;
    }
  }

  /**
   * Get video content
   */
  async getVideoContent(limit = 20, offset = 0) {
    try {
      const connection = await this.pool.getConnection();
      const [videos] = await connection.query(
        `SELECT id, title, description, video_url, thumbnail_url, duration, view_count, created_at 
         FROM video_content 
         WHERE status = 'published' 
         ORDER BY created_at DESC 
         LIMIT ? OFFSET ?`,
        [limit, offset]
      );
      connection.release();
      return videos;
    } catch (error) {
      console.error('Error fetching video content:', error);
      throw error;
    }
  }

  /**
   * Get international content strategy
   */
  async getInternationalContentStrategy(region) {
    try {
      const connection = await this.pool.getConnection();
      const [strategy] = await connection.query(
        `SELECT * FROM international_content_strategies WHERE region_code = ?`,
        [region]
      );
      connection.release();
      return strategy[0] || null;
    } catch (error) {
      console.error('Error fetching international content strategy:', error);
      throw error;
    }
  }

  /**
   * Get all international content strategies
   */
  async getAllInternationalContentStrategies() {
    try {
      const connection = await this.pool.getConnection();
      const [strategies] = await connection.query(
        `SELECT * FROM international_content_strategies ORDER BY region_name`
      );
      connection.release();
      return strategies;
    } catch (error) {
      console.error('Error fetching all international content strategies:', error);
      throw error;
    }
  }

  /**
   * Moderate content
   */
  async moderateContent(contentId, status, moderatorNotes = null) {
    try {
      const connection = await this.pool.getConnection();
      await connection.query(
        `UPDATE user_generated_content 
         SET status = ?, moderation_notes = ?, moderated_at = NOW() 
         WHERE id = ?`,
        [status, moderatorNotes, contentId]
      );
      connection.release();
      return { success: true };
    } catch (error) {
      console.error('Error moderating content:', error);
      throw error;
    }
  }

  /**
   * Get content moderation queue
   */
  async getModerationQueue(limit = 20, offset = 0) {
    try {
      const connection = await this.pool.getConnection();
      const [content] = await connection.query(
        `SELECT id, user_id, content_type, title, description, content_url, status, created_at 
         FROM user_generated_content 
         WHERE status = 'pending_review' 
         ORDER BY created_at ASC 
         LIMIT ? OFFSET ?`,
        [limit, offset]
      );
      connection.release();
      return content;
    } catch (error) {
      console.error('Error fetching moderation queue:', error);
      throw error;
    }
  }

  /**
   * Get content statistics
   */
  async getContentStatistics() {
    try {
      const connection = await this.pool.getConnection();
      
      const [stats] = await connection.query(
        `SELECT 
          COUNT(DISTINCT id) as total_content,
          SUM(view_count) as total_views,
          SUM(like_count) as total_likes,
          COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_content,
          COUNT(CASE WHEN status = 'pending_review' THEN 1 END) as pending_content
         FROM user_generated_content`
      );
      
      connection.release();
      return stats[0] || {};
    } catch (error) {
      console.error('Error fetching content statistics:', error);
      throw error;
    }
  }
}

export default ContentScalingService;
