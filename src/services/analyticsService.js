/**
 * Analytics Service
 * Task 1213: Advanced analytics and reporting
 */

import mysql from 'mysql2/promise';

class AnalyticsService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Get seller analytics dashboard
   */
  async getAnalyticsDashboard(sellerId, startDate = null, endDate = null) {
    try {
      const connection = await this.pool.getConnection();

      let dateFilter = '';
      const params = [sellerId];

      if (startDate && endDate) {
        dateFilter = ` AND created_at BETWEEN ? AND ?`;
        params.push(startDate, endDate);
      }

      // Get total listings
      const [totalListings] = await connection.query(
        `SELECT COUNT(*) as total FROM listings WHERE seller_id = ?${dateFilter}`,
        params
      );

      // Get active listings
      const [activeListings] = await connection.query(
        `SELECT COUNT(*) as total FROM listings WHERE seller_id = ? AND status = 'active'`,
        [sellerId]
      );

      // Get total sales
      const [totalSales] = await connection.query(
        `SELECT COUNT(*) as total, SUM(sale_price) as total_revenue FROM sales WHERE seller_id = ?${dateFilter}`,
        params
      );

      // Get average sale price
      const [avgPrice] = await connection.query(
        `SELECT AVG(sale_price) as avg_price FROM sales WHERE seller_id = ?${dateFilter}`,
        params
      );

      // Get conversion rate
      const [conversionData] = await connection.query(
        `SELECT 
          (SELECT COUNT(*) FROM sales WHERE seller_id = ?${dateFilter}) as sales_count,
          (SELECT COUNT(*) FROM listings WHERE seller_id = ?${dateFilter}) as listing_count`,
        [...params, sellerId, ...params.slice(1)]
      );

      const conversionRate = conversionData[0].listing_count > 0
        ? ((conversionData[0].sales_count / conversionData[0].listing_count) * 100).toFixed(2)
        : 0;

      // Get top categories
      const [topCategories] = await connection.query(
        `SELECT category, COUNT(*) as count, SUM(sale_price) as revenue
         FROM sales 
         WHERE seller_id = ?${dateFilter}
         GROUP BY category
         ORDER BY revenue DESC
         LIMIT 5`,
        params
      );

      connection.release();

      return {
        totalListings: totalListings[0].total,
        activeListings: activeListings[0].total,
        totalSales: totalSales[0].total,
        totalRevenue: totalSales[0].total_revenue || 0,
        averageSalePrice: avgPrice[0].avg_price || 0,
        conversionRate,
        topCategories
      };
    } catch (error) {
      console.error('Error fetching analytics dashboard:', error);
      throw error;
    }
  }

  /**
   * Get sales trends
   */
  async getSalesTrends(sellerId, period = 'daily', startDate = null, endDate = null) {
    try {
      const connection = await this.pool.getConnection();

      let groupBy = 'DATE(created_at)';
      let dateFormat = '%Y-%m-%d';

      if (period === 'weekly') {
        groupBy = 'YEAR(created_at), WEEK(created_at)';
        dateFormat = '%Y-W%v';
      } else if (period === 'monthly') {
        groupBy = 'YEAR(created_at), MONTH(created_at)';
        dateFormat = '%Y-%m';
      }

      let dateFilter = '';
      const params = [sellerId];

      if (startDate && endDate) {
        dateFilter = ` AND created_at BETWEEN ? AND ?`;
        params.push(startDate, endDate);
      }

      const [trends] = await connection.query(
        `SELECT 
          DATE_FORMAT(created_at, '${dateFormat}') as period,
          COUNT(*) as sales_count,
          SUM(sale_price) as revenue,
          AVG(sale_price) as avg_price
         FROM sales 
         WHERE seller_id = ?${dateFilter}
         GROUP BY ${groupBy}
         ORDER BY created_at DESC`,
        params
      );

      connection.release();

      return trends;
    } catch (error) {
      console.error('Error fetching sales trends:', error);
      throw error;
    }
  }

  /**
   * Get category performance
   */
  async getCategoryPerformance(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [performance] = await connection.query(
        `SELECT 
          category,
          COUNT(*) as sales_count,
          SUM(sale_price) as total_revenue,
          AVG(sale_price) as avg_price,
          MIN(sale_price) as min_price,
          MAX(sale_price) as max_price
         FROM sales 
         WHERE seller_id = ?
         GROUP BY category
         ORDER BY total_revenue DESC`,
        [sellerId]
      );

      connection.release();

      return performance;
    } catch (error) {
      console.error('Error fetching category performance:', error);
      throw error;
    }
  }

  /**
   * Get seller metrics
   */
  async getSellerMetrics(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      // Get average rating
      const [rating] = await connection.query(
        `SELECT AVG(rating) as avg_rating, COUNT(*) as total_ratings FROM seller_ratings WHERE seller_id = ?`,
        [sellerId]
      );

      // Get response time
      const [responseTime] = await connection.query(
        `SELECT AVG(TIMESTAMPDIFF(HOUR, message_received, message_sent)) as avg_response_hours
         FROM seller_messages WHERE seller_id = ?`,
        [sellerId]
      );

      // Get return rate
      const [returnRate] = await connection.query(
        `SELECT 
          COUNT(*) as total_sales,
          SUM(CASE WHEN is_returned = 1 THEN 1 ELSE 0 END) as returns
         FROM sales WHERE seller_id = ?`,
        [sellerId]
      );

      const returnRatePercent = returnRate[0].total_sales > 0
        ? ((returnRate[0].returns / returnRate[0].total_sales) * 100).toFixed(2)
        : 0;

      connection.release();

      return {
        averageRating: rating[0].avg_rating || 0,
        totalRatings: rating[0].total_ratings || 0,
        averageResponseHours: Math.round(responseTime[0].avg_response_hours || 0),
        returnRate: returnRatePercent,
        totalSales: returnRate[0].total_sales
      };
    } catch (error) {
      console.error('Error fetching seller metrics:', error);
      throw error;
    }
  }

  /**
   * Get customer insights
   */
  async getCustomerInsights(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      // Get repeat customers
      const [repeatCustomers] = await connection.query(
        `SELECT 
          buyer_id,
          COUNT(*) as purchase_count,
          SUM(sale_price) as total_spent
         FROM sales 
         WHERE seller_id = ?
         GROUP BY buyer_id
         HAVING purchase_count > 1
         ORDER BY total_spent DESC
         LIMIT 10`,
        [sellerId]
      );

      // Get customer lifetime value
      const [clv] = await connection.query(
        `SELECT 
          AVG(total_spent) as avg_clv,
          MAX(total_spent) as max_clv,
          MIN(total_spent) as min_clv
         FROM (
          SELECT buyer_id, SUM(sale_price) as total_spent
          FROM sales WHERE seller_id = ?
          GROUP BY buyer_id
         ) as customer_totals`,
        [sellerId]
      );

      // Get new vs returning
      const [newVsReturning] = await connection.query(
        `SELECT 
          COUNT(DISTINCT CASE WHEN purchase_count = 1 THEN buyer_id END) as new_customers,
          COUNT(DISTINCT CASE WHEN purchase_count > 1 THEN buyer_id END) as returning_customers
         FROM (
          SELECT buyer_id, COUNT(*) as purchase_count
          FROM sales WHERE seller_id = ?
          GROUP BY buyer_id
         ) as customer_counts`,
        [sellerId]
      );

      connection.release();

      return {
        repeatCustomers,
        customerLifetimeValue: {
          average: clv[0].avg_clv || 0,
          maximum: clv[0].max_clv || 0,
          minimum: clv[0].min_clv || 0
        },
        newCustomers: newVsReturning[0].new_customers || 0,
        returningCustomers: newVsReturning[0].returning_customers || 0
      };
    } catch (error) {
      console.error('Error fetching customer insights:', error);
      throw error;
    }
  }

  /**
   * Generate custom report
   */
  async generateCustomReport(sellerId, reportConfig) {
    try {
      const connection = await this.pool.getConnection();

      const report = {
        sellerId,
        reportName: reportConfig.name,
        generatedAt: new Date(),
        data: {}
      };

      // Add requested metrics
      if (reportConfig.includeDashboard) {
        report.data.dashboard = await this.getAnalyticsDashboard(
          sellerId,
          reportConfig.startDate,
          reportConfig.endDate
        );
      }

      if (reportConfig.includeTrends) {
        report.data.trends = await this.getSalesTrends(
          sellerId,
          reportConfig.trendPeriod || 'daily',
          reportConfig.startDate,
          reportConfig.endDate
        );
      }

      if (reportConfig.includeCategories) {
        report.data.categories = await this.getCategoryPerformance(sellerId);
      }

      if (reportConfig.includeMetrics) {
        report.data.metrics = await this.getSellerMetrics(sellerId);
      }

      if (reportConfig.includeCustomers) {
        report.data.customers = await this.getCustomerInsights(sellerId);
      }

      // Save report
      const [result] = await connection.query(
        `INSERT INTO analytics_reports (seller_id, report_name, report_data, created_at)
         VALUES (?, ?, ?, NOW())`,
        [sellerId, reportConfig.name, JSON.stringify(report)]
      );

      connection.release();

      return {
        reportId: result.insertId,
        ...report
      };
    } catch (error) {
      console.error('Error generating custom report:', error);
      throw error;
    }
  }

  /**
   * Get saved reports
   */
  async getSavedReports(sellerId, limit = 20) {
    try {
      const connection = await this.pool.getConnection();

      const [reports] = await connection.query(
        `SELECT id, report_name, created_at FROM analytics_reports 
         WHERE seller_id = ? 
         ORDER BY created_at DESC 
         LIMIT ?`,
        [sellerId, limit]
      );

      connection.release();

      return reports;
    } catch (error) {
      console.error('Error fetching saved reports:', error);
      throw error;
    }
  }

  /**
   * Get report details
   */
  async getReportDetails(reportId) {
    try {
      const connection = await this.pool.getConnection();

      const [reports] = await connection.query(
        `SELECT * FROM analytics_reports WHERE id = ?`,
        [reportId]
      );

      connection.release();

      if (reports.length === 0) {
        throw new Error('Report not found');
      }

      const report = reports[0];
      report.report_data = JSON.parse(report.report_data);

      return report;
    } catch (error) {
      console.error('Error fetching report details:', error);
      throw error;
    }
  }
}

export default AnalyticsService;
