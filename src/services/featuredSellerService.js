/**
 * Featured Seller Service
 * Task 1207: Manages featured seller program and tiers
 */

import mysql from 'mysql2/promise';

class FeaturedSellerService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Get featured seller tiers
   */
  async getFeaturedSellerTiers(activeOnly = true) {
    try {
      const connection = await this.pool.getConnection();

      let query = `SELECT * FROM featured_seller_tiers`;
      const params = [];

      if (activeOnly) {
        query += ` WHERE is_active = TRUE`;
      }

      query += ` ORDER BY tier_level ASC`;

      const [tiers] = await connection.query(query, params);

      connection.release();

      return tiers;
    } catch (error) {
      console.error('Error fetching featured seller tiers:', error);
      throw error;
    }
  }

  /**
   * Get tier details
   */
  async getTierDetails(tierId) {
    try {
      const connection = await this.pool.getConnection();

      const [tiers] = await connection.query(
        `SELECT * FROM featured_seller_tiers WHERE id = ?`,
        [tierId]
      );

      connection.release();

      return tiers.length > 0 ? tiers[0] : null;
    } catch (error) {
      console.error('Error fetching tier details:', error);
      throw error;
    }
  }

  /**
   * Get seller's featured status
   */
  async getSellerFeaturedStatus(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [featured] = await connection.query(
        `SELECT fs.*, fst.* FROM featured_sellers fs
         LEFT JOIN featured_seller_tiers fst ON fs.feature_tier = fst.tier_name
         WHERE fs.seller_id = ?`,
        [sellerId]
      );

      connection.release();

      return featured.length > 0 ? featured[0] : null;
    } catch (error) {
      console.error('Error fetching seller featured status:', error);
      throw error;
    }
  }

  /**
   * Apply for featured seller program
   */
  async applyForFeaturedProgram(sellerId, tierId) {
    try {
      const connection = await this.pool.getConnection();

      // Get tier details
      const [tiers] = await connection.query(
        `SELECT * FROM featured_seller_tiers WHERE id = ?`,
        [tierId]
      );

      if (tiers.length === 0) {
        connection.release();
        throw new Error('Tier not found');
      }

      const tier = tiers[0];

      // Check seller metrics
      const [metrics] = await connection.query(
        `SELECT * FROM seller_metrics WHERE seller_id = ?`,
        [sellerId]
      );

      if (metrics.length === 0) {
        connection.release();
        throw new Error('Seller metrics not found');
      }

      const sellerMetrics = metrics[0];

      // Verify seller meets requirements
      if (sellerMetrics.average_rating < tier.min_seller_rating) {
        connection.release();
        throw new Error(`Seller rating must be at least ${tier.min_seller_rating}`);
      }

      if (sellerMetrics.feedback_percentage < tier.min_positive_feedback_percentage) {
        connection.release();
        throw new Error(`Positive feedback must be at least ${tier.min_positive_feedback_percentage}%`);
      }

      if (sellerMetrics.return_rate > tier.max_return_rate) {
        connection.release();
        throw new Error(`Return rate must be below ${tier.max_return_rate}%`);
      }

      const startDate = new Date().toISOString();
      const endDate = new Date();
      endDate.setFullYear(endDate.getFullYear() + 1);

      const [result] = await connection.query(
        `INSERT INTO featured_sellers 
         (seller_id, featured_status, feature_start_date, feature_end_date, feature_tier, feature_cost_monthly, feature_cost_annual)
         VALUES (?, 'pending', ?, ?, ?, ?, ?)`,
        [
          sellerId,
          startDate,
          endDate.toISOString(),
          tier.tier_name,
          tier.monthly_cost,
          tier.annual_cost
        ]
      );

      connection.release();

      return {
        featuredSellerId: result.insertId,
        tier: tier.tier_name,
        status: 'pending'
      };
    } catch (error) {
      console.error('Error applying for featured program:', error);
      throw error;
    }
  }

  /**
   * Update featured seller status
   */
  async updateFeaturedStatus(featuredSellerId, status) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `UPDATE featured_sellers SET featured_status = ? WHERE id = ?`,
        [status, featuredSellerId]
      );

      connection.release();

      return { success: result.affectedRows > 0 };
    } catch (error) {
      console.error('Error updating featured status:', error);
      throw error;
    }
  }

  /**
   * Check seller requirements
   */
  async checkSellerRequirements(featuredSellerId, sellerId) {
    try {
      const connection = await this.pool.getConnection();

      // Get featured seller tier
      const [featured] = await connection.query(
        `SELECT * FROM featured_sellers WHERE id = ?`,
        [featuredSellerId]
      );

      if (featured.length === 0) {
        connection.release();
        return null;
      }

      const featuredSeller = featured[0];

      // Get tier requirements
      const [tiers] = await connection.query(
        `SELECT * FROM featured_seller_tiers WHERE tier_name = ?`,
        [featuredSeller.feature_tier]
      );

      if (tiers.length === 0) {
        connection.release();
        return null;
      }

      const tier = tiers[0];

      // Get seller metrics
      const [metrics] = await connection.query(
        `SELECT * FROM seller_metrics WHERE seller_id = ?`,
        [sellerId]
      );

      if (metrics.length === 0) {
        connection.release();
        return null;
      }

      const sellerMetrics = metrics[0];

      // Check requirements
      const requirements = [
        {
          type: 'seller_rating',
          value: sellerMetrics.average_rating,
          required: tier.min_seller_rating,
          isMet: sellerMetrics.average_rating >= tier.min_seller_rating
        },
        {
          type: 'positive_feedback_percentage',
          value: sellerMetrics.feedback_percentage,
          required: tier.min_positive_feedback_percentage,
          isMet: sellerMetrics.feedback_percentage >= tier.min_positive_feedback_percentage
        },
        {
          type: 'return_rate',
          value: sellerMetrics.return_rate,
          required: tier.max_return_rate,
          isMet: sellerMetrics.return_rate <= tier.max_return_rate
        },
        {
          type: 'monthly_sales',
          value: sellerMetrics.total_items_sold,
          required: tier.min_sales_per_month,
          isMet: sellerMetrics.total_items_sold >= tier.min_sales_per_month
        }
      ];

      // Save requirements to database
      for (const req of requirements) {
        await connection.query(
          `INSERT INTO featured_seller_requirements 
           (featured_seller_id, seller_id, requirement_type, requirement_value, is_met, last_checked)
           VALUES (?, ?, ?, ?, ?, NOW())
           ON DUPLICATE KEY UPDATE
           requirement_value = VALUES(requirement_value),
           is_met = VALUES(is_met),
           last_checked = NOW()`,
          [featuredSellerId, sellerId, req.type, req.value, req.isMet]
        );
      }

      connection.release();

      return requirements;
    } catch (error) {
      console.error('Error checking seller requirements:', error);
      throw error;
    }
  }

  /**
   * Record featured seller analytics
   */
  async recordAnalytics(featuredSellerId, sellerId, analyticsData) {
    try {
      const connection = await this.pool.getConnection();

      const today = new Date().toISOString().split('T')[0];

      await connection.query(
        `INSERT INTO featured_seller_analytics 
         (featured_seller_id, seller_id, analytics_date, profile_views, listing_impressions, listing_clicks, sales_count, sales_revenue, average_order_value, new_customers, repeat_customers)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
         profile_views = VALUES(profile_views),
         listing_impressions = VALUES(listing_impressions),
         listing_clicks = VALUES(listing_clicks),
         sales_count = VALUES(sales_count),
         sales_revenue = VALUES(sales_revenue),
         average_order_value = VALUES(average_order_value),
         new_customers = VALUES(new_customers),
         repeat_customers = VALUES(repeat_customers)`,
        [
          featuredSellerId,
          sellerId,
          today,
          analyticsData.profileViews || 0,
          analyticsData.listingImpressions || 0,
          analyticsData.listingClicks || 0,
          analyticsData.salesCount || 0,
          analyticsData.salesRevenue || 0,
          analyticsData.averageOrderValue || 0,
          analyticsData.newCustomers || 0,
          analyticsData.repeatCustomers || 0
        ]
      );

      connection.release();

      return { success: true };
    } catch (error) {
      console.error('Error recording analytics:', error);
      throw error;
    }
  }

  /**
   * Get featured seller analytics
   */
  async getFeaturedSellerAnalytics(featuredSellerId, days = 30) {
    try {
      const connection = await this.pool.getConnection();

      const [analytics] = await connection.query(
        `SELECT * FROM featured_seller_analytics
         WHERE featured_seller_id = ? AND analytics_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
         ORDER BY analytics_date ASC`,
        [featuredSellerId, days]
      );

      connection.release();

      return analytics;
    } catch (error) {
      console.error('Error fetching featured seller analytics:', error);
      throw error;
    }
  }

  /**
   * Record payment
   */
  async recordPayment(featuredSellerId, sellerId, amount, paymentMethod, paymentReference = null) {
    try {
      const connection = await this.pool.getConnection();

      const billingPeriodStart = new Date();
      billingPeriodStart.setDate(1);
      const billingPeriodEnd = new Date(billingPeriodStart);
      billingPeriodEnd.setMonth(billingPeriodEnd.getMonth() + 1);
      billingPeriodEnd.setDate(0);

      const [result] = await connection.query(
        `INSERT INTO featured_seller_payments 
         (featured_seller_id, seller_id, payment_amount, payment_date, payment_method, payment_status, payment_reference, billing_period_start, billing_period_end)
         VALUES (?, ?, ?, CURDATE(), ?, 'completed', ?, ?, ?)`,
        [
          featuredSellerId,
          sellerId,
          amount,
          paymentMethod,
          paymentReference,
          billingPeriodStart.toISOString().split('T')[0],
          billingPeriodEnd.toISOString().split('T')[0]
        ]
      );

      connection.release();

      return { paymentId: result.insertId };
    } catch (error) {
      console.error('Error recording payment:', error);
      throw error;
    }
  }

  /**
   * Get payment history
   */
  async getPaymentHistory(featuredSellerId, limit = 20) {
    try {
      const connection = await this.pool.getConnection();

      const [payments] = await connection.query(
        `SELECT * FROM featured_seller_payments
         WHERE featured_seller_id = ?
         ORDER BY payment_date DESC
         LIMIT ?`,
        [featuredSellerId, limit]
      );

      connection.release();

      return payments;
    } catch (error) {
      console.error('Error fetching payment history:', error);
      throw error;
    }
  }

  /**
   * Get featured sellers list
   */
  async getFeaturedSellersList(tier = null, limit = 50, offset = 0) {
    try {
      const connection = await this.pool.getConnection();

      let query = `SELECT fs.*, sm.* FROM featured_sellers fs
                   JOIN seller_metrics sm ON fs.seller_id = sm.seller_id
                   WHERE fs.featured_status = 'active'`;
      const params = [];

      if (tier) {
        query += ` AND fs.feature_tier = ?`;
        params.push(tier);
      }

      query += ` ORDER BY fs.feature_tier DESC, sm.average_rating DESC LIMIT ? OFFSET ?`;
      params.push(limit, offset);

      const [sellers] = await connection.query(query, params);

      connection.release();

      return sellers;
    } catch (error) {
      console.error('Error fetching featured sellers list:', error);
      throw error;
    }
  }

  /**
   * Record history
   */
  async recordHistory(featuredSellerId, sellerId, action, details = null) {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `INSERT INTO featured_seller_history (featured_seller_id, seller_id, action, action_details)
         VALUES (?, ?, ?, ?)`,
        [featuredSellerId, sellerId, action, JSON.stringify(details || {})]
      );

      connection.release();

      return { success: true };
    } catch (error) {
      console.error('Error recording history:', error);
      throw error;
    }
  }

  /**
   * Get history
   */
  async getHistory(featuredSellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [history] = await connection.query(
        `SELECT * FROM featured_seller_history WHERE featured_seller_id = ? ORDER BY action_date DESC`,
        [featuredSellerId]
      );

      connection.release();

      return history;
    } catch (error) {
      console.error('Error fetching history:', error);
      throw error;
    }
  }
}

export default FeaturedSellerService;
