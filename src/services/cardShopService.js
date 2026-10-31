/**
 * Card Shop Service
 * Handles card shop directory, reviews, ratings, and location-based features
 * Tasks: 1272-1274
 */

const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class CardShopService {
  /**
   * Create card shop
   * Task 1272: Build card shop directory
   */
  static async createShop(shopData) {
    const shopId = uuidv4();
    const createdAt = new Date();

    const query = `
      INSERT INTO card_shops (
        id, name, description, address, city, state, zip_code,
        latitude, longitude, phone, email, website, hours,
        specialties, rating, review_count, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      shopId,
      shopData.name,
      shopData.description || null,
      shopData.address,
      shopData.city,
      shopData.state,
      shopData.zipCode || null,
      shopData.latitude || null,
      shopData.longitude || null,
      shopData.phone || null,
      shopData.email || null,
      shopData.website || null,
      shopData.hours || null,
      shopData.specialties || null,
      0,
      0,
      createdAt,
      createdAt
    ];

    try {
      await db.query(query, values);
      return { id: shopId, ...shopData, rating: 0, reviewCount: 0 };
    } catch (error) {
      throw new Error(`Failed to create shop: ${error.message}`);
    }
  }

  /**
   * Get shop by ID
   */
  static async getShop(shopId) {
    const query = `SELECT * FROM card_shops WHERE id = ?`;

    try {
      const [rows] = await db.query(query, [shopId]);
      return rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to fetch shop: ${error.message}`);
    }
  }

  /**
   * Get all shops
   */
  static async getAllShops(limit = 100, offset = 0) {
    const query = `
      SELECT * FROM card_shops 
      ORDER BY rating DESC, review_count DESC
      LIMIT ? OFFSET ?
    `;

    try {
      const [rows] = await db.query(query, [limit, offset]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch shops: ${error.message}`);
    }
  }

  /**
   * Get shops by location
   */
  static async getShopsByLocation(city, state) {
    const query = `
      SELECT * FROM card_shops 
      WHERE city = ? AND state = ?
      ORDER BY rating DESC, review_count DESC
    `;

    try {
      const [rows] = await db.query(query, [city, state]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch shops by location: ${error.message}`);
    }
  }

  /**
   * Get shops near user (geolocation)
   * Task 1274: Build Near Me feature
   */
  static async getShopsNearMe(latitude, longitude, radiusMiles = 25) {
    const radiusKm = radiusMiles * 1.60934;
    const query = `
      SELECT *,
        (6371 * acos(cos(radians(?)) * cos(radians(latitude)) * 
        cos(radians(longitude) - radians(?)) + 
        sin(radians(?)) * sin(radians(latitude)))) AS distance
      FROM card_shops
      HAVING distance < ?
      ORDER BY distance ASC
    `;

    const values = [latitude, longitude, latitude, radiusKm];

    try {
      const [rows] = await db.query(query, values);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch nearby shops: ${error.message}`);
    }
  }

  /**
   * Create shop review
   * Task 1273: Implement shop reviews and ratings
   */
  static async createReview(userId, shopId, reviewData) {
    const reviewId = uuidv4();
    const createdAt = new Date();

    const query = `
      INSERT INTO shop_reviews (
        id, user_id, shop_id, rating, title, comment, 
        inventory_quality, staff_knowledge, pricing, cleanliness,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      reviewId,
      userId,
      shopId,
      reviewData.rating,
      reviewData.title || null,
      reviewData.comment || null,
      reviewData.inventoryQuality || null,
      reviewData.staffKnowledge || null,
      reviewData.pricing || null,
      reviewData.cleanliness || null,
      createdAt,
      createdAt
    ];

    try {
      await db.query(query, values);
      await this.updateShopRating(shopId);
      return { id: reviewId, userId, shopId, ...reviewData };
    } catch (error) {
      throw new Error(`Failed to create review: ${error.message}`);
    }
  }

  /**
   * Get shop reviews
   */
  static async getShopReviews(shopId, limit = 50, offset = 0) {
    const query = `
      SELECT sr.*, u.username, u.avatar_url
      FROM shop_reviews sr
      JOIN users u ON sr.user_id = u.id
      WHERE sr.shop_id = ?
      ORDER BY sr.created_at DESC
      LIMIT ? OFFSET ?
    `;

    try {
      const [rows] = await db.query(query, [shopId, limit, offset]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch shop reviews: ${error.message}`);
    }
  }

  /**
   * Get user's review for shop
   */
  static async getUserReview(userId, shopId) {
    const query = `
      SELECT * FROM shop_reviews 
      WHERE user_id = ? AND shop_id = ?
    `;

    try {
      const [rows] = await db.query(query, [userId, shopId]);
      return rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to fetch user review: ${error.message}`);
    }
  }

  /**
   * Update review
   */
  static async updateReview(reviewId, updates) {
    const allowedFields = ['rating', 'title', 'comment', 'inventory_quality', 'staff_knowledge', 'pricing', 'cleanliness'];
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
      return this.getReview(reviewId);
    }

    updateFields.push('updated_at = ?');
    values.push(new Date());
    values.push(reviewId);

    const query = `
      UPDATE shop_reviews 
      SET ${updateFields.join(', ')} 
      WHERE id = ?
    `;

    try {
      await db.query(query, values);
      const review = await this.getReview(reviewId);
      await this.updateShopRating(review.shop_id);
      return review;
    } catch (error) {
      throw new Error(`Failed to update review: ${error.message}`);
    }
  }

  /**
   * Get review
   */
  static async getReview(reviewId) {
    const query = `SELECT * FROM shop_reviews WHERE id = ?`;

    try {
      const [rows] = await db.query(query, [reviewId]);
      return rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to fetch review: ${error.message}`);
    }
  }

  /**
   * Delete review
   */
  static async deleteReview(reviewId) {
    const review = await this.getReview(reviewId);
    const query = `DELETE FROM shop_reviews WHERE id = ?`;

    try {
      await db.query(query, [reviewId]);
      if (review) {
        await this.updateShopRating(review.shop_id);
      }
      return true;
    } catch (error) {
      throw new Error(`Failed to delete review: ${error.message}`);
    }
  }

  /**
   * Update shop rating
   */
  static async updateShopRating(shopId) {
    const query = `
      UPDATE card_shops
      SET rating = (
        SELECT AVG(rating) FROM shop_reviews WHERE shop_id = ?
      ),
      review_count = (
        SELECT COUNT(*) FROM shop_reviews WHERE shop_id = ?
      )
      WHERE id = ?
    `;

    try {
      await db.query(query, [shopId, shopId, shopId]);
      return true;
    } catch (error) {
      throw new Error(`Failed to update shop rating: ${error.message}`);
    }
  }

  /**
   * Update shop
   */
  static async updateShop(shopId, updates) {
    const allowedFields = ['name', 'description', 'address', 'city', 'state', 'zip_code', 'latitude', 'longitude', 'phone', 'email', 'website', 'hours', 'specialties'];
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
      return this.getShop(shopId);
    }

    updateFields.push('updated_at = ?');
    values.push(new Date());
    values.push(shopId);

    const query = `
      UPDATE card_shops 
      SET ${updateFields.join(', ')} 
      WHERE id = ?
    `;

    try {
      await db.query(query, values);
      return this.getShop(shopId);
    } catch (error) {
      throw new Error(`Failed to update shop: ${error.message}`);
    }
  }

  /**
   * Delete shop
   */
  static async deleteShop(shopId) {
    const query = `DELETE FROM card_shops WHERE id = ?`;

    try {
      await db.query(query, [shopId]);
      return true;
    } catch (error) {
      throw new Error(`Failed to delete shop: ${error.message}`);
    }
  }

  /**
   * Search shops
   */
  static async searchShops(query, filters = {}) {
    let sql = `
      SELECT * FROM card_shops 
      WHERE (name LIKE ? OR description LIKE ? OR city LIKE ?)
    `;
    const values = [`%${query}%`, `%${query}%`, `%${query}%`];

    if (filters.state) {
      sql += ` AND state = ?`;
      values.push(filters.state);
    }

    if (filters.minRating) {
      sql += ` AND rating >= ?`;
      values.push(filters.minRating);
    }

    if (filters.specialty) {
      sql += ` AND specialties LIKE ?`;
      values.push(`%${filters.specialty}%`);
    }

    sql += ` ORDER BY rating DESC, review_count DESC LIMIT 50`;

    try {
      const [rows] = await db.query(sql, values);
      return rows;
    } catch (error) {
      throw new Error(`Failed to search shops: ${error.message}`);
    }
  }

  /**
   * Get shop statistics
   */
  static async getShopStats(shopId) {
    const query = `
      SELECT 
        COUNT(*) as totalReviews,
        AVG(rating) as avgRating,
        AVG(inventory_quality) as avgInventoryQuality,
        AVG(staff_knowledge) as avgStaffKnowledge,
        AVG(pricing) as avgPricing,
        AVG(cleanliness) as avgCleanliness
      FROM shop_reviews
      WHERE shop_id = ?
    `;

    try {
      const [rows] = await db.query(query, [shopId]);
      return rows[0];
    } catch (error) {
      throw new Error(`Failed to fetch shop stats: ${error.message}`);
    }
  }

  /**
   * Get top rated shops
   */
  static async getTopRatedShops(limit = 20) {
    const query = `
      SELECT * FROM card_shops 
      WHERE review_count >= 5
      ORDER BY rating DESC
      LIMIT ?
    `;

    try {
      const [rows] = await db.query(query, [limit]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch top rated shops: ${error.message}`);
    }
  }
}

module.exports = CardShopService;
