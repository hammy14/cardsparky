/**
 * Advanced Analytics Service
 * Task 1321: Build Advanced Analytics & Reporting Dashboard
 */

import mysql from 'mysql2/promise';

class AdvancedAnalyticsService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Get comprehensive analytics dashboard
   */
  async getDashboard(sellerId, startDate = null, endDate = null) {
    try {
      const connection = await this.pool.getConnection();

      let dateFilter = '';
      const params = [sellerId];

      if (startDate && endDate) {
        dateFilter = ` AND created_at BETWEEN ? AND ?`;
        params.push(startDate, endDate);
      }

      // Get sales metrics
      const [salesMetrics] = await connection.query(
        `SELECT 
          COUNT(*) as total_sales,
          SUM(sale_price) as total_revenue,
          AVG(sale_price) as avg_price,
          MIN(sale_price) as min_price,
          MAX(sale_price) as max_price
         FROM sales WHERE seller_id = ?${dateFilter}`,
        params
      );

      // Get inventory metrics
      const [inventoryMetrics] = await connection.query(
        `SELECT 
          COUNT(*) as total_items,
          COUNT(CASE WHEN status = 'active' THEN 1 END) as active_items,
          COUNT(CASE WHEN status = 'sold' THEN 1 END) as sold_items,
          SUM(quantity) as total_quantity
         FROM inventory WHERE seller_id = ?`,
        [sellerId]
      );

      // Get customer metrics
      const [customerMetrics] = await connection.query(
        `SELECT 
          COUNT(DISTINCT buyer_id) as unique_customers,
          COUNT(DISTINCT CASE WHEN repeat_purchase = 1 THEN buyer_id END) as repeat_customers,
          AVG(customer_rating) as avg_rating
         FROM sales WHERE seller_id = ?${dateFilter}`,
        params
      );

      // Get performance trends
      const [trends] = await connection.query(
        `SELECT 
          DATE_FORMAT(created_at, '%Y-%m-%d') as date,
          COUNT(*) as sales_count,
          SUM(sale_price) as daily_revenue
         FROM sales WHERE seller_id = ?${dateFilter}
         GROUP BY DATE(created_at)
         ORDER BY created_at DESC
         LIMIT 30`,
        params
      );

      connection.release();

      return {
        sales: salesMetrics[0],
        inventory: inventoryMetrics[0],
        customers: customerMetrics[0],
        trends
      };
    } catch (error) {
      console.error('Error fetching dashboard:', error);
      throw error;
    }
  }

  /**
   * Get advanced segmentation analysis
   */
  async getSegmentationAnalysis(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      // Segment by price range
      const [priceSegments] = await connection.query(
        `SELECT 
          CASE 
            WHEN sale_price < 50 THEN 'Budget'
            WHEN sale_price < 100 THEN 'Mid-Range'
            WHEN sale_price < 500 THEN 'Premium'
            ELSE 'Luxury'
          END as segment,
          COUNT(*) as count,
          SUM(sale_price) as revenue,
          AVG(sale_price) as avg_price
         FROM sales WHERE seller_id = ?
         GROUP BY segment`,
        [sellerId]
      );

      // Segment by customer type
      const [customerSegments] = await connection.query(
        `SELECT 
          CASE 
            WHEN purchase_count = 1 THEN 'New'
            WHEN purchase_count < 5 THEN 'Regular'
            ELSE 'VIP'
          END as segment,
          COUNT(*) as count,
          SUM(total_spent) as revenue,
          AVG(total_spent) as avg_spent
         FROM (
          SELECT buyer_id, COUNT(*) as purchase_count, SUM(sale_price) as total_spent
          FROM sales WHERE seller_id = ?
          GROUP BY buyer_id
         ) as customer_data
         GROUP BY segment`,
        [sellerId]
      );

      // Segment by category
      const [categorySegments] = await connection.query(
        `SELECT 
          category,
          COUNT(*) as count,
          SUM(sale_price) as revenue,
          AVG(sale_price) as avg_price
         FROM sales WHERE seller_id = ?
         GROUP BY category
         ORDER BY revenue DESC`,
        [sellerId]
      );

      connection.release();

      return {
        priceSegments,
        customerSegments,
        categorySegments
      };
    } catch (error) {
      console.error('Error fetching segmentation analysis:', error);
      throw error;
    }
  }

  /**
   * Get predictive analytics
   */
  async getPredictiveAnalytics(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      // Forecast next 30 days
      const [historicalData] = await connection.query(
        `SELECT 
          AVG(daily_sales) as avg_daily_sales,
          STDDEV(daily_sales) as sales_stddev,
          AVG(daily_revenue) as avg_daily_revenue
         FROM (
          SELECT 
            DATE(created_at) as date,
            COUNT(*) as daily_sales,
            SUM(sale_price) as daily_revenue
          FROM sales WHERE seller_id = ?
          AND created_at >= DATE_SUB(NOW(), INTERVAL 90 DAY)
          GROUP BY DATE(created_at)
         ) as daily_data`,
        [sellerId]
      );

      // Churn prediction
      const [churnRisk] = await connection.query(
        `SELECT 
          COUNT(*) as at_risk_customers,
          COUNT(*) / (SELECT COUNT(DISTINCT buyer_id) FROM sales WHERE seller_id = ?) * 100 as churn_risk_percent
         FROM (
          SELECT buyer_id FROM sales WHERE seller_id = ?
          GROUP BY buyer_id
          HAVING MAX(created_at) < DATE_SUB(NOW(), INTERVAL 60 DAY)
         ) as inactive_customers`,
        [sellerId, sellerId]
      );

      connection.release();

      return {
        forecast: {
          avgDailySales: historicalData[0]?.avg_daily_sales || 0,
          avgDailyRevenue: historicalData[0]?.avg_daily_revenue || 0,
          salesStdDev: historicalData[0]?.sales_stddev || 0
        },
        churnRisk: churnRisk[0]
      };
    } catch (error) {
      console.error('Error fetching predictive analytics:', error);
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
        metrics: {}
      };

      // Add requested metrics
      if (reportConfig.includeSales) {
        const [sales] = await connection.query(
          `SELECT COUNT(*) as total, SUM(sale_price) as revenue FROM sales WHERE seller_id = ?`,
          [sellerId]
        );
        report.metrics.sales = sales[0];
      }

      if (reportConfig.includeInventory) {
        const [inventory] = await connection.query(
          `SELECT COUNT(*) as total, SUM(quantity) as quantity FROM inventory WHERE seller_id = ?`,
          [sellerId]
        );
        report.metrics.inventory = inventory[0];
      }

      if (reportConfig.includeCustomers) {
        const [customers] = await connection.query(
          `SELECT COUNT(DISTINCT buyer_id) as total FROM sales WHERE seller_id = ?`,
          [sellerId]
        );
        report.metrics.customers = customers[0];
      }

      // Save report
      const [result] = await connection.query(
        `INSERT INTO advanced_reports (seller_id, report_name, report_data, created_at)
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
   * Get KPI dashboard
   */
  async getKPIDashboard(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [kpis] = await connection.query(
        `SELECT 
          (SELECT COUNT(*) FROM sales WHERE seller_id = ?) as total_sales,
          (SELECT SUM(sale_price) FROM sales WHERE seller_id = ?) as total_revenue,
          (SELECT AVG(customer_rating) FROM sales WHERE seller_id = ?) as avg_rating,
          (SELECT COUNT(DISTINCT buyer_id) FROM sales WHERE seller_id = ?) as unique_customers,
          (SELECT AVG(DATEDIFF(shipped_date, created_at)) FROM sales WHERE seller_id = ? AND shipped_date IS NOT NULL) as avg_shipping_days,
          (SELECT COUNT(*) FROM sales WHERE seller_id = ? AND status = 'returned') as returns_count
         FROM DUAL`,
        [sellerId, sellerId, sellerId, sellerId, sellerId, sellerId]
      );

      connection.release();

      return kpis[0];
    } catch (error) {
      console.error('Error fetching KPI dashboard:', error);
      throw error;
    }
  }
}

export default AdvancedAnalyticsService;
