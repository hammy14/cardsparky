/**
 * Virtual Pack Service
 * Handles virtual pack opening, saved rips, odds display, social sharing, and leaderboards
 * Tasks: 1276-1280
 */

const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class VirtualPackService {
  /**
   * Create virtual pack
   * Task 1276: Build virtual pack opening experience
   */
  static async createPack(packData) {
    const packId = uuidv4();
    const createdAt = new Date();

    const query = `
      INSERT INTO virtual_packs (
        id, name, description, product_line, year, price, 
        card_count, rarity_distribution, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      packId,
      packData.name,
      packData.description || null,
      packData.productLine,
      packData.year,
      packData.price,
      packData.cardCount || 5,
      packData.rarityDistribution || JSON.stringify({}),
      createdAt,
      createdAt
    ];

    try {
      await db.query(query, values);
      return { id: packId, ...packData };
    } catch (error) {
      throw new Error(`Failed to create pack: ${error.message}`);
    }
  }

  /**
   * Get pack by ID
   */
  static async getPack(packId) {
    const query = `SELECT * FROM virtual_packs WHERE id = ?`;

    try {
      const [rows] = await db.query(query, [packId]);
      if (rows[0]) {
        rows[0].rarityDistribution = JSON.parse(rows[0].rarity_distribution);
      }
      return rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to fetch pack: ${error.message}`);
    }
  }

  /**
   * Get all packs
   */
  static async getAllPacks(limit = 50, offset = 0) {
    const query = `
      SELECT * FROM virtual_packs 
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `;

    try {
      const [rows] = await db.query(query, [limit, offset]);
      return rows.map(row => ({
        ...row,
        rarityDistribution: JSON.parse(row.rarity_distribution)
      }));
    } catch (error) {
      throw new Error(`Failed to fetch packs: ${error.message}`);
    }
  }

  /**
   * Open virtual pack (simulate pack opening)
   */
  static async openPack(userId, packId) {
    const pack = await this.getPack(packId);
    if (!pack) {
      throw new Error('Pack not found');
    }

    const ripId = uuidv4();
    const cards = this.generatePackCards(pack);
    const createdAt = new Date();

    const query = `
      INSERT INTO pack_rips (
        id, user_id, pack_id, cards, total_value, created_at
      ) VALUES (?, ?, ?, ?, ?, ?)
    `;

    const totalValue = cards.reduce((sum, card) => sum + (card.value || 0), 0);
    const values = [ripId, userId, packId, JSON.stringify(cards), totalValue, createdAt];

    try {
      await db.query(query, values);
      return { id: ripId, userId, packId, cards, totalValue, createdAt };
    } catch (error) {
      throw new Error(`Failed to open pack: ${error.message}`);
    }
  }

  /**
   * Generate random cards for pack
   */
  static generatePackCards(pack) {
    const cards = [];
    const rarities = ['common', 'uncommon', 'rare', 'super_rare', 'ultra_rare'];
    
    for (let i = 0; i < pack.cardCount; i++) {
      const rarity = rarities[Math.floor(Math.random() * rarities.length)];
      cards.push({
        id: uuidv4(),
        playerName: `Player ${Math.floor(Math.random() * 1000)}`,
        cardNumber: Math.floor(Math.random() * 500),
        year: pack.year,
        rarity,
        value: Math.random() * 100
      });
    }

    return cards;
  }

  /**
   * Save pack rip
   * Task 1277: Implement saved pack rips
   */
  static async savePack(ripId, userId, title, description) {
    const rip = await this.getPack(ripId);
    if (!rip) {
      throw new Error('Pack rip not found');
    }

    const saveId = uuidv4();
    const query = `
      INSERT INTO saved_pack_rips (
        id, rip_id, user_id, title, description, created_at
      ) VALUES (?, ?, ?, ?, ?, ?)
    `;

    const values = [saveId, ripId, userId, title, description || null, new Date()];

    try {
      await db.query(query, values);
      return { id: saveId, ripId, userId, title, description };
    } catch (error) {
      throw new Error(`Failed to save pack rip: ${error.message}`);
    }
  }

  /**
   * Get saved pack rips
   */
  static async getSavedPackRips(userId, limit = 50, offset = 0) {
    const query = `
      SELECT spr.*, pr.cards, pr.total_value, vp.name as pack_name
      FROM saved_pack_rips spr
      JOIN pack_rips pr ON spr.rip_id = pr.id
      JOIN virtual_packs vp ON pr.pack_id = vp.id
      WHERE spr.user_id = ?
      ORDER BY spr.created_at DESC
      LIMIT ? OFFSET ?
    `;

    try {
      const [rows] = await db.query(query, [userId, limit, offset]);
      return rows.map(row => ({
        ...row,
        cards: JSON.parse(row.cards)
      }));
    } catch (error) {
      throw new Error(`Failed to fetch saved pack rips: ${error.message}`);
    }
  }

  /**
   * Get pack odds
   * Task 1278: Build pack odds display
   */
  static async getPackOdds(packId) {
    const query = `
      SELECT 
        rarity,
        COUNT(*) as count,
        ROUND(COUNT(*) / (SELECT COUNT(*) FROM pack_rips WHERE pack_id = ?) * 100, 2) as percentage
      FROM (
        SELECT JSON_EXTRACT(cards, '$[*].rarity') as rarity
        FROM pack_rips
        WHERE pack_id = ?
      ) as card_data
      GROUP BY rarity
      ORDER BY percentage DESC
    `;

    try {
      const [rows] = await db.query(query, [packId, packId]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch pack odds: ${error.message}`);
    }
  }

  /**
   * Share pack rip
   * Task 1279: Implement social sharing of pulls
   */
  static async sharePackRip(ripId, userId, platform = 'twitter') {
    const shareId = uuidv4();
    const query = `
      INSERT INTO pack_rip_shares (
        id, rip_id, user_id, platform, shared_at
      ) VALUES (?, ?, ?, ?, ?)
    `;

    const values = [shareId, ripId, userId, platform, new Date()];

    try {
      await db.query(query, values);
      return { id: shareId, ripId, userId, platform };
    } catch (error) {
      throw new Error(`Failed to share pack rip: ${error.message}`);
    }
  }

  /**
   * Get pack rip shares
   */
  static async getPackRipShares(ripId) {
    const query = `
      SELECT * FROM pack_rip_shares 
      WHERE rip_id = ?
      ORDER BY shared_at DESC
    `;

    try {
      const [rows] = await db.query(query, [ripId]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch pack rip shares: ${error.message}`);
    }
  }

  /**
   * Create leaderboard entry
   * Task 1280: Build leaderboard for best pulls
   */
  static async createLeaderboardEntry(ripId, userId, packId, totalValue) {
    const entryId = uuidv4();
    const query = `
      INSERT INTO pack_leaderboard (
        id, rip_id, user_id, pack_id, total_value, rank, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [entryId, ripId, userId, packId, totalValue, 0, new Date()];

    try {
      await db.query(query, values);
      await this.updateLeaderboardRanks(packId);
      return { id: entryId, ripId, userId, packId, totalValue };
    } catch (error) {
      throw new Error(`Failed to create leaderboard entry: ${error.message}`);
    }
  }

  /**
   * Update leaderboard ranks
   */
  static async updateLeaderboardRanks(packId) {
    const query = `
      UPDATE pack_leaderboard pl
      SET rank = (
        SELECT COUNT(*) FROM pack_leaderboard pl2
        WHERE pl2.pack_id = ? AND pl2.total_value > pl.total_value
      ) + 1
      WHERE pack_id = ?
    `;

    try {
      await db.query(query, [packId, packId]);
      return true;
    } catch (error) {
      throw new Error(`Failed to update leaderboard ranks: ${error.message}`);
    }
  }

  /**
   * Get leaderboard
   */
  static async getLeaderboard(packId, limit = 100) {
    const query = `
      SELECT pl.*, u.username, u.avatar_url, pr.cards
      FROM pack_leaderboard pl
      JOIN users u ON pl.user_id = u.id
      JOIN pack_rips pr ON pl.rip_id = pr.id
      WHERE pl.pack_id = ?
      ORDER BY pl.rank ASC
      LIMIT ?
    `;

    try {
      const [rows] = await db.query(query, [packId, limit]);
      return rows.map(row => ({
        ...row,
        cards: JSON.parse(row.cards)
      }));
    } catch (error) {
      throw new Error(`Failed to fetch leaderboard: ${error.message}`);
    }
  }

  /**
   * Get user's leaderboard position
   */
  static async getUserLeaderboardPosition(userId, packId) {
    const query = `
      SELECT * FROM pack_leaderboard 
      WHERE user_id = ? AND pack_id = ?
      ORDER BY created_at DESC
      LIMIT 1
    `;

    try {
      const [rows] = await db.query(query, [userId, packId]);
      return rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to fetch user leaderboard position: ${error.message}`);
    }
  }

  /**
   * Get pack rip by ID
   */
  static async getPackRip(ripId) {
    const query = `SELECT * FROM pack_rips WHERE id = ?`;

    try {
      const [rows] = await db.query(query, [ripId]);
      if (rows[0]) {
        rows[0].cards = JSON.parse(rows[0].cards);
      }
      return rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to fetch pack rip: ${error.message}`);
    }
  }

  /**
   * Get user's pack rips
   */
  static async getUserPackRips(userId, limit = 50, offset = 0) {
    const query = `
      SELECT pr.*, vp.name as pack_name
      FROM pack_rips pr
      JOIN virtual_packs vp ON pr.pack_id = vp.id
      WHERE pr.user_id = ?
      ORDER BY pr.created_at DESC
      LIMIT ? OFFSET ?
    `;

    try {
      const [rows] = await db.query(query, [userId, limit, offset]);
      return rows.map(row => ({
        ...row,
        cards: JSON.parse(row.cards)
      }));
    } catch (error) {
      throw new Error(`Failed to fetch user pack rips: ${error.message}`);
    }
  }

  /**
   * Get best pulls
   */
  static async getBestPulls(limit = 50) {
    const query = `
      SELECT pr.*, vp.name as pack_name, u.username
      FROM pack_rips pr
      JOIN virtual_packs vp ON pr.pack_id = vp.id
      JOIN users u ON pr.user_id = u.id
      ORDER BY pr.total_value DESC
      LIMIT ?
    `;

    try {
      const [rows] = await db.query(query, [limit]);
      return rows.map(row => ({
        ...row,
        cards: JSON.parse(row.cards)
      }));
    } catch (error) {
      throw new Error(`Failed to fetch best pulls: ${error.message}`);
    }
  }
}

module.exports = VirtualPackService;
