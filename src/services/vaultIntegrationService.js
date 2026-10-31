/**
 * Vault Integration Service
 * Handles vault/storage partnerships with PSA Vault and Fanatics Collect
 * Tasks: 1294-1297
 */

const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class VaultIntegrationService {
  /**
   * Create vault account
   * Task 1294-1295: Integrate with PSA Vault and Fanatics Collect vault
   */
  static async createVaultAccount(userId, vaultData) {
    const accountId = uuidv4();
    const createdAt = new Date();

    const query = `
      INSERT INTO vault_accounts (
        id, user_id, vault_provider, account_number, account_holder,
        total_value, card_count, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      accountId,
      userId,
      vaultData.vaultProvider,
      vaultData.accountNumber,
      vaultData.accountHolder,
      0,
      0,
      'active',
      createdAt,
      createdAt
    ];

    try {
      await db.query(query, values);
      return { id: accountId, userId, ...vaultData, totalValue: 0, cardCount: 0 };
    } catch (error) {
      throw new Error(`Failed to create vault account: ${error.message}`);
    }
  }

  /**
   * Get vault account
   */
  static async getVaultAccount(accountId) {
    const query = `SELECT * FROM vault_accounts WHERE id = ?`;

    try {
      const [rows] = await db.query(query, [accountId]);
      return rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to fetch vault account: ${error.message}`);
    }
  }

  /**
   * Get user vault accounts
   */
  static async getUserVaultAccounts(userId) {
    const query = `
      SELECT * FROM vault_accounts 
      WHERE user_id = ?
      ORDER BY created_at DESC
    `;

    try {
      const [rows] = await db.query(query, [userId]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch user vault accounts: ${error.message}`);
    }
  }

  /**
   * Add card to vault
   */
  static async addCardToVault(accountId, cardData) {
    const cardId = uuidv4();
    const query = `
      INSERT INTO vault_cards (
        id, account_id, card_number, player_name, year, set_name,
        grade, estimated_value, added_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      cardId,
      accountId,
      cardData.cardNumber,
      cardData.playerName,
      cardData.year,
      cardData.setName,
      cardData.grade || null,
      cardData.estimatedValue || 0,
      new Date()
    ];

    try {
      await db.query(query, values);
      
      // Update vault totals
      await db.query(
        'UPDATE vault_accounts SET card_count = card_count + 1, total_value = total_value + ? WHERE id = ?',
        [cardData.estimatedValue || 0, accountId]
      );

      return { id: cardId, accountId, ...cardData };
    } catch (error) {
      throw new Error(`Failed to add card to vault: ${error.message}`);
    }
  }

  /**
   * Get vault cards
   */
  static async getVaultCards(accountId, limit = 100, offset = 0) {
    const query = `
      SELECT * FROM vault_cards 
      WHERE account_id = ?
      ORDER BY added_at DESC
      LIMIT ? OFFSET ?
    `;

    try {
      const [rows] = await db.query(query, [accountId, limit, offset]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch vault cards: ${error.message}`);
    }
  }

  /**
   * Build vault value tracking
   * Task 1296: Build vault value tracking
   */
  static async getVaultValueHistory(accountId, days = 30) {
    const query = `
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as cards_added,
        SUM(estimated_value) as daily_value,
        (SELECT SUM(estimated_value) FROM vault_cards WHERE account_id = ? AND DATE(added_at) <= DATE(created_at)) as cumulative_value
      FROM vault_cards
      WHERE account_id = ? AND created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `;

    try {
      const [rows] = await db.query(query, [accountId, accountId, days]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch vault value history: ${error.message}`);
    }
  }

  /**
   * Get vault statistics
   */
  static async getVaultStats(accountId) {
    const query = `
      SELECT 
        COUNT(*) as total_cards,
        SUM(estimated_value) as total_value,
        AVG(estimated_value) as avg_card_value,
        MAX(estimated_value) as highest_value_card,
        COUNT(DISTINCT year) as years_represented,
        COUNT(DISTINCT set_name) as sets_represented
      FROM vault_cards
      WHERE account_id = ?
    `;

    try {
      const [rows] = await db.query(query, [accountId]);
      return rows[0];
    } catch (error) {
      throw new Error(`Failed to fetch vault stats: ${error.message}`);
    }
  }

  /**
   * Implement Send to Vault workflow
   * Task 1297: Implement Send to Vault workflow
   */
  static async createSendToVaultRequest(userId, requestData) {
    const requestId = uuidv4();
    const createdAt = new Date();

    const query = `
      INSERT INTO send_to_vault_requests (
        id, user_id, vault_account_id, card_ids, total_value, status,
        shipping_address, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      requestId,
      userId,
      requestData.vaultAccountId,
      JSON.stringify(requestData.cardIds),
      requestData.totalValue,
      'pending',
      requestData.shippingAddress || null,
      createdAt,
      createdAt
    ];

    try {
      await db.query(query, values);
      return { id: requestId, userId, ...requestData, status: 'pending' };
    } catch (error) {
      throw new Error(`Failed to create send to vault request: ${error.message}`);
    }
  }

  /**
   * Get send to vault request
   */
  static async getSendToVaultRequest(requestId) {
    const query = `SELECT * FROM send_to_vault_requests WHERE id = ?`;

    try {
      const [rows] = await db.query(query, [requestId]);
      if (rows[0]) {
        rows[0].card_ids = JSON.parse(rows[0].card_ids);
      }
      return rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to fetch send to vault request: ${error.message}`);
    }
  }

  /**
   * Get user send to vault requests
   */
  static async getUserSendToVaultRequests(userId) {
    const query = `
      SELECT * FROM send_to_vault_requests 
      WHERE user_id = ?
      ORDER BY created_at DESC
    `;

    try {
      const [rows] = await db.query(query, [userId]);
      return rows.map(row => ({
        ...row,
        card_ids: JSON.parse(row.card_ids)
      }));
    } catch (error) {
      throw new Error(`Failed to fetch user send to vault requests: ${error.message}`);
    }
  }

  /**
   * Update send to vault request status
   */
  static async updateSendToVaultStatus(requestId, status, trackingNumber = null) {
    const query = `
      UPDATE send_to_vault_requests 
      SET status = ?, tracking_number = ?, updated_at = ?
      WHERE id = ?
    `;

    try {
      await db.query(query, [status, trackingNumber, new Date(), requestId]);
      return this.getSendToVaultRequest(requestId);
    } catch (error) {
      throw new Error(`Failed to update send to vault status: ${error.message}`);
    }
  }

  /**
   * Remove card from vault
   */
  static async removeCardFromVault(cardId) {
    const card = await this.getVaultCard(cardId);
    if (!card) {
      throw new Error('Card not found');
    }

    const query = `DELETE FROM vault_cards WHERE id = ?`;

    try {
      await db.query(query, [cardId]);
      
      // Update vault totals
      await db.query(
        'UPDATE vault_accounts SET card_count = card_count - 1, total_value = total_value - ? WHERE id = ?',
        [card.estimated_value, card.account_id]
      );

      return true;
    } catch (error) {
      throw new Error(`Failed to remove card from vault: ${error.message}`);
    }
  }

  /**
   * Get vault card
   */
  static async getVaultCard(cardId) {
    const query = `SELECT * FROM vault_cards WHERE id = ?`;

    try {
      const [rows] = await db.query(query, [cardId]);
      return rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to fetch vault card: ${error.message}`);
    }
  }

  /**
   * Get vault providers
   */
  static async getVaultProviders() {
    const query = `
      SELECT DISTINCT vault_provider FROM vault_accounts
      ORDER BY vault_provider
    `;

    try {
      const [rows] = await db.query(query);
      return rows.map(row => row.vault_provider);
    } catch (error) {
      throw new Error(`Failed to fetch vault providers: ${error.message}`);
    }
  }

  /**
   * Get total vault value across all accounts
   */
  static async getTotalVaultValue(userId) {
    const query = `
      SELECT SUM(total_value) as total_value
      FROM vault_accounts
      WHERE user_id = ?
    `;

    try {
      const [rows] = await db.query(query, [userId]);
      return rows[0].total_value || 0;
    } catch (error) {
      throw new Error(`Failed to fetch total vault value: ${error.message}`);
    }
  }
}

module.exports = VaultIntegrationService;
