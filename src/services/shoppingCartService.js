/**
 * Shopping Cart Service
 * Task 1194: Manages shopping cart operations with multi-seller support
 */

import mysql from 'mysql2/promise';

class ShoppingCartService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Get or create cart for user
   */
  async getOrCreateCart(userId) {
    try {
      const connection = await this.pool.getConnection();

      // Check if cart exists
      const [carts] = await connection.query(
        `SELECT * FROM shopping_carts WHERE user_id = ?`,
        [userId]
      );

      let cartId;
      if (carts.length === 0) {
        // Create new cart
        const [result] = await connection.query(
          `INSERT INTO shopping_carts (user_id) VALUES (?)`,
          [userId]
        );
        cartId = result.insertId;
      } else {
        cartId = carts[0].id;
      }

      connection.release();
      return cartId;
    } catch (error) {
      console.error('Error getting or creating cart:', error);
      throw error;
    }
  }

  /**
   * Add item to cart
   */
  async addToCart(cartId, cardId, sellerId, quantity, price, condition = null) {
    try {
      const connection = await this.pool.getConnection();

      // Check if item already in cart
      const [existing] = await connection.query(
        `SELECT * FROM cart_items WHERE cart_id = ? AND card_id = ? AND seller_id = ?`,
        [cartId, cardId, sellerId]
      );

      let result;
      if (existing.length > 0) {
        // Update quantity
        [result] = await connection.query(
          `UPDATE cart_items SET quantity = quantity + ?, updated_at = CURRENT_TIMESTAMP 
           WHERE cart_id = ? AND card_id = ? AND seller_id = ?`,
          [quantity, cartId, cardId, sellerId]
        );
      } else {
        // Insert new item
        [result] = await connection.query(
          `INSERT INTO cart_items (cart_id, card_id, seller_id, quantity, price, condition) 
           VALUES (?, ?, ?, ?, ?, ?)`,
          [cartId, cardId, sellerId, quantity, price, condition]
        );
      }

      connection.release();
      return result;
    } catch (error) {
      console.error('Error adding to cart:', error);
      throw error;
    }
  }

  /**
   * Get cart items
   */
  async getCartItems(cartId) {
    try {
      const connection = await this.pool.getConnection();

      const [items] = await connection.query(
        `SELECT ci.*, s.seller_name, s.shipping_cost
         FROM cart_items ci
         LEFT JOIN sellers s ON ci.seller_id = s.id
         WHERE ci.cart_id = ?
         ORDER BY s.seller_name, ci.added_at DESC`,
        [cartId]
      );

      connection.release();
      return items;
    } catch (error) {
      console.error('Error fetching cart items:', error);
      throw error;
    }
  }

  /**
   * Get cart items grouped by seller
   */
  async getCartItemsBySeller(cartId) {
    try {
      const connection = await this.pool.getConnection();

      const [items] = await connection.query(
        `SELECT ci.*, s.id as seller_id, s.seller_name, s.shipping_cost
         FROM cart_items ci
         LEFT JOIN sellers s ON ci.seller_id = s.id
         WHERE ci.cart_id = ?
         ORDER BY s.seller_name, ci.added_at DESC`,
        [cartId]
      );

      // Group by seller
      const grouped = items.reduce((acc, item) => {
        const sellerId = item.seller_id;
        if (!acc[sellerId]) {
          acc[sellerId] = {
            sellerId,
            sellerName: item.seller_name,
            shippingCost: item.shipping_cost,
            items: []
          };
        }
        acc[sellerId].items.push(item);
        return acc;
      }, {});

      connection.release();
      return Object.values(grouped);
    } catch (error) {
      console.error('Error fetching cart items by seller:', error);
      throw error;
    }
  }

  /**
   * Update cart item quantity
   */
  async updateCartItemQuantity(itemId, quantity) {
    try {
      const connection = await this.pool.getConnection();

      if (quantity <= 0) {
        // Remove item
        await connection.query(
          `DELETE FROM cart_items WHERE id = ?`,
          [itemId]
        );
      } else {
        // Update quantity
        await connection.query(
          `UPDATE cart_items SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
          [quantity, itemId]
        );
      }

      connection.release();
    } catch (error) {
      console.error('Error updating cart item quantity:', error);
      throw error;
    }
  }

  /**
   * Remove item from cart
   */
  async removeFromCart(itemId) {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `DELETE FROM cart_items WHERE id = ?`,
        [itemId]
      );

      connection.release();
    } catch (error) {
      console.error('Error removing from cart:', error);
      throw error;
    }
  }

  /**
   * Clear cart
   */
  async clearCart(cartId) {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `DELETE FROM cart_items WHERE cart_id = ?`,
        [cartId]
      );

      connection.release();
    } catch (error) {
      console.error('Error clearing cart:', error);
      throw error;
    }
  }

  /**
   * Get cart totals
   */
  async getCartTotals(cartId) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `SELECT 
           COUNT(DISTINCT ci.id) as item_count,
           SUM(ci.quantity) as total_quantity,
           SUM(ci.price * ci.quantity) as subtotal,
           SUM(DISTINCT s.shipping_cost) as total_shipping
         FROM cart_items ci
         LEFT JOIN sellers s ON ci.seller_id = s.id
         WHERE ci.cart_id = ?`,
        [cartId]
      );

      const totals = result[0];
      totals.total = (totals.subtotal || 0) + (totals.total_shipping || 0);

      connection.release();
      return totals;
    } catch (error) {
      console.error('Error calculating cart totals:', error);
      throw error;
    }
  }

  /**
   * Get seller info
   */
  async getSeller(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [sellers] = await connection.query(
        `SELECT * FROM sellers WHERE id = ?`,
        [sellerId]
      );

      connection.release();
      return sellers.length > 0 ? sellers[0] : null;
    } catch (error) {
      console.error('Error fetching seller:', error);
      throw error;
    }
  }

  /**
   * Get all sellers
   */
  async getAllSellers() {
    try {
      const connection = await this.pool.getConnection();

      const [sellers] = await connection.query(
        `SELECT * FROM sellers WHERE is_active = TRUE ORDER BY seller_name ASC`
      );

      connection.release();
      return sellers;
    } catch (error) {
      console.error('Error fetching sellers:', error);
      throw error;
    }
  }

  /**
   * Get seller shipping rates
   */
  async getSellerShippingRates(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [rates] = await connection.query(
        `SELECT * FROM seller_shipping_rates WHERE seller_id = ? ORDER BY base_cost ASC`,
        [sellerId]
      );

      connection.release();
      return rates;
    } catch (error) {
      console.error('Error fetching seller shipping rates:', error);
      throw error;
    }
  }

  /**
   * Save cart session
   */
  async saveCartSession(sessionToken, userId, cartData, expiresAt) {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `INSERT INTO cart_sessions (session_token, user_id, cart_data, expires_at) 
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE cart_data = ?, updated_at = CURRENT_TIMESTAMP`,
        [sessionToken, userId, JSON.stringify(cartData), expiresAt, JSON.stringify(cartData)]
      );

      connection.release();
    } catch (error) {
      console.error('Error saving cart session:', error);
      throw error;
    }
  }

  /**
   * Get cart session
   */
  async getCartSession(sessionToken) {
    try {
      const connection = await this.pool.getConnection();

      const [sessions] = await connection.query(
        `SELECT * FROM cart_sessions WHERE session_token = ? AND expires_at > NOW()`,
        [sessionToken]
      );

      connection.release();
      return sessions.length > 0 ? sessions[0] : null;
    } catch (error) {
      console.error('Error fetching cart session:', error);
      throw error;
    }
  }
}

export default ShoppingCartService;
