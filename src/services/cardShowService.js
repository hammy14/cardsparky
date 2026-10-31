/**
 * Card Show Service
 * Handles card show calendar, user submissions, attendance tracking, and notifications
 * Tasks: 1268-1275
 */

const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class CardShowService {
  /**
   * Create card show
   * Task 1268: Build card show calendar
   */
  static async createShow(showData) {
    const showId = uuidv4();
    const createdAt = new Date();

    const query = `
      INSERT INTO card_shows (
        id, name, description, location, city, state, zip_code,
        start_date, end_date, website, phone, email, admission_fee,
        vendor_count, is_featured, created_by, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      showId,
      showData.name,
      showData.description || null,
      showData.location,
      showData.city,
      showData.state,
      showData.zipCode || null,
      showData.startDate,
      showData.endDate,
      showData.website || null,
      showData.phone || null,
      showData.email || null,
      showData.admissionFee || 0,
      showData.vendorCount || 0,
      showData.isFeatured || false,
      showData.createdBy || null,
      createdAt,
      createdAt
    ];

    try {
      await db.query(query, values);
      return { id: showId, ...showData, createdAt, updatedAt: createdAt };
    } catch (error) {
      throw new Error(`Failed to create show: ${error.message}`);
    }
  }

  /**
   * Get show by ID
   */
  static async getShow(showId) {
    const query = `SELECT * FROM card_shows WHERE id = ?`;

    try {
      const [rows] = await db.query(query, [showId]);
      return rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to fetch show: ${error.message}`);
    }
  }

  /**
   * Get upcoming shows
   */
  static async getUpcomingShows(limit = 50, offset = 0) {
    const query = `
      SELECT * FROM card_shows 
      WHERE start_date >= NOW()
      ORDER BY start_date ASC
      LIMIT ? OFFSET ?
    `;

    try {
      const [rows] = await db.query(query, [limit, offset]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch upcoming shows: ${error.message}`);
    }
  }

  /**
   * Get shows by location
   */
  static async getShowsByLocation(city, state) {
    const query = `
      SELECT * FROM card_shows 
      WHERE city = ? AND state = ? AND start_date >= NOW()
      ORDER BY start_date ASC
    `;

    try {
      const [rows] = await db.query(query, [city, state]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch shows by location: ${error.message}`);
    }
  }

  /**
   * Submit user card show
   * Task 1269: Implement user-submitted card shows
   */
  static async submitUserShow(userId, showData) {
    const submissionId = uuidv4();
    const query = `
      INSERT INTO user_show_submissions (
        id, user_id, name, description, location, city, state, zip_code,
        start_date, end_date, website, phone, email, admission_fee,
        vendor_count, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const createdAt = new Date();
    const values = [
      submissionId,
      userId,
      showData.name,
      showData.description || null,
      showData.location,
      showData.city,
      showData.state,
      showData.zipCode || null,
      showData.startDate,
      showData.endDate,
      showData.website || null,
      showData.phone || null,
      showData.email || null,
      showData.admissionFee || 0,
      showData.vendorCount || 0,
      'pending',
      createdAt,
      createdAt
    ];

    try {
      await db.query(query, values);
      return { id: submissionId, status: 'pending', ...showData };
    } catch (error) {
      throw new Error(`Failed to submit show: ${error.message}`);
    }
  }

  /**
   * Mark user as attending show
   * Task 1270: Build Mark as Attending feature
   */
  static async markAsAttending(userId, showId) {
    const attendanceId = uuidv4();
    const query = `
      INSERT INTO show_attendance (id, user_id, show_id, attended_at)
      VALUES (?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE attended_at = NOW()
    `;

    try {
      await db.query(query, [attendanceId, userId, showId, new Date()]);
      return { id: attendanceId, userId, showId };
    } catch (error) {
      throw new Error(`Failed to mark attendance: ${error.message}`);
    }
  }

  /**
   * Get user's attended shows
   */
  static async getUserAttendedShows(userId) {
    const query = `
      SELECT cs.* FROM card_shows cs
      JOIN show_attendance sa ON cs.id = sa.show_id
      WHERE sa.user_id = ?
      ORDER BY cs.start_date DESC
    `;

    try {
      const [rows] = await db.query(query, [userId]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch attended shows: ${error.message}`);
    }
  }

  /**
   * Get show attendance count
   */
  static async getShowAttendanceCount(showId) {
    const query = `
      SELECT COUNT(*) as count FROM show_attendance WHERE show_id = ?
    `;

    try {
      const [rows] = await db.query(query, [showId]);
      return rows[0].count;
    } catch (error) {
      throw new Error(`Failed to fetch attendance count: ${error.message}`);
    }
  }

  /**
   * Get calendar view
   * Task 1271: Implement calendar view
   */
  static async getCalendarView(year, month) {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    const query = `
      SELECT 
        DATE(start_date) as date,
        COUNT(*) as showCount,
        GROUP_CONCAT(name) as showNames
      FROM card_shows
      WHERE start_date >= ? AND start_date <= ?
      GROUP BY DATE(start_date)
      ORDER BY start_date ASC
    `;

    try {
      const [rows] = await db.query(query, [startDate, endDate]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch calendar view: ${error.message}`);
    }
  }

  /**
   * Get shows for date range
   */
  static async getShowsForDateRange(startDate, endDate) {
    const query = `
      SELECT * FROM card_shows
      WHERE start_date >= ? AND start_date <= ?
      ORDER BY start_date ASC
    `;

    try {
      const [rows] = await db.query(query, [startDate, endDate]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch shows for date range: ${error.message}`);
    }
  }

  /**
   * Create show notification
   * Task 1275: Implement card show notifications
   */
  static async createShowNotification(userId, showId, notificationType = 'reminder') {
    const notificationId = uuidv4();
    const query = `
      INSERT INTO show_notifications (
        id, user_id, show_id, notification_type, is_sent, created_at
      ) VALUES (?, ?, ?, ?, ?, ?)
    `;

    const values = [notificationId, userId, showId, notificationType, false, new Date()];

    try {
      await db.query(query, values);
      return { id: notificationId, userId, showId, notificationType };
    } catch (error) {
      throw new Error(`Failed to create notification: ${error.message}`);
    }
  }

  /**
   * Get pending notifications
   */
  static async getPendingNotifications() {
    const query = `
      SELECT sn.*, cs.name, cs.start_date, u.email
      FROM show_notifications sn
      JOIN card_shows cs ON sn.show_id = cs.id
      JOIN users u ON sn.user_id = u.id
      WHERE sn.is_sent = false AND cs.start_date <= DATE_ADD(NOW(), INTERVAL 7 DAY)
      ORDER BY cs.start_date ASC
    `;

    try {
      const [rows] = await db.query(query);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch pending notifications: ${error.message}`);
    }
  }

  /**
   * Mark notification as sent
   */
  static async markNotificationAsSent(notificationId) {
    const query = `
      UPDATE show_notifications SET is_sent = true WHERE id = ?
    `;

    try {
      await db.query(query, [notificationId]);
      return true;
    } catch (error) {
      throw new Error(`Failed to mark notification as sent: ${error.message}`);
    }
  }

  /**
   * Update show
   */
  static async updateShow(showId, updates) {
    const allowedFields = ['name', 'description', 'location', 'city', 'state', 'zip_code', 'start_date', 'end_date', 'website', 'phone', 'email', 'admission_fee', 'vendor_count', 'is_featured'];
    const updateFields = [];
    const values = [];

    for (const [key, value] of Object.entries(updates)) {
      const snakeKey = key.replace(/([A-Z])/g, '_$1').toLowerCase();
      if (allowedFields.includes(snakeKey)) {
        updateFields.push(`${snakeKey} = ?`);
        values.push(value);
      }
    }

    if (updateFields.length === 0) {
      return this.getShow(showId);
    }

    updateFields.push('updated_at = ?');
    values.push(new Date());
    values.push(showId);

    const query = `
      UPDATE card_shows 
      SET ${updateFields.join(', ')} 
      WHERE id = ?
    `;

    try {
      await db.query(query, values);
      return this.getShow(showId);
    } catch (error) {
      throw new Error(`Failed to update show: ${error.message}`);
    }
  }

  /**
   * Delete show
   */
  static async deleteShow(showId) {
    const query = `DELETE FROM card_shows WHERE id = ?`;

    try {
      await db.query(query, [showId]);
      return true;
    } catch (error) {
      throw new Error(`Failed to delete show: ${error.message}`);
    }
  }

  /**
   * Search shows
   */
  static async searchShows(query, filters = {}) {
    let sql = `
      SELECT * FROM card_shows 
      WHERE (name LIKE ? OR location LIKE ? OR city LIKE ?)
    `;
    const values = [`%${query}%`, `%${query}%`, `%${query}%`];

    if (filters.state) {
      sql += ` AND state = ?`;
      values.push(filters.state);
    }

    if (filters.startDate) {
      sql += ` AND start_date >= ?`;
      values.push(filters.startDate);
    }

    if (filters.endDate) {
      sql += ` AND start_date <= ?`;
      values.push(filters.endDate);
    }

    sql += ` ORDER BY start_date ASC LIMIT 50`;

    try {
      const [rows] = await db.query(sql, values);
      return rows;
    } catch (error) {
      throw new Error(`Failed to search shows: ${error.message}`);
    }
  }
}

module.exports = CardShowService;
