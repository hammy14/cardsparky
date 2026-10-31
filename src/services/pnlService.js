/**
 * P&L Service
 * Task 1211: Profit and Loss tracking and calculations
 */

import mysql from 'mysql2/promise';

class PnLService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Get P&L summary for seller
   */
  async getPnLSummary(sellerId, startDate = null, endDate = null) {
    try {
      const connection = await this.pool.getConnection();

      let dateFilter = '';
      const params = [sellerId];

      if (startDate && endDate) {
        dateFilter = ` AND sale_date BETWEEN ? AND ?`;
        params.push(startDate, endDate);
      }

      // Get realized P&L
      const [realizedPnL] = await connection.query(
        `SELECT 
          SUM(gain_loss) as total_gain_loss,
          COUNT(*) as total_sales,
          SUM(CASE WHEN gain_loss > 0 THEN 1 ELSE 0 END) as winning_sales,
          SUM(CASE WHEN gain_loss < 0 THEN 1 ELSE 0 END) as losing_sales,
          AVG(gain_loss) as avg_gain_loss,
          MAX(gain_loss) as max_gain,
          MIN(gain_loss) as max_loss
         FROM portfolio_sales 
         WHERE seller_id = ?${dateFilter}`,
        params
      );

      // Get unrealized P&L
      const [unrealizedPnL] = await connection.query(
        `SELECT 
          SUM(current_value - purchase_price) as total_unrealized,
          COUNT(*) as total_cards,
          SUM(CASE WHEN current_value > purchase_price THEN 1 ELSE 0 END) as winning_cards,
          SUM(CASE WHEN current_value < purchase_price THEN 1 ELSE 0 END) as losing_cards,
          AVG(current_value - purchase_price) as avg_unrealized
         FROM portfolio_cards 
         WHERE seller_id = ? AND status = 'active'`,
        [sellerId]
      );

      // Get total invested
      const [invested] = await connection.query(
        `SELECT SUM(purchase_price) as total_invested FROM portfolio_cards WHERE seller_id = ?`,
        [sellerId]
      );

      // Get current portfolio value
      const [currentValue] = await connection.query(
        `SELECT SUM(current_value) as total_value FROM portfolio_cards WHERE seller_id = ? AND status = 'active'`,
        [sellerId]
      );

      connection.release();

      const totalRealizedGainLoss = realizedPnL[0].total_gain_loss || 0;
      const totalUnrealizedGainLoss = unrealizedPnL[0].total_unrealized || 0;
      const totalInvested = invested[0].total_invested || 0;
      const totalCurrentValue = currentValue[0].total_value || 0;

      return {
        realized: {
          totalGainLoss: totalRealizedGainLoss,
          totalSales: realizedPnL[0].total_sales || 0,
          winningSales: realizedPnL[0].winning_sales || 0,
          losingSales: realizedPnL[0].losing_sales || 0,
          avgGainLoss: realizedPnL[0].avg_gain_loss || 0,
          maxGain: realizedPnL[0].max_gain || 0,
          maxLoss: realizedPnL[0].max_loss || 0,
          winRate: realizedPnL[0].total_sales > 0 
            ? ((realizedPnL[0].winning_sales / realizedPnL[0].total_sales) * 100).toFixed(1)
            : 0
        },
        unrealized: {
          totalGainLoss: totalUnrealizedGainLoss,
          totalCards: unrealizedPnL[0].total_cards || 0,
          winningCards: unrealizedPnL[0].winning_cards || 0,
          losingCards: unrealizedPnL[0].losing_cards || 0,
          avgGainLoss: unrealizedPnL[0].avg_unrealized || 0,
          winRate: unrealizedPnL[0].total_cards > 0
            ? ((unrealizedPnL[0].winning_cards / unrealizedPnL[0].total_cards) * 100).toFixed(1)
            : 0
        },
        combined: {
          totalGainLoss: totalRealizedGainLoss + totalUnrealizedGainLoss,
          totalInvested,
          totalCurrentValue,
          roi: totalInvested > 0 
            ? (((totalRealizedGainLoss + totalUnrealizedGainLoss) / totalInvested) * 100).toFixed(2)
            : 0
        }
      };
    } catch (error) {
      console.error('Error fetching P&L summary:', error);
      throw error;
    }
  }

  /**
   * Get P&L by time period
   */
  async getPnLByPeriod(sellerId, period = 'monthly') {
    try {
      const connection = await this.pool.getConnection();

      let groupBy = 'YEAR(sale_date), MONTH(sale_date)';
      let dateFormat = '%Y-%m';

      if (period === 'weekly') {
        groupBy = 'YEAR(sale_date), WEEK(sale_date)';
        dateFormat = '%Y-W%v';
      } else if (period === 'daily') {
        groupBy = 'DATE(sale_date)';
        dateFormat = '%Y-%m-%d';
      } else if (period === 'yearly') {
        groupBy = 'YEAR(sale_date)';
        dateFormat = '%Y';
      }

      const [pnlByPeriod] = await connection.query(
        `SELECT 
          DATE_FORMAT(sale_date, '${dateFormat}') as period,
          COUNT(*) as sales_count,
          SUM(gain_loss) as total_gain_loss,
          AVG(gain_loss) as avg_gain_loss,
          SUM(CASE WHEN gain_loss > 0 THEN 1 ELSE 0 END) as winning_sales,
          SUM(CASE WHEN gain_loss < 0 THEN 1 ELSE 0 END) as losing_sales
         FROM portfolio_sales 
         WHERE seller_id = ?
         GROUP BY ${groupBy}
         ORDER BY sale_date DESC`,
        [sellerId]
      );

      connection.release();

      return pnlByPeriod;
    } catch (error) {
      console.error('Error fetching P&L by period:', error);
      throw error;
    }
  }

  /**
   * Get P&L by card type/player
   */
  async getPnLByPlayer(sellerId, limit = 20) {
    try {
      const connection = await this.pool.getConnection();

      const [pnlByPlayer] = await connection.query(
        `SELECT 
          player_name,
          COUNT(*) as sales_count,
          SUM(gain_loss) as total_gain_loss,
          AVG(gain_loss) as avg_gain_loss,
          SUM(CASE WHEN gain_loss > 0 THEN 1 ELSE 0 END) as winning_sales,
          SUM(CASE WHEN gain_loss < 0 THEN 1 ELSE 0 END) as losing_sales
         FROM portfolio_sales 
         WHERE seller_id = ?
         GROUP BY player_name
         ORDER BY total_gain_loss DESC
         LIMIT ?`,
        [sellerId, limit]
      );

      connection.release();

      return pnlByPlayer;
    } catch (error) {
      console.error('Error fetching P&L by player:', error);
      throw error;
    }
  }

  /**
   * Get P&L by card year
   */
  async getPnLByYear(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [pnlByYear] = await connection.query(
        `SELECT 
          card_year,
          COUNT(*) as sales_count,
          SUM(gain_loss) as total_gain_loss,
          AVG(gain_loss) as avg_gain_loss,
          SUM(CASE WHEN gain_loss > 0 THEN 1 ELSE 0 END) as winning_sales,
          SUM(CASE WHEN gain_loss < 0 THEN 1 ELSE 0 END) as losing_sales
         FROM portfolio_sales 
         WHERE seller_id = ?
         GROUP BY card_year
         ORDER BY card_year DESC`,
        [sellerId]
      );

      connection.release();

      return pnlByYear;
    } catch (error) {
      console.error('Error fetching P&L by year:', error);
      throw error;
    }
  }

  /**
   * Get P&L by grade
   */
  async getPnLByGrade(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [pnlByGrade] = await connection.query(
        `SELECT 
          grade,
          COUNT(*) as sales_count,
          SUM(gain_loss) as total_gain_loss,
          AVG(gain_loss) as avg_gain_loss,
          SUM(CASE WHEN gain_loss > 0 THEN 1 ELSE 0 END) as winning_sales,
          SUM(CASE WHEN gain_loss < 0 THEN 1 ELSE 0 END) as losing_sales
         FROM portfolio_sales 
         WHERE seller_id = ?
         GROUP BY grade
         ORDER BY grade DESC`,
        [sellerId]
      );

      connection.release();

      return pnlByGrade;
    } catch (error) {
      console.error('Error fetching P&L by grade:', error);
      throw error;
    }
  }

  /**
   * Get holding period analysis
   */
  async getHoldingPeriodAnalysis(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [analysis] = await connection.query(
        `SELECT 
          CASE 
            WHEN DATEDIFF(sale_date, purchase_date) < 30 THEN 'Less than 1 month'
            WHEN DATEDIFF(sale_date, purchase_date) < 90 THEN '1-3 months'
            WHEN DATEDIFF(sale_date, purchase_date) < 180 THEN '3-6 months'
            WHEN DATEDIFF(sale_date, purchase_date) < 365 THEN '6-12 months'
            ELSE 'Over 1 year'
          END as holding_period,
          COUNT(*) as sales_count,
          SUM(gain_loss) as total_gain_loss,
          AVG(gain_loss) as avg_gain_loss,
          AVG(DATEDIFF(sale_date, purchase_date)) as avg_days
         FROM portfolio_sales 
         WHERE seller_id = ?
         GROUP BY holding_period
         ORDER BY avg_days ASC`,
        [sellerId]
      );

      connection.release();

      return analysis;
    } catch (error) {
      console.error('Error fetching holding period analysis:', error);
      throw error;
    }
  }

  /**
   * Get best and worst performing cards
   */
  async getPerformanceExtremes(sellerId, limit = 10) {
    try {
      const connection = await this.pool.getConnection();

      // Best performers
      const [bestPerformers] = await connection.query(
        `SELECT 
          card_name, player_name, card_year, grade,
          purchase_price, sale_price, gain_loss,
          (gain_loss / purchase_price * 100) as roi_percent,
          DATEDIFF(sale_date, purchase_date) as holding_days
         FROM portfolio_sales 
         WHERE seller_id = ?
         ORDER BY gain_loss DESC
         LIMIT ?`,
        [sellerId, limit]
      );

      // Worst performers
      const [worstPerformers] = await connection.query(
        `SELECT 
          card_name, player_name, card_year, grade,
          purchase_price, sale_price, gain_loss,
          (gain_loss / purchase_price * 100) as roi_percent,
          DATEDIFF(sale_date, purchase_date) as holding_days
         FROM portfolio_sales 
         WHERE seller_id = ?
         ORDER BY gain_loss ASC
         LIMIT ?`,
        [sellerId, limit]
      );

      connection.release();

      return {
        bestPerformers,
        worstPerformers
      };
    } catch (error) {
      console.error('Error fetching performance extremes:', error);
      throw error;
    }
  }

  /**
   * Calculate tax implications
   */
  async calculateTaxImplications(sellerId, taxYear) {
    try {
      const connection = await this.pool.getConnection();

      const startDate = `${taxYear}-01-01`;
      const endDate = `${taxYear}-12-31`;

      // Short-term gains (held < 1 year)
      const [shortTermGains] = await connection.query(
        `SELECT 
          SUM(gain_loss) as total,
          COUNT(*) as count
         FROM portfolio_sales 
         WHERE seller_id = ? 
         AND sale_date BETWEEN ? AND ?
         AND DATEDIFF(sale_date, purchase_date) < 365`,
        [sellerId, startDate, endDate]
      );

      // Long-term gains (held >= 1 year)
      const [longTermGains] = await connection.query(
        `SELECT 
          SUM(gain_loss) as total,
          COUNT(*) as count
         FROM portfolio_sales 
         WHERE seller_id = ? 
         AND sale_date BETWEEN ? AND ?
         AND DATEDIFF(sale_date, purchase_date) >= 365`,
        [sellerId, startDate, endDate]
      );

      connection.release();

      return {
        taxYear,
        shortTermGains: {
          total: shortTermGains[0].total || 0,
          count: shortTermGains[0].count || 0
        },
        longTermGains: {
          total: longTermGains[0].total || 0,
          count: longTermGains[0].count || 0
        },
        totalGains: (shortTermGains[0].total || 0) + (longTermGains[0].total || 0)
      };
    } catch (error) {
      console.error('Error calculating tax implications:', error);
      throw error;
    }
  }
}

export default PnLService;
