/**
 * Product Expansion Service
 * Task 1329: Sealed product tracking
 * Task 1330: Memorabilia/autograph tracking
 * Task 1331: Ticket stub tracking
 * Task 1332: Comic book pricing
 * Task 1333: Funko Pop pricing
 * Task 1334: Video game pricing
 */

import mysql from 'mysql2/promise';

class ProductExpansionService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Get sealed products
   */
  async getSealedProducts(limit = 20, offset = 0, filters = {}) {
    try {
      const connection = await this.pool.getConnection();
      
      let query = `SELECT id, product_name, product_type, release_year, manufacturer, current_price, market_value, condition, status, created_at 
                   FROM sealed_products 
                   WHERE status = 'active'`;
      const params = [];

      if (filters.productType) {
        query += ` AND product_type = ?`;
        params.push(filters.productType);
      }

      if (filters.manufacturer) {
        query += ` AND manufacturer = ?`;
        params.push(filters.manufacturer);
      }

      query += ` ORDER BY current_price DESC LIMIT ? OFFSET ?`;
      params.push(limit, offset);

      const [products] = await connection.query(query, params);
      connection.release();
      return products;
    } catch (error) {
      console.error('Error fetching sealed products:', error);
      throw error;
    }
  }

  /**
   * Track sealed product
   */
  async trackSealedProduct(userId, productName, productType, releaseYear, manufacturer, purchasePrice) {
    try {
      const connection = await this.pool.getConnection();
      
      const [result] = await connection.query(
        `INSERT INTO sealed_product_tracking (user_id, product_name, product_type, release_year, manufacturer, purchase_price, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'active', NOW())`,
        [userId, productName, productType, releaseYear, manufacturer, purchasePrice]
      );
      
      connection.release();
      return { id: result.insertId, status: 'active' };
    } catch (error) {
      console.error('Error tracking sealed product:', error);
      throw error;
    }
  }

  /**
   * Get memorabilia items
   */
  async getMemorabilia(limit = 20, offset = 0, filters = {}) {
    try {
      const connection = await this.pool.getConnection();
      
      let query = `SELECT id, item_name, item_type, player_name, team, year, authentication, current_price, market_value, status, created_at 
                   FROM memorabilia 
                   WHERE status = 'active'`;
      const params = [];

      if (filters.itemType) {
        query += ` AND item_type = ?`;
        params.push(filters.itemType);
      }

      if (filters.playerName) {
        query += ` AND player_name LIKE ?`;
        params.push(`%${filters.playerName}%`);
      }

      query += ` ORDER BY current_price DESC LIMIT ? OFFSET ?`;
      params.push(limit, offset);

      const [items] = await connection.query(query, params);
      connection.release();
      return items;
    } catch (error) {
      console.error('Error fetching memorabilia:', error);
      throw error;
    }
  }

  /**
   * Track memorabilia item
   */
  async trackMemorabilia(userId, itemName, itemType, playerName, team, year, authentication, purchasePrice) {
    try {
      const connection = await this.pool.getConnection();
      
      const [result] = await connection.query(
        `INSERT INTO memorabilia_tracking (user_id, item_name, item_type, player_name, team, year, authentication, purchase_price, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', NOW())`,
        [userId, itemName, itemType, playerName, team, year, authentication, purchasePrice]
      );
      
      connection.release();
      return { id: result.insertId, status: 'active' };
    } catch (error) {
      console.error('Error tracking memorabilia:', error);
      throw error;
    }
  }

  /**
   * Get ticket stubs
   */
  async getTicketStubs(limit = 20, offset = 0, filters = {}) {
    try {
      const connection = await this.pool.getConnection();
      
      let query = `SELECT id, event_name, event_date, team, opponent, venue, ticket_type, current_price, market_value, status, created_at 
                   FROM ticket_stubs 
                   WHERE status = 'active'`;
      const params = [];

      if (filters.team) {
        query += ` AND team = ?`;
        params.push(filters.team);
      }

      if (filters.eventDate) {
        query += ` AND event_date >= ?`;
        params.push(filters.eventDate);
      }

      query += ` ORDER BY event_date DESC LIMIT ? OFFSET ?`;
      params.push(limit, offset);

      const [stubs] = await connection.query(query, params);
      connection.release();
      return stubs;
    } catch (error) {
      console.error('Error fetching ticket stubs:', error);
      throw error;
    }
  }

  /**
   * Track ticket stub
   */
  async trackTicketStub(userId, eventName, eventDate, team, opponent, venue, ticketType, purchasePrice) {
    try {
      const connection = await this.pool.getConnection();
      
      const [result] = await connection.query(
        `INSERT INTO ticket_stub_tracking (user_id, event_name, event_date, team, opponent, venue, ticket_type, purchase_price, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', NOW())`,
        [userId, eventName, eventDate, team, opponent, venue, ticketType, purchasePrice]
      );
      
      connection.release();
      return { id: result.insertId, status: 'active' };
    } catch (error) {
      console.error('Error tracking ticket stub:', error);
      throw error;
    }
  }

  /**
   * Get comic books
   */
  async getComicBooks(limit = 20, offset = 0, filters = {}) {
    try {
      const connection = await this.pool.getConnection();
      
      let query = `SELECT id, title, issue_number, publisher, release_year, grade, current_price, market_value, status, created_at 
                   FROM comic_books 
                   WHERE status = 'active'`;
      const params = [];

      if (filters.publisher) {
        query += ` AND publisher = ?`;
        params.push(filters.publisher);
      }

      if (filters.title) {
        query += ` AND title LIKE ?`;
        params.push(`%${filters.title}%`);
      }

      query += ` ORDER BY current_price DESC LIMIT ? OFFSET ?`;
      params.push(limit, offset);

      const [comics] = await connection.query(query, params);
      connection.release();
      return comics;
    } catch (error) {
      console.error('Error fetching comic books:', error);
      throw error;
    }
  }

  /**
   * Track comic book
   */
  async trackComicBook(userId, title, issueNumber, publisher, releaseYear, grade, purchasePrice) {
    try {
      const connection = await this.pool.getConnection();
      
      const [result] = await connection.query(
        `INSERT INTO comic_book_tracking (user_id, title, issue_number, publisher, release_year, grade, purchase_price, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'active', NOW())`,
        [userId, title, issueNumber, publisher, releaseYear, grade, purchasePrice]
      );
      
      connection.release();
      return { id: result.insertId, status: 'active' };
    } catch (error) {
      console.error('Error tracking comic book:', error);
      throw error;
    }
  }

  /**
   * Get Funko Pops
   */
  async getFunkoPops(limit = 20, offset = 0, filters = {}) {
    try {
      const connection = await this.pool.getConnection();
      
      let query = `SELECT id, character_name, series, release_year, box_condition, rarity, current_price, market_value, status, created_at 
                   FROM funko_pops 
                   WHERE status = 'active'`;
      const params = [];

      if (filters.series) {
        query += ` AND series = ?`;
        params.push(filters.series);
      }

      if (filters.rarity) {
        query += ` AND rarity = ?`;
        params.push(filters.rarity);
      }

      query += ` ORDER BY current_price DESC LIMIT ? OFFSET ?`;
      params.push(limit, offset);

      const [pops] = await connection.query(query, params);
      connection.release();
      return pops;
    } catch (error) {
      console.error('Error fetching Funko Pops:', error);
      throw error;
    }
  }

  /**
   * Track Funko Pop
   */
  async trackFunkoPop(userId, characterName, series, releaseYear, boxCondition, rarity, purchasePrice) {
    try {
      const connection = await this.pool.getConnection();
      
      const [result] = await connection.query(
        `INSERT INTO funko_pop_tracking (user_id, character_name, series, release_year, box_condition, rarity, purchase_price, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'active', NOW())`,
        [userId, characterName, series, releaseYear, boxCondition, rarity, purchasePrice]
      );
      
      connection.release();
      return { id: result.insertId, status: 'active' };
    } catch (error) {
      console.error('Error tracking Funko Pop:', error);
      throw error;
    }
  }

  /**
   * Get video games
   */
  async getVideoGames(limit = 20, offset = 0, filters = {}) {
    try {
      const connection = await this.pool.getConnection();
      
      let query = `SELECT id, title, platform, release_year, condition, box_condition, current_price, market_value, status, created_at 
                   FROM video_games 
                   WHERE status = 'active'`;
      const params = [];

      if (filters.platform) {
        query += ` AND platform = ?`;
        params.push(filters.platform);
      }

      if (filters.title) {
        query += ` AND title LIKE ?`;
        params.push(`%${filters.title}%`);
      }

      query += ` ORDER BY current_price DESC LIMIT ? OFFSET ?`;
      params.push(limit, offset);

      const [games] = await connection.query(query, params);
      connection.release();
      return games;
    } catch (error) {
      console.error('Error fetching video games:', error);
      throw error;
    }
  }

  /**
   * Track video game
   */
  async trackVideoGame(userId, title, platform, releaseYear, condition, boxCondition, purchasePrice) {
    try {
      const connection = await this.pool.getConnection();
      
      const [result] = await connection.query(
        `INSERT INTO video_game_tracking (user_id, title, platform, release_year, condition, box_condition, purchase_price, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'active', NOW())`,
        [userId, title, platform, releaseYear, condition, boxCondition, purchasePrice]
      );
      
      connection.release();
      return { id: result.insertId, status: 'active' };
    } catch (error) {
      console.error('Error tracking video game:', error);
      throw error;
    }
  }

  /**
   * Get product expansion statistics
   */
  async getProductExpansionStats() {
    try {
      const connection = await this.pool.getConnection();
      
      const [stats] = await connection.query(
        `SELECT 
          (SELECT COUNT(*) FROM sealed_product_tracking) as sealed_products,
          (SELECT COUNT(*) FROM memorabilia_tracking) as memorabilia_items,
          (SELECT COUNT(*) FROM ticket_stub_tracking) as ticket_stubs,
          (SELECT COUNT(*) FROM comic_book_tracking) as comic_books,
          (SELECT COUNT(*) FROM funko_pop_tracking) as funko_pops,
          (SELECT COUNT(*) FROM video_game_tracking) as video_games`
      );
      
      connection.release();
      return stats[0] || {};
    } catch (error) {
      console.error('Error fetching product expansion stats:', error);
      throw error;
    }
  }
}

export default ProductExpansionService;
