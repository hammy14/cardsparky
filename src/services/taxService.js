/**
 * Tax Service
 * Task 1214: Tax reporting and calculations
 */

import mysql from 'mysql2/promise';

class TaxService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Generate tax report for year
   */
  async generateTaxReport(sellerId, taxYear) {
    try {
      const connection = await this.pool.getConnection();

      const startDate = `${taxYear}-01-01`;
      const endDate = `${taxYear}-12-31`;

      // Get all sales for the year
      const [sales] = await connection.query(
        `SELECT * FROM portfolio_sales 
         WHERE seller_id = ? AND sale_date BETWEEN ? AND ?
         ORDER BY sale_date ASC`,
        [sellerId, startDate, endDate]
      );

      // Categorize gains
      let shortTermGains = 0;
      let longTermGains = 0;
      let totalGains = 0;
      let totalLosses = 0;

      sales.forEach(sale => {
        const holdingDays = Math.floor((new Date(sale.sale_date) - new Date(sale.purchase_date)) / (1000 * 60 * 60 * 24));
        
        if (sale.gain_loss > 0) {
          totalGains += sale.gain_loss;
          if (holdingDays < 365) {
            shortTermGains += sale.gain_loss;
          } else {
            longTermGains += sale.gain_loss;
          }
        } else {
          totalLosses += Math.abs(sale.gain_loss);
        }
      });

      // Calculate net gain/loss
      const netGainLoss = totalGains - totalLosses;

      // Get deductions
      const [deductions] = await connection.query(
        `SELECT * FROM tax_deductions 
         WHERE seller_id = ? AND tax_year = ?`,
        [sellerId, taxYear]
      );

      let totalDeductions = 0;
      deductions.forEach(d => {
        totalDeductions += d.amount;
      });

      // Calculate taxable income
      const taxableIncome = Math.max(0, netGainLoss - totalDeductions);

      connection.release();

      return {
        taxYear,
        sellerId,
        sales: sales.length,
        shortTermGains,
        longTermGains,
        totalGains,
        totalLosses,
        netGainLoss,
        deductions: deductions,
        totalDeductions,
        taxableIncome,
        estimatedTax: this.calculateEstimatedTax(taxableIncome)
      };
    } catch (error) {
      console.error('Error generating tax report:', error);
      throw error;
    }
  }

  /**
   * Calculate estimated tax
   */
  calculateEstimatedTax(taxableIncome) {
    // 2024 tax brackets (simplified)
    const brackets = [
      { min: 0, max: 11600, rate: 0.10 },
      { min: 11600, max: 47150, rate: 0.12 },
      { min: 47150, max: 100525, rate: 0.22 },
      { min: 100525, max: 191950, rate: 0.24 },
      { min: 191950, max: 243725, rate: 0.32 },
      { min: 243725, max: 609350, rate: 0.35 },
      { min: 609350, max: Infinity, rate: 0.37 }
    ];

    let tax = 0;
    let previousMax = 0;

    for (const bracket of brackets) {
      if (taxableIncome <= bracket.min) break;
      
      const taxableInBracket = Math.min(taxableIncome, bracket.max) - bracket.min;
      tax += taxableInBracket * bracket.rate;
    }

    return tax;
  }

  /**
   * Add tax deduction
   */
  async addDeduction(sellerId, taxYear, category, amount, description) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `INSERT INTO tax_deductions (seller_id, tax_year, category, amount, description)
         VALUES (?, ?, ?, ?, ?)`,
        [sellerId, taxYear, category, amount, description]
      );

      connection.release();

      return {
        deductionId: result.insertId,
        category,
        amount,
        description
      };
    } catch (error) {
      console.error('Error adding deduction:', error);
      throw error;
    }
  }

  /**
   * Get deductions for year
   */
  async getDeductions(sellerId, taxYear) {
    try {
      const connection = await this.pool.getConnection();

      const [deductions] = await connection.query(
        `SELECT * FROM tax_deductions 
         WHERE seller_id = ? AND tax_year = ?
         ORDER BY category ASC`,
        [sellerId, taxYear]
      );

      connection.release();

      return deductions;
    } catch (error) {
      console.error('Error fetching deductions:', error);
      throw error;
    }
  }

  /**
   * Export to tax software format (CSV)
   */
  async exportToCSV(sellerId, taxYear) {
    try {
      const report = await this.generateTaxReport(sellerId, taxYear);

      let csv = 'Tax Report Export\n';
      csv += `Tax Year,${taxYear}\n`;
      csv += `Seller ID,${sellerId}\n\n`;
      csv += 'Summary\n';
      csv += `Total Sales,${report.sales}\n`;
      csv += `Short-Term Gains,$${report.shortTermGains.toFixed(2)}\n`;
      csv += `Long-Term Gains,$${report.longTermGains.toFixed(2)}\n`;
      csv += `Total Gains,$${report.totalGains.toFixed(2)}\n`;
      csv += `Total Losses,$${report.totalLosses.toFixed(2)}\n`;
      csv += `Net Gain/Loss,$${report.netGainLoss.toFixed(2)}\n`;
      csv += `Total Deductions,$${report.totalDeductions.toFixed(2)}\n`;
      csv += `Taxable Income,$${report.taxableIncome.toFixed(2)}\n`;
      csv += `Estimated Tax,$${report.estimatedTax.toFixed(2)}\n\n`;

      csv += 'Deductions\n';
      csv += 'Category,Amount,Description\n';
      report.deductions.forEach(d => {
        csv += `${d.category},$${d.amount.toFixed(2)},"${d.description}"\n`;
      });

      return csv;
    } catch (error) {
      console.error('Error exporting to CSV:', error);
      throw error;
    }
  }

  /**
   * Get quarterly estimated tax
   */
  async getQuarterlyEstimatedTax(sellerId, taxYear) {
    try {
      const connection = await this.pool.getConnection();

      const quarters = [];

      for (let q = 1; q <= 4; q++) {
        const startMonth = (q - 1) * 3 + 1;
        const endMonth = q * 3;

        const [sales] = await connection.query(
          `SELECT SUM(gain_loss) as total_gain_loss FROM portfolio_sales 
           WHERE seller_id = ? AND YEAR(sale_date) = ? 
           AND MONTH(sale_date) BETWEEN ? AND ?`,
          [sellerId, taxYear, startMonth, endMonth]
        );

        const quarterlyGainLoss = sales[0].total_gain_loss || 0;
        const estimatedTax = this.calculateEstimatedTax(quarterlyGainLoss);

        quarters.push({
          quarter: q,
          startMonth,
          endMonth,
          gainLoss: quarterlyGainLoss,
          estimatedTax
        });
      }

      connection.release();

      return quarters;
    } catch (error) {
      console.error('Error calculating quarterly estimated tax:', error);
      throw error;
    }
  }
}

export default TaxService;
