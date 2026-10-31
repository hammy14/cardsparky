/**
 * Export Service
 * Task 1217: Data export functionality
 */

import mysql from 'mysql2/promise';

class ExportService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Export portfolio to CSV
   */
  async exportPortfolioCSV(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [cards] = await connection.query(
        `SELECT * FROM portfolio_cards WHERE seller_id = ? AND status = 'active'`,
        [sellerId]
      );

      connection.release();

      let csv = 'Card Name,Player Name,Year,Grade,Purchase Price,Current Value,Gain/Loss,Gain/Loss %\n';
      
      cards.forEach(card => {
        const gainLoss = card.current_value - card.purchase_price;
        const gainLossPercent = (gainLoss / card.purchase_price * 100).toFixed(2);
        csv += `"${card.card_name}","${card.player_name}",${card.card_year},${card.grade},$${card.purchase_price.toFixed(2)},$${card.current_value.toFixed(2)},$${gainLoss.toFixed(2)},${gainLossPercent}%\n`;
      });

      return csv;
    } catch (error) {
      console.error('Error exporting portfolio:', error);
      throw error;
    }
  }

  /**
   * Export sales history to CSV
   */
  async exportSalesCSV(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [sales] = await connection.query(
        `SELECT * FROM portfolio_sales WHERE seller_id = ? ORDER BY sale_date DESC`,
        [sellerId]
      );

      connection.release();

      let csv = 'Card Name,Player Name,Year,Grade,Purchase Price,Sale Price,Gain/Loss,Gain/Loss %,Holding Days,Sale Date\n';
      
      sales.forEach(sale => {
        const holdingDays = Math.floor((new Date(sale.sale_date) - new Date(sale.purchase_date)) / (1000 * 60 * 60 * 24));
        const gainLossPercent = (sale.gain_loss / sale.purchase_price * 100).toFixed(2);
        csv += `"${sale.card_name}","${sale.player_name}",${sale.card_year},${sale.grade},$${sale.purchase_price.toFixed(2)},$${sale.sale_price.toFixed(2)},$${sale.gain_loss.toFixed(2)},${gainLossPercent}%,${holdingDays},${sale.sale_date}\n`;
      });

      return csv;
    } catch (error) {
      console.error('Error exporting sales:', error);
      throw error;
    }
  }

  /**
   * Export to JSON
   */
  async exportPortfolioJSON(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [cards] = await connection.query(
        `SELECT * FROM portfolio_cards WHERE seller_id = ? AND status = 'active'`,
        [sellerId]
      );

      const [sales] = await connection.query(
        `SELECT * FROM portfolio_sales WHERE seller_id = ?`,
        [sellerId]
      );

      connection.release();

      return JSON.stringify({
        exportDate: new Date().toISOString(),
        sellerId,
        portfolio: {
          activeCards: cards,
          salesHistory: sales
        }
      }, null, 2);
    } catch (error) {
      console.error('Error exporting to JSON:', error);
      throw error;
    }
  }

  /**
   * Schedule export
   */
  async scheduleExport(sellerId, exportConfig) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `INSERT INTO scheduled_exports (seller_id, export_type, frequency, email, is_active)
         VALUES (?, ?, ?, ?, 1)`,
        [sellerId, exportConfig.type, exportConfig.frequency, exportConfig.email]
      );

      connection.release();

      return {
        exportId: result.insertId,
        ...exportConfig
      };
    } catch (error) {
      console.error('Error scheduling export:', error);
      throw error;
    }
  }

  /**
   * Get scheduled exports
   */
  async getScheduledExports(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [exports] = await connection.query(
        `SELECT * FROM scheduled_exports WHERE seller_id = ? ORDER BY created_at DESC`,
        [sellerId]
      );

      connection.release();

      return exports;
    } catch (error) {
      console.error('Error fetching scheduled exports:', error);
      throw error;
    }
  }
}

export default ExportService;
