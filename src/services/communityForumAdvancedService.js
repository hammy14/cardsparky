/**
 * Community Forum Advanced Service
 * Handles advanced community forum features including threads, posts, moderation, and analytics
 * Task: 1265
 */

const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class CommunityForumAdvancedService {
  /**
   * Create forum category
   */
  static async createCategory(categoryData) {
    const categoryId = uuidv4();
    const createdAt = new Date();

    const query = `
      INSERT INTO forum_categories (
        id, name, description, icon, color, display_order, is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      categoryId,
      categoryData.name,
      categoryData.description || null,
      categoryData.icon || null,
      categoryData.color || '#000000',
      categoryData.displayOrder || 0,
      true,
      createdAt,
      createdAt
    ];

    try {
      await db.query(query, values);
      return { id: categoryId, ...categoryData };
    } catch (error) {
      throw new Error(`Failed to create category: ${error.message}`);
    }
  }

  /**
   * Get all categories
   */
  static async getCategories() {
    const query = `
      SELECT * FROM forum_categories 
      WHERE is_active = true
      ORDER BY display_order ASC
    `;

    try {
      const [rows] = await db.query(query);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch categories: ${error.message}`);
    }
  }

  /**
   * Create forum thread
   */
  static async createThread(userId, threadData) {
    const threadId = uuidv4();
    const createdAt = new Date();

    const query = `
      INSERT INTO forum_threads (
        id, user_id, category_id, title, content, tags, is_pinned, is_locked,
        view_count, reply_count, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      threadId,
      userId,
      threadData.categoryId,
      threadData.title,
      threadData.content,
      threadData.tags ? JSON.stringify(threadData.tags) : null,
      false,
      false,
      0,
      0,
      createdAt,
      createdAt
    ];

    try {
      await db.query(query, values);
      return { id: threadId, userId, ...threadData, viewCount: 0, replyCount: 0 };
    } catch (error) {
      throw new Error(`Failed to create thread: ${error.message}`);
    }
  }

  /**
   * Get thread by ID
   */
  static async getThread(threadId) {
    const query = `
      SELECT ft.*, u.username, u.avatar_url, fc.name as category_name
      FROM forum_threads ft
      JOIN users u ON ft.user_id = u.id
      JOIN forum_categories fc ON ft.category_id = fc.id
      WHERE ft.id = ?
    `;

    try {
      const [rows] = await db.query(query, [threadId]);
      if (rows[0]) {
        rows[0].tags = rows[0].tags ? JSON.parse(rows[0].tags) : [];
        // Increment view count
        await db.query('UPDATE forum_threads SET view_count = view_count + 1 WHERE id = ?', [threadId]);
      }
      return rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to fetch thread: ${error.message}`);
    }
  }

  /**
   * Get threads by category
   */
  static async getThreadsByCategory(categoryId, limit = 50, offset = 0) {
    const query = `
      SELECT ft.*, u.username, u.avatar_url,
        (SELECT COUNT(*) FROM forum_posts WHERE thread_id = ft.id) as reply_count
      FROM forum_threads ft
      JOIN users u ON ft.user_id = u.id
      WHERE ft.category_id = ? AND ft.is_locked = false
      ORDER BY ft.is_pinned DESC, ft.updated_at DESC
      LIMIT ? OFFSET ?
    `;

    try {
      const [rows] = await db.query(query, [categoryId, limit, offset]);
      return rows.map(row => ({
        ...row,
        tags: row.tags ? JSON.parse(row.tags) : []
      }));
    } catch (error) {
      throw new Error(`Failed to fetch threads: ${error.message}`);
    }
  }

  /**
   * Create forum post (reply)
   */
  static async createPost(userId, threadId, postData) {
    const postId = uuidv4();
    const createdAt = new Date();

    const query = `
      INSERT INTO forum_posts (
        id, user_id, thread_id, content, is_solution, upvote_count, downvote_count,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      postId,
      userId,
      threadId,
      postData.content,
      false,
      0,
      0,
      createdAt,
      createdAt
    ];

    try {
      await db.query(query, values);
      
      // Update thread reply count
      await db.query(
        'UPDATE forum_threads SET reply_count = reply_count + 1, updated_at = ? WHERE id = ?',
        [createdAt, threadId]
      );

      return { id: postId, userId, threadId, ...postData, upvoteCount: 0, downvoteCount: 0 };
    } catch (error) {
      throw new Error(`Failed to create post: ${error.message}`);
    }
  }

  /**
   * Get posts for thread
   */
  static async getThreadPosts(threadId, limit = 50, offset = 0) {
    const query = `
      SELECT fp.*, u.username, u.avatar_url, u.reputation,
        (SELECT COUNT(*) FROM forum_post_votes WHERE post_id = fp.id AND vote_type = 'upvote') as upvote_count,
        (SELECT COUNT(*) FROM forum_post_votes WHERE post_id = fp.id AND vote_type = 'downvote') as downvote_count
      FROM forum_posts fp
      JOIN users u ON fp.user_id = u.id
      WHERE fp.thread_id = ?
      ORDER BY fp.is_solution DESC, fp.upvote_count DESC, fp.created_at ASC
      LIMIT ? OFFSET ?
    `;

    try {
      const [rows] = await db.query(query, [threadId, limit, offset]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch posts: ${error.message}`);
    }
  }

  /**
   * Upvote post
   */
  static async upvotePost(userId, postId) {
    const voteId = uuidv4();
    const query = `
      INSERT INTO forum_post_votes (id, user_id, post_id, vote_type, created_at)
      VALUES (?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE vote_type = 'upvote', created_at = NOW()
    `;

    try {
      await db.query(query, [voteId, userId, postId, 'upvote', new Date()]);
      return { id: voteId, userId, postId, voteType: 'upvote' };
    } catch (error) {
      throw new Error(`Failed to upvote post: ${error.message}`);
    }
  }

  /**
   * Downvote post
   */
  static async downvotePost(userId, postId) {
    const voteId = uuidv4();
    const query = `
      INSERT INTO forum_post_votes (id, user_id, post_id, vote_type, created_at)
      VALUES (?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE vote_type = 'downvote', created_at = NOW()
    `;

    try {
      await db.query(query, [voteId, userId, postId, 'downvote', new Date()]);
      return { id: voteId, userId, postId, voteType: 'downvote' };
    } catch (error) {
      throw new Error(`Failed to downvote post: ${error.message}`);
    }
  }

  /**
   * Mark post as solution
   */
  static async markAsSolution(postId) {
    const query = `UPDATE forum_posts SET is_solution = true WHERE id = ?`;

    try {
      await db.query(query, [postId]);
      return true;
    } catch (error) {
      throw new Error(`Failed to mark as solution: ${error.message}`);
    }
  }

  /**
   * Pin thread
   */
  static async pinThread(threadId) {
    const query = `UPDATE forum_threads SET is_pinned = true WHERE id = ?`;

    try {
      await db.query(query, [threadId]);
      return true;
    } catch (error) {
      throw new Error(`Failed to pin thread: ${error.message}`);
    }
  }

  /**
   * Lock thread
   */
  static async lockThread(threadId) {
    const query = `UPDATE forum_threads SET is_locked = true WHERE id = ?`;

    try {
      await db.query(query, [threadId]);
      return true;
    } catch (error) {
      throw new Error(`Failed to lock thread: ${error.message}`);
    }
  }

  /**
   * Create forum report
   */
  static async reportContent(userId, contentType, contentId, reason) {
    const reportId = uuidv4();
    const query = `
      INSERT INTO forum_reports (
        id, user_id, content_type, content_id, reason, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [reportId, userId, contentType, contentId, reason, 'pending', new Date()];

    try {
      await db.query(query, values);
      return { id: reportId, userId, contentType, contentId, reason, status: 'pending' };
    } catch (error) {
      throw new Error(`Failed to create report: ${error.message}`);
    }
  }

  /**
   * Get forum statistics
   */
  static async getForumStats() {
    const query = `
      SELECT 
        (SELECT COUNT(*) FROM forum_threads) as total_threads,
        (SELECT COUNT(*) FROM forum_posts) as total_posts,
        (SELECT COUNT(*) FROM forum_categories) as total_categories,
        (SELECT COUNT(*) FROM forum_reports WHERE status = 'pending') as pending_reports,
        (SELECT COUNT(DISTINCT user_id) FROM forum_threads) as active_users
    `;

    try {
      const [rows] = await db.query(query);
      return rows[0];
    } catch (error) {
      throw new Error(`Failed to fetch forum stats: ${error.message}`);
    }
  }

  /**
   * Search forum
   */
  static async searchForum(query, filters = {}) {
    let sql = `
      SELECT ft.*, u.username, fc.name as category_name
      FROM forum_threads ft
      JOIN users u ON ft.user_id = u.id
      JOIN forum_categories fc ON ft.category_id = fc.id
      WHERE (ft.title LIKE ? OR ft.content LIKE ?)
    `;
    const values = [`%${query}%`, `%${query}%`];

    if (filters.categoryId) {
      sql += ` AND ft.category_id = ?`;
      values.push(filters.categoryId);
    }

    if (filters.userId) {
      sql += ` AND ft.user_id = ?`;
      values.push(filters.userId);
    }

    sql += ` ORDER BY ft.updated_at DESC LIMIT 50`;

    try {
      const [rows] = await db.query(sql, values);
      return rows.map(row => ({
        ...row,
        tags: row.tags ? JSON.parse(row.tags) : []
      }));
    } catch (error) {
      throw new Error(`Failed to search forum: ${error.message}`);
    }
  }

  /**
   * Get trending topics
   */
  static async getTrendingTopics(limit = 10) {
    const query = `
      SELECT ft.*, u.username, fc.name as category_name,
        (SELECT COUNT(*) FROM forum_posts WHERE thread_id = ft.id) as reply_count
      FROM forum_threads ft
      JOIN users u ON ft.user_id = u.id
      JOIN forum_categories fc ON ft.category_id = fc.id
      WHERE ft.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
      ORDER BY ft.view_count DESC, ft.reply_count DESC
      LIMIT ?
    `;

    try {
      const [rows] = await db.query(query, [limit]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch trending topics: ${error.message}`);
    }
  }

  /**
   * Get user forum activity
   */
  static async getUserActivity(userId, limit = 50) {
    const query = `
      SELECT 'thread' as type, ft.id, ft.title, ft.created_at
      FROM forum_threads ft
      WHERE ft.user_id = ?
      UNION ALL
      SELECT 'post' as type, fp.id, ft.title, fp.created_at
      FROM forum_posts fp
      JOIN forum_threads ft ON fp.thread_id = ft.id
      WHERE fp.user_id = ?
      ORDER BY created_at DESC
      LIMIT ?
    `;

    try {
      const [rows] = await db.query(query, [userId, userId, limit]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch user activity: ${error.message}`);
    }
  }

  /**
   * Update thread
   */
  static async updateThread(threadId, updates) {
    const allowedFields = ['title', 'content', 'tags'];
    const updateFields = [];
    const values = [];

    for (const [key, value] of Object.entries(updates)) {
      if (allowedFields.includes(key)) {
        if (key === 'tags') {
          updateFields.push(`${key} = ?`);
          values.push(JSON.stringify(value));
        } else {
          updateFields.push(`${key} = ?`);
          values.push(value);
        }
      }
    }

    if (updateFields.length === 0) {
      return this.getThread(threadId);
    }

    updateFields.push('updated_at = ?');
    values.push(new Date());
    values.push(threadId);

    const query = `
      UPDATE forum_threads 
      SET ${updateFields.join(', ')} 
      WHERE id = ?
    `;

    try {
      await db.query(query, values);
      return this.getThread(threadId);
    } catch (error) {
      throw new Error(`Failed to update thread: ${error.message}`);
    }
  }

  /**
   * Delete thread
   */
  static async deleteThread(threadId) {
    const query = `DELETE FROM forum_threads WHERE id = ?`;

    try {
      await db.query(query, [threadId]);
      return true;
    } catch (error) {
      throw new Error(`Failed to delete thread: ${error.message}`);
    }
  }
}

module.exports = CommunityForumAdvancedService;
