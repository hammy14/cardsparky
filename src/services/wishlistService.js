/**
 * Wishlist Service
 * Task 1330: Manages wishlists, price tracking, and alerts
 */

import mysql from 'mysql2/promise';

class WishlistService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Create a new wishlist
   */
  async createWishlist(userId, wishlistName, description = null, isPublic = false) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `INSERT INTO wishlists (user_id, wishlist_name, description, is_public)
         VALUES (?, ?, ?, ?)`,
        [userId, wishlistName, description, isPublic]
      );

      connection.release();

      return {
        wishlistId: result.insertId,
        wishlistName,
        message: 'Wishlist created successfully'
      };
    } catch (error) {
      console.error('Error creating wishlist:', error);
      throw error;
    }
  }

  /**
   * Get user's wishlists
   */
  async getUserWishlists(userId) {
    try {
      const connection = await this.pool.getConnection();

      const [wishlists] = await connection.query(
        `SELECT w.*, COUNT(wi.id) as item_count
         FROM wishlists w
         LEFT JOIN wishlist_items wi ON w.id = wi.wishlist_id
         WHERE w.user_id = ?
         GROUP BY w.id
         ORDER BY w.created_at DESC`,
        [userId]
      );

      connection.release();

      return wishlists;
    } catch (error) {
      console.error('Error fetching wishlists:', error);
      throw error;
    }
  }

  /**
   * Get wishlist details with items
   */
  async getWishlist(wishlistId) {
    try {
      const connection = await this.pool.getConnection();

      const [wishlists] = await connection.query(
        `SELECT * FROM wishlists WHERE id = ?`,
        [wishlistId]
      );

      if (wishlists.length === 0) {
        connection.release();
        return null;
      }

      const wishlist = wishlists[0];

      // Get wishlist items
      const [items] = await connection.query(
        `SELECT wi.*, c.name, c.image_url, c.brand, c.year
         FROM wishlist_items wi
         JOIN cards c ON wi.card_id = c.id
         WHERE wi.wishlist_id = ?
         ORDER BY wi.added_at DESC`,
        [wishlistId]
      );

      connection.release();

      return {
        ...wishlist,
        items
      };
    } catch (error) {
      console.error('Error fetching wishlist:', error);
      throw error;
    }
  }

  /**
   * Add item to wishlist
   */
  async addToWishlist(wishlistId, cardId, targetPrice = null, notes = null) {
    try {
      const connection = await this.pool.getConnection();

      // Get current price
      const [cards] = await connection.query(
        `SELECT price FROM cards WHERE id = ?`,
        [cardId]
      );

      const currentPrice = cards.length > 0 ? cards[0].price : null;

      const [result] = await connection.query(
        `INSERT INTO wishlist_items (wishlist_id, card_id, target_price, current_price, notes)
         VALUES (?, ?, ?, ?, ?)`,
        [wishlistId, cardId, targetPrice, currentPrice, notes]
      );

      connection.release();

      return {
        itemId: result.insertId,
        message: 'Item added to wishlist'
      };
    } catch (error) {
      console.error('Error adding to wishlist:', error);
      throw error;
    }
  }

  /**
   * Remove item from wishlist
   */
  async removeFromWishlist(itemId) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `DELETE FROM wishlist_items WHERE id = ?`,
        [itemId]
      );

      connection.release();

      return { success: result.affectedRows > 0 };
    } catch (error) {
      console.error('Error removing from wishlist:', error);
      throw error;
    }
  }

  /**
   * Create a price alert
   */
  async createPriceAlert(userId, cardId, alertType = 'price_drop', triggerPrice = null, triggerPercentage = null) {
    try {
      const connection = await this.pool.getConnection();

      // Get current price
      const [cards] = await connection.query(
        `SELECT price FROM cards WHERE id = ?`,
        [cardId]
      );

      const currentPrice = cards.length > 0 ? cards[0].price : null;

      const [result] = await connection.query(
        `INSERT INTO price_alerts (user_id, card_id, alert_type, trigger_price, trigger_percentage, current_price)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [userId, cardId, alertType, triggerPrice, triggerPercentage, currentPrice]
      );

      connection.release();

      return {
        alertId: result.insertId,
        message: 'Price alert created'
      };
    } catch (error) {
      console.error('Error creating price alert:', error);
      throw error;
    }
  }

  /**
   * Get user's price alerts
   */
  async getUserAlerts(userId) {
    try {
      const connection = await this.pool.getConnection();

      const [alerts] = await connection.query(
        `SELECT pa.*, c.name, c.image_url, c.brand, c.year
         FROM price_alerts pa
         JOIN cards c ON pa.card_id = c.id
         WHERE pa.user_id = ? AND pa.is_active = TRUE
         ORDER BY pa.created_at DESC`,
        [userId]
      );

      connection.release();

      return alerts;
    } catch (error) {
      console.error('Error fetching alerts:', error);
      throw error;
    }
  }

  /**
   * Update price alert
   */
  async updatePriceAlert(alertId, updates) {
    try {
      const connection = await this.pool.getConnection();

      const allowedFields = ['alert_type', 'trigger_price', 'trigger_percentage', 'is_active'];
      const updateFields = [];
      const updateValues = [];

      for (const [key, value] of Object.entries(updates)) {
        if (allowedFields.includes(key)) {
          updateFields.push(`${key} = ?`);
          updateValues.push(value);
        }
      }

      if (updateFields.length === 0) {
        connection.release();
        return { success: false };
      }

      updateValues.push(alertId);

      const [result] = await connection.query(
        `UPDATE price_alerts SET ${updateFields.join(', ')} WHERE id = ?`,
        updateValues
      );

      connection.release();

      return { success: result.affectedRows > 0 };
    } catch (error) {
      console.error('Error updating price alert:', error);
      throw error;
    }
  }

  /**
   * Delete price alert
   */
  async deletePriceAlert(alertId) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `DELETE FROM price_alerts WHERE id = ?`,
        [alertId]
      );

      connection.release();

      return { success: result.affectedRows > 0 };
    } catch (error) {
      console.error('Error deleting price alert:', error);
      throw error;
    }
  }

  /**
   * Record price history
   */
  async recordPriceHistory(cardId, price, source = 'system') {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `INSERT INTO price_history (card_id, price, source)
         VALUES (?, ?, ?)`,
        [cardId, price, source]
      );

      connection.release();
    } catch (error) {
      console.error('Error recording price history:', error);
      throw error;
    }
  }

  /**
   * Check and trigger price alerts
   */
  async checkAndTriggerAlerts(cardId, newPrice) {
    try {
      const connection = await this.pool.getConnection();

      // Get all active alerts for this card
      const [alerts] = await connection.query(
        `SELECT * FROM price_alerts WHERE card_id = ? AND is_active = TRUE`,
        [cardId]
      );

      const triggeredAlerts = [];

      for (const alert of alerts) {
        let shouldTrigger = false;
        let priceChange = newPrice - alert.current_price;
        let percentageChange = (priceChange / alert.current_price) * 100;

        if (alert.alert_type === 'price_drop' && priceChange < 0) {
          if (alert.trigger_percentage && Math.abs(percentageChange) >= alert.trigger_percentage) {
            shouldTrigger = true;
          } else if (alert.trigger_price && newPrice <= alert.trigger_price) {
            shouldTrigger = true;
          }
        } else if (alert.alert_type === 'price_increase' && priceChange > 0) {
          if (alert.trigger_percentage && percentageChange >= alert.trigger_percentage) {
            shouldTrigger = true;
          } else if (alert.trigger_price && newPrice >= alert.trigger_price) {
            shouldTrigger = true;
          }
        }

        if (shouldTrigger) {
          // Create notification
          await connection.query(
            `INSERT INTO alert_notifications (alert_id, user_id, card_id, notification_type, old_price, new_price, price_change, percentage_change)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [alert.id, alert.user_id, cardId, alert.alert_type, alert.current_price, newPrice, priceChange, percentageChange]
          );

          // Record in history
          await connection.query(
            `INSERT INTO price_alert_history (alert_id, old_price, new_price)
             VALUES (?, ?, ?)`,
            [alert.id, alert.current_price, newPrice]
          );

          triggeredAlerts.push(alert.id);
        }
      }

      // Update current price in alerts
      await connection.query(
        `UPDATE price_alerts SET current_price = ? WHERE card_id = ?`,
        [newPrice, cardId]
      );

      connection.release();

      return triggeredAlerts;
    } catch (error) {
      console.error('Error checking alerts:', error);
      throw error;
    }
  }

  /**
   * Get alert notifications
   */
  async getAlertNotifications(userId, limit = 20, offset = 0) {
    try {
      const connection = await this.pool.getConnection();

      const [notifications] = await connection.query(
        `SELECT an.*, c.name, c.image_url
         FROM alert_notifications an
         JOIN cards c ON an.card_id = c.id
         WHERE an.user_id = ?
         ORDER BY an.created_at DESC
         LIMIT ? OFFSET ?`,
        [userId, limit, offset]
      );

      connection.release();

      return notifications;
    } catch (error) {
      console.error('Error fetching notifications:', error);
      throw error;
    }
  }

  /**
   * Mark notification as sent
   */
  async markNotificationAsSent(notificationId) {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `UPDATE alert_notifications SET is_sent = TRUE, sent_at = NOW() WHERE id = ?`,
        [notificationId]
      );

      connection.release();
    } catch (error) {
      console.error('Error marking notification as sent:', error);
      throw error;
    }
  }

  /**
   * Get alert preferences
   */
  async getAlertPreferences(userId) {
    try {
      const connection = await this.pool.getConnection();

      const [prefs] = await connection.query(
        `SELECT * FROM alert_preferences WHERE user_id = ?`,
        [userId]
      );

      connection.release();

      return prefs.length > 0 ? prefs[0] : null;
    } catch (error) {
      console.error('Error fetching alert preferences:', error);
      throw error;
    }
  }

  /**
   * Update alert preferences
   */
  async updateAlertPreferences(userId, preferences) {
    try {
      const connection = await this.pool.getConnection();

      const allowedFields = ['email_notifications', 'push_notifications', 'sms_notifications', 'notification_frequency', 'quiet_hours_start', 'quiet_hours_end'];
      const updateFields = [];
      const updateValues = [];

      for (const [key, value] of Object.entries(preferences)) {
        if (allowedFields.includes(key)) {
          updateFields.push(`${key} = ?`);
          updateValues.push(value);
        }
      }

      if (updateFields.length === 0) {
        connection.release();
        return { success: false };
      }

      updateValues.push(userId);

      const [result] = await connection.query(
        `UPDATE alert_preferences SET ${updateFields.join(', ')} WHERE user_id = ?`,
        updateValues
      );

      connection.release();

      return { success: result.affectedRows > 0 };
    } catch (error) {
      console.error('Error updating alert preferences:', error);
      throw error;
    }
  }

  /**
   * Get price history for a card
   */
  async getPriceHistory(cardId, days = 30) {
    try {
      const connection = await this.pool.getConnection();

      const [history] = await connection.query(
        `SELECT * FROM price_history
         WHERE card_id = ? AND recorded_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
         ORDER BY recorded_at ASC`,
        [cardId, days]
      );

      connection.release();

      return history;
    } catch (error) {
      console.error('Error fetching price history:', error);
      throw error;
    }
  }
}

export default WishlistService;
