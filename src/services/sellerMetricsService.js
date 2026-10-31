/**
 * Seller Metrics Service
 * Task 1203: Manages seller performance metrics and analytics
 */

import mysql from 'mysql2/promise';

class SellerMetricsService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Get seller metrics
   */
  async getSellerMetrics(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [metrics] = await connection.query(
        `SELECT * FROM seller_metrics WHERE seller_id = ?`,
        [sellerId]
      );

      connection.release();

      return metrics.length > 0 ? metrics[0] : null;
    } catch (error) {
      console.error('Error fetching seller metrics:', error);
      throw error;
    }
  }

  /**
   * Update seller metrics
   */
  async updateSellerMetrics(sellerId, metrics) {
    try {
      const connection = await this.pool.getConnection();

      const allowedFields = [
        'total_listings',
        'active_listings',
        'sold_listings',
        'total_revenue',
        'average_price',
        'total_items_sold',
        'average_rating',
        'total_reviews',
        'positive_reviews',
        'negative_reviews',
        'neutral_reviews',
        'response_rate',
        'average_response_time_hours',
        'return_rate',
        'dispute_rate',
        'customer_satisfaction_score',
        'repeat_customer_rate',
        'average_shipping_time_days',
        'on_time_shipping_percentage'
      ];

      const updateFields = [];
      const updateValues = [];

      for (const [key, value] of Object.entries(metrics)) {
        if (allowedFields.includes(key)) {
          updateFields.push(`${key} = ?`);
          updateValues.push(value);
        }
      }

      if (updateFields.length === 0) {
        connection.release();
        return { success: false };
      }

      updateValues.push(sellerId);

      const [result] = await connection.query(
        `UPDATE seller_metrics SET ${updateFields.join(', ')} WHERE seller_id = ?`,
        updateValues
      );

      connection.release();

      return { success: result.affectedRows > 0 };
    } catch (error) {
      console.error('Error updating seller metrics:', error);
      throw error;
    }
  }

  /**
   * Record daily metrics snapshot
   */
  async recordDailyMetrics(sellerId, metricsData) {
    try {
      const connection = await this.pool.getConnection();

      const today = new Date().toISOString().split('T')[0];

      await connection.query(
        `INSERT INTO seller_metrics_history 
         (seller_id, metric_date, total_listings, active_listings, sold_listings, daily_revenue, daily_items_sold, average_rating, response_rate, return_rate)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
         total_listings = VALUES(total_listings),
         active_listings = VALUES(active_listings),
         sold_listings = VALUES(sold_listings),
         daily_revenue = VALUES(daily_revenue),
         daily_items_sold = VALUES(daily_items_sold),
         average_rating = VALUES(average_rating),
         response_rate = VALUES(response_rate),
         return_rate = VALUES(return_rate)`,
        [
          sellerId,
          today,
          metricsData.totalListings,
          metricsData.activeListings,
          metricsData.soldListings,
          metricsData.dailyRevenue,
          metricsData.dailyItemsSold,
          metricsData.averageRating,
          metricsData.responseRate,
          metricsData.returnRate
        ]
      );

      connection.release();

      return { success: true };
    } catch (error) {
      console.error('Error recording daily metrics:', error);
      throw error;
    }
  }

  /**
   * Get metrics history for a period
   */
  async getMetricsHistory(sellerId, days = 30) {
    try {
      const connection = await this.pool.getConnection();

      const [history] = await connection.query(
        `SELECT * FROM seller_metrics_history
         WHERE seller_id = ? AND metric_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
         ORDER BY metric_date ASC`,
        [sellerId, days]
      );

      connection.release();

      return history;
    } catch (error) {
      console.error('Error fetching metrics history:', error);
      throw error;
    }
  }

  /**
   * Calculate performance trends
   */
  async calculatePerformanceTrends(sellerId, days = 30) {
    try {
      const connection = await this.pool.getConnection();

      const [history] = await connection.query(
        `SELECT * FROM seller_metrics_history
         WHERE seller_id = ? AND metric_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
         ORDER BY metric_date ASC`,
        [sellerId, days]
      );

      if (history.length < 2) {
        connection.release();
        return [];
      }

      const trends = [];
      const firstRecord = history[0];
      const lastRecord = history[history.length - 1];

      const metricsToTrack = [
        'total_listings',
        'active_listings',
        'sold_listings',
        'daily_revenue',
        'average_rating',
        'response_rate',
        'return_rate'
      ];

      for (const metric of metricsToTrack) {
        const firstValue = firstRecord[metric] || 0;
        const lastValue = lastRecord[metric] || 0;

        if (firstValue === 0 && lastValue === 0) continue;

        const percentageChange = firstValue === 0 
          ? 100 
          : ((lastValue - firstValue) / firstValue) * 100;

        let trendDirection = 'stable';
        if (percentageChange > 5) trendDirection = 'up';
        if (percentageChange < -5) trendDirection = 'down';

        trends.push({
          metricType: metric,
          trendDirection,
          percentageChange: parseFloat(percentageChange.toFixed(2)),
          periodDays: days
        });

        // Save trend to database
        await connection.query(
          `INSERT INTO seller_performance_trends (seller_id, metric_type, trend_direction, percentage_change, period_days)
           VALUES (?, ?, ?, ?, ?)`,
          [sellerId, metric, trendDirection, percentageChange, days]
        );
      }

      connection.release();

      return trends;
    } catch (error) {
      console.error('Error calculating performance trends:', error);
      throw error;
    }
  }

  /**
   * Get category performance
   */
  async getCategoryPerformance(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [categories] = await connection.query(
        `SELECT * FROM seller_category_performance
         WHERE seller_id = ?
         ORDER BY total_revenue DESC`,
        [sellerId]
      );

      connection.release();

      return categories;
    } catch (error) {
      console.error('Error fetching category performance:', error);
      throw error;
    }
  }

  /**
   * Update category performance
   */
  async updateCategoryPerformance(sellerId, category, performanceData) {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `INSERT INTO seller_category_performance 
         (seller_id, category, listings_count, sold_count, total_revenue, average_price, average_rating)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
         listings_count = VALUES(listings_count),
         sold_count = VALUES(sold_count),
         total_revenue = VALUES(total_revenue),
         average_price = VALUES(average_price),
         average_rating = VALUES(average_rating)`,
        [
          sellerId,
          category,
          performanceData.listingsCount,
          performanceData.soldCount,
          performanceData.totalRevenue,
          performanceData.averagePrice,
          performanceData.averageRating
        ]
      );

      connection.release();

      return { success: true };
    } catch (error) {
      console.error('Error updating category performance:', error);
      throw error;
    }
  }

  /**
   * Get top performing sellers
   */
  async getTopPerformingSellers(limit = 20) {
    try {
      const connection = await this.pool.getConnection();

      const [sellers] = await connection.query(
        `SELECT * FROM seller_metrics
         ORDER BY customer_satisfaction_score DESC, total_revenue DESC
         LIMIT ?`,
        [limit]
      );

      connection.release();

      return sellers;
    } catch (error) {
      console.error('Error fetching top performing sellers:', error);
      throw error;
    }
  }

  /**
   * Get seller comparison
   */
  async getSellerComparison(sellerIds) {
    try {
      const connection = await this.pool.getConnection();

      const placeholders = sellerIds.map(() => '?').join(',');
      const [sellers] = await connection.query(
        `SELECT * FROM seller_metrics WHERE seller_id IN (${placeholders})`,
        sellerIds
      );

      connection.release();

      return sellers;
    } catch (error) {
      console.error('Error fetching seller comparison:', error);
      throw error;
    }
  }

  /**
   * Calculate seller health score
   */
  calculateHealthScore(metrics) {
    if (!metrics) return 0;

    let score = 0;
    let weightedSum = 0;
    let totalWeight = 0;

    // Rating (30% weight)
    if (metrics.average_rating) {
      score += (metrics.average_rating / 5) * 30;
      weightedSum += (metrics.average_rating / 5) * 30;
      totalWeight += 30;
    }

    // Response rate (20% weight)
    if (metrics.response_rate !== undefined) {
      score += (metrics.response_rate / 100) * 20;
      weightedSum += (metrics.response_rate / 100) * 20;
      totalWeight += 20;
    }

    // Return rate (20% weight) - lower is better
    if (metrics.return_rate !== undefined) {
      score += (1 - Math.min(metrics.return_rate / 100, 1)) * 20;
      weightedSum += (1 - Math.min(metrics.return_rate / 100, 1)) * 20;
      totalWeight += 20;
    }

    // On-time shipping (15% weight)
    if (metrics.on_time_shipping_percentage !== undefined) {
      score += (metrics.on_time_shipping_percentage / 100) * 15;
      weightedSum += (metrics.on_time_shipping_percentage / 100) * 15;
      totalWeight += 15;
    }

    // Dispute rate (15% weight) - lower is better
    if (metrics.dispute_rate !== undefined) {
      score += (1 - Math.min(metrics.dispute_rate / 100, 1)) * 15;
      weightedSum += (1 - Math.min(metrics.dispute_rate / 100, 1)) * 15;
      totalWeight += 15;
    }

    return totalWeight > 0 ? Math.round((weightedSum / totalWeight) * 100) : 0;
  }
}

export default SellerMetricsService;
