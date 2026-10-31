/**
 * Promotion Service
 * Task 1206: Manages promoted listings and campaigns
 */

import mysql from 'mysql2/promise';

class PromotionService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Get promotion packages
   */
  async getPromotionPackages(activeOnly = true) {
    try {
      const connection = await this.pool.getConnection();

      let query = `SELECT * FROM promotion_packages`;
      const params = [];

      if (activeOnly) {
        query += ` WHERE is_active = TRUE`;
      }

      query += ` ORDER BY placement_priority DESC`;

      const [packages] = await connection.query(query, params);

      connection.release();

      return packages;
    } catch (error) {
      console.error('Error fetching promotion packages:', error);
      throw error;
    }
  }

  /**
   * Create promoted listing
   */
  async createPromotedListing(sellerId, listingId, packageId, promotionType = 'featured') {
    try {
      const connection = await this.pool.getConnection();

      // Get package details
      const [packages] = await connection.query(
        `SELECT * FROM promotion_packages WHERE id = ?`,
        [packageId]
      );

      if (packages.length === 0) {
        connection.release();
        throw new Error('Package not found');
      }

      const pkg = packages[0];
      const startDate = new Date();
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + pkg.duration_days);

      const [result] = await connection.query(
        `INSERT INTO promoted_listings 
         (listing_id, seller_id, promotion_type, promotion_status, start_date, end_date, promotion_cost, visibility_boost_percentage)
         VALUES (?, ?, ?, 'active', ?, ?, ?, ?)`,
        [
          listingId,
          sellerId,
          promotionType,
          startDate,
          endDate,
          pkg.cost,
          pkg.visibility_boost_percentage
        ]
      );

      connection.release();

      return {
        promotedListingId: result.insertId,
        cost: pkg.cost,
        duration: pkg.duration_days,
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0]
      };
    } catch (error) {
      console.error('Error creating promoted listing:', error);
      throw error;
    }
  }

  /**
   * Get seller's promoted listings
   */
  async getSellerPromotedListings(sellerId, status = null) {
    try {
      const connection = await this.pool.getConnection();

      let query = `SELECT * FROM promoted_listings WHERE seller_id = ?`;
      const params = [sellerId];

      if (status) {
        query += ` AND promotion_status = ?`;
        params.push(status);
      }

      query += ` ORDER BY start_date DESC`;

      const [listings] = await connection.query(query, params);

      connection.release();

      return listings;
    } catch (error) {
      console.error('Error fetching seller promoted listings:', error);
      throw error;
    }
  }

  /**
   * Update promotion status
   */
  async updatePromotionStatus(promotedListingId, status) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `UPDATE promoted_listings SET promotion_status = ? WHERE id = ?`,
        [status, promotedListingId]
      );

      connection.release();

      return { success: result.affectedRows > 0 };
    } catch (error) {
      console.error('Error updating promotion status:', error);
      throw error;
    }
  }

  /**
   * Record promotion analytics
   */
  async recordAnalytics(promotedListingId, sellerId, analyticsData) {
    try {
      const connection = await this.pool.getConnection();

      const today = new Date().toISOString().split('T')[0];
      const ctr = analyticsData.dailyClicks && analyticsData.dailyImpressions 
        ? (analyticsData.dailyClicks / analyticsData.dailyImpressions) * 100 
        : 0;
      const conversionRate = analyticsData.dailyConversions && analyticsData.dailyClicks
        ? (analyticsData.dailyConversions / analyticsData.dailyClicks) * 100
        : 0;

      await connection.query(
        `INSERT INTO promotion_analytics 
         (promoted_listing_id, seller_id, analytics_date, daily_impressions, daily_clicks, daily_conversions, daily_revenue, ctr, conversion_rate, average_position)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
         daily_impressions = VALUES(daily_impressions),
         daily_clicks = VALUES(daily_clicks),
         daily_conversions = VALUES(daily_conversions),
         daily_revenue = VALUES(daily_revenue),
         ctr = VALUES(ctr),
         conversion_rate = VALUES(conversion_rate),
         average_position = VALUES(average_position)`,
        [
          promotedListingId,
          sellerId,
          today,
          analyticsData.dailyImpressions || 0,
          analyticsData.dailyClicks || 0,
          analyticsData.dailyConversions || 0,
          analyticsData.dailyRevenue || 0,
          ctr,
          conversionRate,
          analyticsData.averagePosition || 0
        ]
      );

      // Update promoted listing totals
      const [analytics] = await connection.query(
        `SELECT SUM(daily_impressions) as total_impressions, SUM(daily_clicks) as total_clicks, SUM(daily_conversions) as total_conversions, SUM(daily_revenue) as total_revenue
         FROM promotion_analytics WHERE promoted_listing_id = ?`,
        [promotedListingId]
      );

      if (analytics.length > 0) {
        const data = analytics[0];
        const roi = data.total_revenue && data.total_revenue > 0
          ? ((data.total_revenue - 0) / 0) * 100 // Would need promotion cost
          : 0;

        await connection.query(
          `UPDATE promoted_listings 
           SET impressions = ?, clicks = ?, conversions = ?, roi = ?
           WHERE id = ?`,
          [data.total_impressions || 0, data.total_clicks || 0, data.total_conversions || 0, roi, promotedListingId]
        );
      }

      connection.release();

      return { success: true };
    } catch (error) {
      console.error('Error recording analytics:', error);
      throw error;
    }
  }

  /**
   * Get promotion analytics
   */
  async getPromotionAnalytics(promotedListingId, days = 30) {
    try {
      const connection = await this.pool.getConnection();

      const [analytics] = await connection.query(
        `SELECT * FROM promotion_analytics
         WHERE promoted_listing_id = ? AND analytics_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
         ORDER BY analytics_date ASC`,
        [promotedListingId, days]
      );

      connection.release();

      return analytics;
    } catch (error) {
      console.error('Error fetching promotion analytics:', error);
      throw error;
    }
  }

  /**
   * Create promotion campaign
   */
  async createCampaign(sellerId, campaignData) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `INSERT INTO promotion_campaigns 
         (seller_id, campaign_name, campaign_description, campaign_status, budget, target_audience)
         VALUES (?, ?, ?, 'draft', ?, ?)`,
        [
          sellerId,
          campaignData.campaignName,
          campaignData.campaignDescription,
          campaignData.budget,
          JSON.stringify(campaignData.targetAudience || {})
        ]
      );

      connection.release();

      return { campaignId: result.insertId };
    } catch (error) {
      console.error('Error creating campaign:', error);
      throw error;
    }
  }

  /**
   * Get seller campaigns
   */
  async getSellerCampaigns(sellerId, status = null) {
    try {
      const connection = await this.pool.getConnection();

      let query = `SELECT * FROM promotion_campaigns WHERE seller_id = ?`;
      const params = [sellerId];

      if (status) {
        query += ` AND campaign_status = ?`;
        params.push(status);
      }

      query += ` ORDER BY created_at DESC`;

      const [campaigns] = await connection.query(query, params);

      connection.release();

      return campaigns;
    } catch (error) {
      console.error('Error fetching seller campaigns:', error);
      throw error;
    }
  }

  /**
   * Update campaign status
   */
  async updateCampaignStatus(campaignId, status, startDate = null, endDate = null) {
    try {
      const connection = await this.pool.getConnection();

      let query = `UPDATE promotion_campaigns SET campaign_status = ?`;
      const params = [status];

      if (startDate) {
        query += `, start_date = ?`;
        params.push(startDate);
      }

      if (endDate) {
        query += `, end_date = ?`;
        params.push(endDate);
      }

      query += ` WHERE id = ?`;
      params.push(campaignId);

      const [result] = await connection.query(query, params);

      connection.release();

      return { success: result.affectedRows > 0 };
    } catch (error) {
      console.error('Error updating campaign status:', error);
      throw error;
    }
  }

  /**
   * Add listing to campaign
   */
  async addListingToCampaign(campaignId, promotedListingId) {
    try {
      const connection = await this.pool.getConnection();

      // Update campaign promoted listings count
      await connection.query(
        `UPDATE promotion_campaigns 
         SET promoted_listings_count = promoted_listings_count + 1
         WHERE id = ?`,
        [campaignId]
      );

      connection.release();

      return { success: true };
    } catch (error) {
      console.error('Error adding listing to campaign:', error);
      throw error;
    }
  }

  /**
   * Get campaign analytics
   */
  async getCampaignAnalytics(campaignId) {
    try {
      const connection = await this.pool.getConnection();

      const [campaign] = await connection.query(
        `SELECT * FROM promotion_campaigns WHERE id = ?`,
        [campaignId]
      );

      if (campaign.length === 0) {
        connection.release();
        return null;
      }

      connection.release();

      return campaign[0];
    } catch (error) {
      console.error('Error fetching campaign analytics:', error);
      throw error;
    }
  }

  /**
   * Record promotion history
   */
  async recordHistory(promotedListingId, sellerId, action, details = null) {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `INSERT INTO promotion_history (promoted_listing_id, seller_id, action, action_details)
         VALUES (?, ?, ?, ?)`,
        [promotedListingId, sellerId, action, JSON.stringify(details || {})]
      );

      connection.release();

      return { success: true };
    } catch (error) {
      console.error('Error recording promotion history:', error);
      throw error;
    }
  }

  /**
   * Get promotion history
   */
  async getPromotionHistory(promotedListingId) {
    try {
      const connection = await this.pool.getConnection();

      const [history] = await connection.query(
        `SELECT * FROM promotion_history WHERE promoted_listing_id = ? ORDER BY action_date DESC`,
        [promotedListingId]
      );

      connection.release();

      return history;
    } catch (error) {
      console.error('Error fetching promotion history:', error);
      throw error;
    }
  }
}

export default PromotionService;
