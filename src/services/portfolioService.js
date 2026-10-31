/**
 * Portfolio Service
 * Task 1211: Portfolio management and tracking
 */

import mysql from 'mysql2/promise';

class PortfolioService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Get seller's portfolio overview
   */
  async getPortfolioOverview(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      // Get total cards in portfolio
      const [totalCards] = await connection.query(
        `SELECT COUNT(*) as total FROM portfolio_cards WHERE seller_id = ? AND status = 'active'`,
        [sellerId]
      );

      // Get total portfolio value
      const [totalValue] = await connection.query(
        `SELECT SUM(current_value) as total_value FROM portfolio_cards WHERE seller_id = ? AND status = 'active'`,
        [sellerId]
      );

      // Get total cost basis
      const [costBasis] = await connection.query(
        `SELECT SUM(purchase_price) as total_cost FROM portfolio_cards WHERE seller_id = ? AND status = 'active'`,
        [sellerId]
      );

      // Get unrealized gains/losses
      const totalPortfolioValue = totalValue[0].total_value || 0;
      const totalCost = costBasis[0].total_cost || 0;
      const unrealizedGainLoss = totalPortfolioValue - totalCost;
      const unrealizedGainLossPercent = totalCost > 0 ? ((unrealizedGainLoss / totalCost) * 100).toFixed(2) : 0;

      // Get top performers
      const [topPerformers] = await connection.query(
        `SELECT card_name, player_name, current_value, purchase_price, 
                (current_value - purchase_price) as gain_loss,
                ((current_value - purchase_price) / purchase_price * 100) as gain_loss_percent
         FROM portfolio_cards 
         WHERE seller_id = ? AND status = 'active'
         ORDER BY gain_loss DESC
         LIMIT 5`,
        [sellerId]
      );

      // Get worst performers
      const [worstPerformers] = await connection.query(
        `SELECT card_name, player_name, current_value, purchase_price, 
                (current_value - purchase_price) as gain_loss,
                ((current_value - purchase_price) / purchase_price * 100) as gain_loss_percent
         FROM portfolio_cards 
         WHERE seller_id = ? AND status = 'active'
         ORDER BY gain_loss ASC
         LIMIT 5`,
        [sellerId]
      );

      connection.release();

      return {
        sellerId,
        totalCards: totalCards[0].total,
        totalValue: totalPortfolioValue,
        totalCost,
        unrealizedGainLoss,
        unrealizedGainLossPercent,
        topPerformers,
        worstPerformers
      };
    } catch (error) {
      console.error('Error fetching portfolio overview:', error);
      throw error;
    }
  }

  /**
   * Get portfolio cards with pagination
   */
  async getPortfolioCards(sellerId, page = 1, limit = 20, filters = {}) {
    try {
      const connection = await this.pool.getConnection();
      const offset = (page - 1) * limit;

      let query = `SELECT * FROM portfolio_cards WHERE seller_id = ? AND status = 'active'`;
      const params = [sellerId];

      // Apply filters
      if (filters.playerName) {
        query += ` AND player_name LIKE ?`;
        params.push(`%${filters.playerName}%`);
      }

      if (filters.cardName) {
        query += ` AND card_name LIKE ?`;
        params.push(`%${filters.cardName}%`);
      }

      if (filters.gradeMin) {
        query += ` AND grade >= ?`;
        params.push(filters.gradeMin);
      }

      if (filters.gradeMax) {
        query += ` AND grade <= ?`;
        params.push(filters.gradeMax);
      }

      if (filters.yearMin) {
        query += ` AND card_year >= ?`;
        params.push(filters.yearMin);
      }

      if (filters.yearMax) {
        query += ` AND card_year <= ?`;
        params.push(filters.yearMax);
      }

      // Get total count
      const countQuery = query.replace('SELECT *', 'SELECT COUNT(*) as total');
      const [countResult] = await connection.query(countQuery, params);
      const total = countResult[0].total;

      // Get paginated results
      query += ` ORDER BY current_value DESC LIMIT ? OFFSET ?`;
      params.push(limit, offset);

      const [cards] = await connection.query(query, params);

      connection.release();

      return {
        cards,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      console.error('Error fetching portfolio cards:', error);
      throw error;
    }
  }

  /**
   * Add card to portfolio
   */
  async addCardToPortfolio(sellerId, cardData) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `INSERT INTO portfolio_cards 
         (seller_id, card_name, player_name, card_year, grade, purchase_price, current_value, purchase_date, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active')`,
        [
          sellerId,
          cardData.cardName,
          cardData.playerName,
          cardData.cardYear,
          cardData.grade,
          cardData.purchasePrice,
          cardData.currentValue,
          cardData.purchaseDate || new Date()
        ]
      );

      connection.release();

      return {
        cardId: result.insertId,
        ...cardData,
        status: 'active'
      };
    } catch (error) {
      console.error('Error adding card to portfolio:', error);
      throw error;
    }
  }

  /**
   * Update card in portfolio
   */
  async updatePortfolioCard(cardId, cardData) {
    try {
      const connection = await this.pool.getConnection();

      const updates = [];
      const values = [];

      if (cardData.currentValue !== undefined) {
        updates.push('current_value = ?');
        values.push(cardData.currentValue);
      }

      if (cardData.grade !== undefined) {
        updates.push('grade = ?');
        values.push(cardData.grade);
      }

      if (cardData.notes !== undefined) {
        updates.push('notes = ?');
        values.push(cardData.notes);
      }

      if (updates.length === 0) {
        connection.release();
        return { success: false, message: 'No updates provided' };
      }

      updates.push('updated_at = NOW()');
      values.push(cardId);

      const query = `UPDATE portfolio_cards SET ${updates.join(', ')} WHERE id = ?`;
      const [result] = await connection.query(query, values);

      connection.release();

      return {
        success: result.affectedRows > 0,
        cardId
      };
    } catch (error) {
      console.error('Error updating portfolio card:', error);
      throw error;
    }
  }

  /**
   * Remove card from portfolio
   */
  async removeCardFromPortfolio(cardId, sellPrice = null) {
    try {
      const connection = await this.pool.getConnection();

      // Get card details
      const [cards] = await connection.query(
        `SELECT * FROM portfolio_cards WHERE id = ?`,
        [cardId]
      );

      if (cards.length === 0) {
        connection.release();
        throw new Error('Card not found');
      }

      const card = cards[0];

      // Record sale
      const [saleResult] = await connection.query(
        `INSERT INTO portfolio_sales (card_id, seller_id, purchase_price, sale_price, gain_loss, gain_loss_percent, sale_date)
         VALUES (?, ?, ?, ?, ?, ?, NOW())`,
        [
          cardId,
          card.seller_id,
          card.purchase_price,
          sellPrice || card.current_value,
          (sellPrice || card.current_value) - card.purchase_price,
          (((sellPrice || card.current_value) - card.purchase_price) / card.purchase_price * 100).toFixed(2)
        ]
      );

      // Mark card as sold
      await connection.query(
        `UPDATE portfolio_cards SET status = 'sold', sold_date = NOW() WHERE id = ?`,
        [cardId]
      );

      connection.release();

      return {
        success: true,
        saleId: saleResult.insertId,
        gainLoss: (sellPrice || card.current_value) - card.purchase_price
      };
    } catch (error) {
      console.error('Error removing card from portfolio:', error);
      throw error;
    }
  }

  /**
   * Get portfolio history
   */
  async getPortfolioHistory(sellerId, limit = 50) {
    try {
      const connection = await this.pool.getConnection();

      const [history] = await connection.query(
        `SELECT * FROM portfolio_sales 
         WHERE seller_id = ? 
         ORDER BY sale_date DESC 
         LIMIT ?`,
        [sellerId, limit]
      );

      connection.release();

      return history;
    } catch (error) {
      console.error('Error fetching portfolio history:', error);
      throw error;
    }
  }

  /**
   * Get portfolio statistics
   */
  async getPortfolioStatistics(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      // Total cards ever owned
      const [totalOwned] = await connection.query(
        `SELECT COUNT(*) as total FROM portfolio_cards WHERE seller_id = ?`,
        [sellerId]
      );

      // Cards currently held
      const [currentCards] = await connection.query(
        `SELECT COUNT(*) as total FROM portfolio_cards WHERE seller_id = ? AND status = 'active'`,
        [sellerId]
      );

      // Cards sold
      const [soldCards] = await connection.query(
        `SELECT COUNT(*) as total FROM portfolio_cards WHERE seller_id = ? AND status = 'sold'`,
        [sellerId]
      );

      // Total realized gains
      const [realizedGains] = await connection.query(
        `SELECT SUM(gain_loss) as total FROM portfolio_sales WHERE seller_id = ?`,
        [sellerId]
      );

      // Average holding period
      const [avgHolding] = await connection.query(
        `SELECT AVG(DATEDIFF(sale_date, purchase_date)) as avg_days FROM portfolio_sales WHERE seller_id = ?`,
        [sellerId]
      );

      // Win rate (profitable sales)
      const [winRate] = await connection.query(
        `SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN gain_loss > 0 THEN 1 ELSE 0 END) as wins
         FROM portfolio_sales WHERE seller_id = ?`,
        [sellerId]
      );

      connection.release();

      const totalSales = winRate[0].total || 0;
      const wins = winRate[0].wins || 0;
      const winRatePercent = totalSales > 0 ? ((wins / totalSales) * 100).toFixed(1) : 0;

      return {
        totalOwned: totalOwned[0].total,
        currentCards: currentCards[0].total,
        soldCards: soldCards[0].total,
        totalRealizedGains: realizedGains[0].total || 0,
        averageHoldingDays: Math.round(avgHolding[0].avg_days || 0),
        winRate: winRatePercent,
        totalSales
      };
    } catch (error) {
      console.error('Error fetching portfolio statistics:', error);
      throw error;
    }
  }

  /**
   * Get portfolio by grade distribution
   */
  async getGradeDistribution(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [distribution] = await connection.query(
        `SELECT grade, COUNT(*) as count, SUM(current_value) as total_value
         FROM portfolio_cards 
         WHERE seller_id = ? AND status = 'active'
         GROUP BY grade
         ORDER BY grade DESC`,
        [sellerId]
      );

      connection.release();

      return distribution;
    } catch (error) {
      console.error('Error fetching grade distribution:', error);
      throw error;
    }
  }

  /**
   * Get portfolio by year distribution
   */
  async getYearDistribution(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [distribution] = await connection.query(
        `SELECT card_year, COUNT(*) as count, SUM(current_value) as total_value
         FROM portfolio_cards 
         WHERE seller_id = ? AND status = 'active'
         GROUP BY card_year
         ORDER BY card_year DESC`,
        [sellerId]
      );

      connection.release();

      return distribution;
    } catch (error) {
      console.error('Error fetching year distribution:', error);
      throw error;
    }
  }
}

export default PortfolioService;
