/**
 * Custom Registry Service
 * Handles creation, management, and sharing of custom card registries
 * Tasks: 1263-1264
 */

const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class CustomRegistryService {
  /**
   * Create a new custom registry
   * Task 1263: Build custom registry creation
   */
  static async createRegistry(userId, registryData) {
    const registryId = uuidv4();
    const createdAt = new Date();

    const query = `
      INSERT INTO custom_registries (
        id, user_id, name, description, sport, set_name, 
        year_start, year_end, is_public, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      registryId,
      userId,
      registryData.name,
      registryData.description || null,
      registryData.sport || 'Baseball',
      registryData.setName || null,
      registryData.yearStart || null,
      registryData.yearEnd || null,
      registryData.isPublic || false,
      createdAt,
      createdAt
    ];

    try {
      await db.query(query, values);
      return {
        id: registryId,
        userId,
        ...registryData,
        createdAt,
        updatedAt: createdAt
      };
    } catch (error) {
      throw new Error(`Failed to create registry: ${error.message}`);
    }
  }

  /**
   * Get registry by ID
   */
  static async getRegistry(registryId) {
    const query = `
      SELECT * FROM custom_registries WHERE id = ?
    `;

    try {
      const [rows] = await db.query(query, [registryId]);
      return rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to fetch registry: ${error.message}`);
    }
  }

  /**
   * Get all registries for a user
   */
  static async getUserRegistries(userId) {
    const query = `
      SELECT * FROM custom_registries 
      WHERE user_id = ? 
      ORDER BY created_at DESC
    `;

    try {
      const [rows] = await db.query(query, [userId]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch user registries: ${error.message}`);
    }
  }

  /**
   * Update registry
   */
  static async updateRegistry(registryId, updates) {
    const allowedFields = ['name', 'description', 'is_public', 'sport', 'set_name', 'year_start', 'year_end'];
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
      return this.getRegistry(registryId);
    }

    updateFields.push('updated_at = ?');
    values.push(new Date());
    values.push(registryId);

    const query = `
      UPDATE custom_registries 
      SET ${updateFields.join(', ')} 
      WHERE id = ?
    `;

    try {
      await db.query(query, values);
      return this.getRegistry(registryId);
    } catch (error) {
      throw new Error(`Failed to update registry: ${error.message}`);
    }
  }

  /**
   * Delete registry
   */
  static async deleteRegistry(registryId) {
    const query = `DELETE FROM custom_registries WHERE id = ?`;

    try {
      await db.query(query, [registryId]);
      return true;
    } catch (error) {
      throw new Error(`Failed to delete registry: ${error.message}`);
    }
  }

  /**
   * Add card to registry
   */
  static async addCardToRegistry(registryId, cardData) {
    const entryId = uuidv4();
    const query = `
      INSERT INTO registry_entries (
        id, registry_id, card_id, player_name, card_number, 
        year, set_name, grade, quantity, notes, added_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      entryId,
      registryId,
      cardData.cardId || null,
      cardData.playerName,
      cardData.cardNumber,
      cardData.year,
      cardData.setName,
      cardData.grade || null,
      cardData.quantity || 1,
      cardData.notes || null,
      new Date()
    ];

    try {
      await db.query(query, values);
      return { id: entryId, ...cardData };
    } catch (error) {
      throw new Error(`Failed to add card to registry: ${error.message}`);
    }
  }

  /**
   * Remove card from registry
   */
  static async removeCardFromRegistry(entryId) {
    const query = `DELETE FROM registry_entries WHERE id = ?`;

    try {
      await db.query(query, [entryId]);
      return true;
    } catch (error) {
      throw new Error(`Failed to remove card from registry: ${error.message}`);
    }
  }

  /**
   * Get registry entries
   */
  static async getRegistryEntries(registryId) {
    const query = `
      SELECT * FROM registry_entries 
      WHERE registry_id = ? 
      ORDER BY added_at DESC
    `;

    try {
      const [rows] = await db.query(query, [registryId]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch registry entries: ${error.message}`);
    }
  }

  /**
   * Get registry statistics
   */
  static async getRegistryStats(registryId) {
    const query = `
      SELECT 
        COUNT(*) as totalCards,
        SUM(quantity) as totalQuantity,
        COUNT(DISTINCT grade) as gradesRepresented,
        MIN(year) as earliestYear,
        MAX(year) as latestYear
      FROM registry_entries 
      WHERE registry_id = ?
    `;

    try {
      const [rows] = await db.query(query, [registryId]);
      return rows[0];
    } catch (error) {
      throw new Error(`Failed to fetch registry stats: ${error.message}`);
    }
  }

  /**
   * Share registry with user
   * Task 1264: Implement registry sharing
   */
  static async shareRegistry(registryId, sharedWithUserId, accessLevel = 'view') {
    const shareId = uuidv4();
    const query = `
      INSERT INTO registry_shares (
        id, registry_id, shared_with_user_id, access_level, created_at
      ) VALUES (?, ?, ?, ?, ?)
    `;

    const values = [shareId, registryId, sharedWithUserId, accessLevel, new Date()];

    try {
      await db.query(query, values);
      return { id: shareId, registryId, sharedWithUserId, accessLevel };
    } catch (error) {
      throw new Error(`Failed to share registry: ${error.message}`);
    }
  }

  /**
   * Get shared registries for user
   */
  static async getSharedRegistries(userId) {
    const query = `
      SELECT cr.*, rs.access_level, u.username as owner_name
      FROM registry_shares rs
      JOIN custom_registries cr ON rs.registry_id = cr.id
      JOIN users u ON cr.user_id = u.id
      WHERE rs.shared_with_user_id = ?
      ORDER BY rs.created_at DESC
    `;

    try {
      const [rows] = await db.query(query, [userId]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch shared registries: ${error.message}`);
    }
  }

  /**
   * Revoke registry share
   */
  static async revokeShare(shareId) {
    const query = `DELETE FROM registry_shares WHERE id = ?`;

    try {
      await db.query(query, [shareId]);
      return true;
    } catch (error) {
      throw new Error(`Failed to revoke share: ${error.message}`);
    }
  }

  /**
   * Get registry shares
   */
  static async getRegistryShares(registryId) {
    const query = `
      SELECT rs.*, u.username, u.email
      FROM registry_shares rs
      JOIN users u ON rs.shared_with_user_id = u.id
      WHERE rs.registry_id = ?
      ORDER BY rs.created_at DESC
    `;

    try {
      const [rows] = await db.query(query, [registryId]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch registry shares: ${error.message}`);
    }
  }

  /**
   * Create public registry link
   */
  static async createPublicLink(registryId) {
    const linkId = uuidv4();
    const query = `
      INSERT INTO registry_public_links (
        id, registry_id, created_at, expires_at
      ) VALUES (?, ?, ?, DATE_ADD(?, INTERVAL 1 YEAR))
    `;

    const now = new Date();
    const values = [linkId, registryId, now, now];

    try {
      await db.query(query, values);
      return { id: linkId, registryId, url: `/registry/public/${linkId}` };
    } catch (error) {
      throw new Error(`Failed to create public link: ${error.message}`);
    }
  }

  /**
   * Get registry by public link
   */
  static async getRegistryByPublicLink(linkId) {
    const query = `
      SELECT cr.* FROM custom_registries cr
      JOIN registry_public_links rpl ON cr.id = rpl.registry_id
      WHERE rpl.id = ? AND rpl.expires_at > NOW()
    `;

    try {
      const [rows] = await db.query(query, [linkId]);
      return rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to fetch registry by public link: ${error.message}`);
    }
  }

  /**
   * Duplicate registry
   */
  static async duplicateRegistry(registryId, userId) {
    const originalRegistry = await this.getRegistry(registryId);
    if (!originalRegistry) {
      throw new Error('Registry not found');
    }

    const newRegistry = await this.createRegistry(userId, {
      name: `${originalRegistry.name} (Copy)`,
      description: originalRegistry.description,
      sport: originalRegistry.sport,
      setName: originalRegistry.set_name,
      yearStart: originalRegistry.year_start,
      yearEnd: originalRegistry.year_end,
      isPublic: false
    });

    const entries = await this.getRegistryEntries(registryId);
    for (const entry of entries) {
      await this.addCardToRegistry(newRegistry.id, {
        cardId: entry.card_id,
        playerName: entry.player_name,
        cardNumber: entry.card_number,
        year: entry.year,
        setName: entry.set_name,
        grade: entry.grade,
        quantity: entry.quantity,
        notes: entry.notes
      });
    }

    return newRegistry;
  }
}

module.exports = CustomRegistryService;
