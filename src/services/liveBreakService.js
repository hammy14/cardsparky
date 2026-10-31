/**
 * Live Break Service
 * Handles live break integration with Whatnot and Fanatics Live
 * Tasks: 1289-1293
 */

const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class LiveBreakService {
  /**
   * Create live break
   * Task 1289-1290: Embed Whatnot and Fanatics Live streams
   */
  static async createLiveBreak(breakData) {
    const breakId = uuidv4();
    const createdAt = new Date();

    const query = `
      INSERT INTO live_breaks (
        id, title, description, platform, stream_url, streamer_name,
        product_line, break_type, price_per_spot, total_spots, available_spots,
        start_time, end_time, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      breakId,
      breakData.title,
      breakData.description || null,
      breakData.platform || 'whatnot',
      breakData.streamUrl,
      breakData.streamerName,
      breakData.productLine,
      breakData.breakType || 'random',
      breakData.pricePerSpot,
      breakData.totalSpots,
      breakData.totalSpots,
      breakData.startTime,
      breakData.endTime || null,
      'scheduled',
      createdAt,
      createdAt
    ];

    try {
      await db.query(query, values);
      return { id: breakId, ...breakData, status: 'scheduled' };
    } catch (error) {
      throw new Error(`Failed to create live break: ${error.message}`);
    }
  }

  /**
   * Get live break
   */
  static async getLiveBreak(breakId) {
    const query = `SELECT * FROM live_breaks WHERE id = ?`;

    try {
      const [rows] = await db.query(query, [breakId]);
      return rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to fetch live break: ${error.message}`);
    }
  }

  /**
   * Get active live breaks
   */
  static async getActiveLiveBreaks() {
    const query = `
      SELECT * FROM live_breaks 
      WHERE status IN ('live', 'scheduled')
      ORDER BY start_time ASC
    `;

    try {
      const [rows] = await db.query(query);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch active live breaks: ${error.message}`);
    }
  }

  /**
   * Get live breaks by platform
   */
  static async getLiveBreaksByPlatform(platform) {
    const query = `
      SELECT * FROM live_breaks 
      WHERE platform = ? AND status IN ('live', 'scheduled')
      ORDER BY start_time ASC
    `;

    try {
      const [rows] = await db.query(query, [platform]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch live breaks: ${error.message}`);
    }
  }

  /**
   * Build break schedule/calendar
   * Task 1291: Build break schedule/calendar
   */
  static async getBreakSchedule(startDate, endDate) {
    const query = `
      SELECT * FROM live_breaks 
      WHERE start_time >= ? AND start_time <= ?
      ORDER BY start_time ASC
    `;

    try {
      const [rows] = await db.query(query, [startDate, endDate]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch break schedule: ${error.message}`);
    }
  }

  /**
   * Get upcoming breaks
   */
  static async getUpcomingBreaks(limit = 50) {
    const query = `
      SELECT * FROM live_breaks 
      WHERE start_time >= NOW() AND status IN ('scheduled', 'live')
      ORDER BY start_time ASC
      LIMIT ?
    `;

    try {
      const [rows] = await db.query(query, [limit]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch upcoming breaks: ${error.message}`);
    }
  }

  /**
   * Create break alert
   * Task 1292: Implement break alerts
   */
  static async createBreakAlert(userId, breakId, alertType = 'reminder') {
    const alertId = uuidv4();
    const query = `
      INSERT INTO break_alerts (
        id, user_id, break_id, alert_type, is_sent, created_at
      ) VALUES (?, ?, ?, ?, ?, ?)
    `;

    const values = [alertId, userId, breakId, alertType, false, new Date()];

    try {
      await db.query(query, values);
      return { id: alertId, userId, breakId, alertType };
    } catch (error) {
      throw new Error(`Failed to create break alert: ${error.message}`);
    }
  }

  /**
   * Get user break alerts
   */
  static async getUserBreakAlerts(userId) {
    const query = `
      SELECT ba.*, lb.title, lb.start_time
      FROM break_alerts ba
      JOIN live_breaks lb ON ba.break_id = lb.id
      WHERE ba.user_id = ? AND ba.is_sent = false
      ORDER BY lb.start_time ASC
    `;

    try {
      const [rows] = await db.query(query, [userId]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch user break alerts: ${error.message}`);
    }
  }

  /**
   * Mark alert as sent
   */
  static async markAlertAsSent(alertId) {
    const query = `UPDATE break_alerts SET is_sent = true WHERE id = ?`;

    try {
      await db.query(query, [alertId]);
      return true;
    } catch (error) {
      throw new Error(`Failed to mark alert as sent: ${error.message}`);
    }
  }

  /**
   * Buy break spot
   */
  static async buyBreakSpot(userId, breakId, spotNumber) {
    const spotId = uuidv4();
    const query = `
      INSERT INTO break_spots (
        id, user_id, break_id, spot_number, purchased_at
      ) VALUES (?, ?, ?, ?, ?)
    `;

    try {
      await db.query(query, [spotId, userId, breakId, spotNumber, new Date()]);
      
      // Update available spots
      await db.query(
        'UPDATE live_breaks SET available_spots = available_spots - 1 WHERE id = ?',
        [breakId]
      );

      return { id: spotId, userId, breakId, spotNumber };
    } catch (error) {
      throw new Error(`Failed to buy break spot: ${error.message}`);
    }
  }

  /**
   * Get break results
   * Task 1293: Build break results tracking
   */
  static async createBreakResult(breakId, resultData) {
    const resultId = uuidv4();
    const query = `
      INSERT INTO break_results (
        id, break_id, spot_number, card_pulled, card_grade, card_value,
        winner_user_id, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      resultId,
      breakId,
      resultData.spotNumber,
      resultData.cardPulled,
      resultData.cardGrade || null,
      resultData.cardValue || 0,
      resultData.winnerUserId || null,
      new Date()
    ];

    try {
      await db.query(query, values);
      return { id: resultId, breakId, ...resultData };
    } catch (error) {
      throw new Error(`Failed to create break result: ${error.message}`);
    }
  }

  /**
   * Get break results
   */
  static async getBreakResults(breakId) {
    const query = `
      SELECT br.*, u.username
      FROM break_results br
      LEFT JOIN users u ON br.winner_user_id = u.id
      WHERE br.break_id = ?
      ORDER BY br.spot_number ASC
    `;

    try {
      const [rows] = await db.query(query, [breakId]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch break results: ${error.message}`);
    }
  }

  /**
   * Get user break history
   */
  static async getUserBreakHistory(userId, limit = 50) {
    const query = `
      SELECT lb.*, bs.spot_number, br.card_pulled, br.card_grade, br.card_value
      FROM break_spots bs
      JOIN live_breaks lb ON bs.break_id = lb.id
      LEFT JOIN break_results br ON bs.break_id = br.break_id AND bs.spot_number = br.spot_number
      WHERE bs.user_id = ?
      ORDER BY lb.start_time DESC
      LIMIT ?
    `;

    try {
      const [rows] = await db.query(query, [userId, limit]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch user break history: ${error.message}`);
    }
  }

  /**
   * Update break status
   */
  static async updateBreakStatus(breakId, status) {
    const query = `
      UPDATE live_breaks 
      SET status = ?, updated_at = ?
      WHERE id = ?
    `;

    try {
      await db.query(query, [status, new Date(), breakId]);
      return this.getLiveBreak(breakId);
    } catch (error) {
      throw new Error(`Failed to update break status: ${error.message}`);
    }
  }

  /**
   * Get break statistics
   */
  static async getBreakStats() {
    const query = `
      SELECT 
        COUNT(*) as total_breaks,
        SUM(CASE WHEN status = 'live' THEN 1 ELSE 0 END) as live_breaks,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_breaks,
        (SELECT COUNT(DISTINCT user_id) FROM break_spots) as total_participants,
        (SELECT SUM(price_per_spot * total_spots) FROM live_breaks) as total_volume
    `;

    try {
      const [rows] = await db.query(query);
      return rows[0];
    } catch (error) {
      throw new Error(`Failed to fetch break stats: ${error.message}`);
    }
  }
}

module.exports = LiveBreakService;
