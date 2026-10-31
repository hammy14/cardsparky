/**
 * Advanced Marketplace Service
 * Task 1318: Auction format
 * Task 1319: Best Offer negotiation
 * Task 1320: Combined shipping program
 * Task 1321: Fulfillment center option
 * Task 1322: Authentication center
 * Task 1323: International marketplace
 */

import mysql from 'mysql2/promise';

class AdvancedMarketplaceService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Create auction listing
   */
  async createAuction(sellerId, cardId, startingBid, reservePrice, duration, title, description) {
    try {
      const connection = await this.pool.getConnection();
      const endTime = new Date(Date.now() + duration * 60 * 60 * 1000);
      
      const [result] = await connection.query(
        `INSERT INTO auctions (seller_id, card_id, starting_bid, reserve_price, current_bid, end_time, title, description, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', NOW())`,
        [sellerId, cardId, startingBid, reservePrice, startingBid, endTime, title, description]
      );
      
      connection.release();
      return { id: result.insertId, status: 'active' };
    } catch (error) {
      console.error('Error creating auction:', error);
      throw error;
    }
  }

  /**
   * Place auction bid
   */
  async placeBid(auctionId, bidderId, bidAmount) {
    try {
      const connection = await this.pool.getConnection();
      
      // Check auction status
      const [auction] = await connection.query(
        `SELECT current_bid, reserve_price, end_time FROM auctions WHERE id = ?`,
        [auctionId]
      );
      
      if (!auction[0]) {
        throw new Error('Auction not found');
      }

      if (new Date() > new Date(auction[0].end_time)) {
        throw new Error('Auction has ended');
      }

      if (bidAmount <= auction[0].current_bid) {
        throw new Error('Bid must be higher than current bid');
      }

      // Place bid
      const [result] = await connection.query(
        `INSERT INTO auction_bids (auction_id, bidder_id, bid_amount, created_at)
         VALUES (?, ?, ?, NOW())`,
        [auctionId, bidderId, bidAmount]
      );

      // Update auction current bid
      await connection.query(
        `UPDATE auctions SET current_bid = ? WHERE id = ?`,
        [bidAmount, auctionId]
      );

      connection.release();
      return { id: result.insertId, bid_amount: bidAmount };
    } catch (error) {
      console.error('Error placing bid:', error);
      throw error;
    }
  }

  /**
   * Get auction details
   */
  async getAuctionDetails(auctionId) {
    try {
      const connection = await this.pool.getConnection();
      const [auction] = await connection.query(
        `SELECT * FROM auctions WHERE id = ?`,
        [auctionId]
      );
      
      if (auction[0]) {
        const [bids] = await connection.query(
          `SELECT bidder_id, bid_amount, created_at FROM auction_bids WHERE auction_id = ? ORDER BY bid_amount DESC`,
          [auctionId]
        );
        auction[0].bids = bids;
      }
      
      connection.release();
      return auction[0] || null;
    } catch (error) {
      console.error('Error fetching auction details:', error);
      throw error;
    }
  }

  /**
   * Create best offer request
   */
  async createBestOfferRequest(listingId, buyerId, offerPrice, message = null) {
    try {
      const connection = await this.pool.getConnection();
      
      const [result] = await connection.query(
        `INSERT INTO best_offers (listing_id, buyer_id, offer_price, message, status, created_at)
         VALUES (?, ?, ?, ?, 'pending', NOW())`,
        [listingId, buyerId, offerPrice, message]
      );
      
      connection.release();
      return { id: result.insertId, status: 'pending' };
    } catch (error) {
      console.error('Error creating best offer request:', error);
      throw error;
    }
  }

  /**
   * Respond to best offer
   */
  async respondToBestOffer(offerId, response, counterOffer = null) {
    try {
      const connection = await this.pool.getConnection();
      
      const status = response === 'accept' ? 'accepted' : response === 'reject' ? 'rejected' : 'countered';
      
      await connection.query(
        `UPDATE best_offers SET status = ?, counter_offer = ?, responded_at = NOW() WHERE id = ?`,
        [status, counterOffer, offerId]
      );
      
      connection.release();
      return { success: true, status };
    } catch (error) {
      console.error('Error responding to best offer:', error);
      throw error;
    }
  }

  /**
   * Get best offers for listing
   */
  async getBestOffersForListing(listingId) {
    try {
      const connection = await this.pool.getConnection();
      const [offers] = await connection.query(
        `SELECT id, buyer_id, offer_price, message, status, counter_offer, created_at 
         FROM best_offers 
         WHERE listing_id = ? 
         ORDER BY created_at DESC`,
        [listingId]
      );
      connection.release();
      return offers;
    } catch (error) {
      console.error('Error fetching best offers:', error);
      throw error;
    }
  }

  /**
   * Create combined shipping order
   */
  async createCombinedShippingOrder(buyerId, listingIds, shippingAddress) {
    try {
      const connection = await this.pool.getConnection();
      
      const [result] = await connection.query(
        `INSERT INTO combined_shipping_orders (buyer_id, shipping_address, status, created_at)
         VALUES (?, ?, 'pending', NOW())`,
        [buyerId, JSON.stringify(shippingAddress)]
      );

      // Add listings to order
      for (const listingId of listingIds) {
        await connection.query(
          `INSERT INTO combined_shipping_items (order_id, listing_id) VALUES (?, ?)`,
          [result.insertId, listingId]
        );
      }

      connection.release();
      return { id: result.insertId, status: 'pending' };
    } catch (error) {
      console.error('Error creating combined shipping order:', error);
      throw error;
    }
  }

  /**
   * Get fulfillment centers
   */
  async getFulfillmentCenters() {
    try {
      const connection = await this.pool.getConnection();
      const [centers] = await connection.query(
        `SELECT id, name, location, capacity, current_inventory, is_active FROM fulfillment_centers WHERE is_active = true`
      );
      connection.release();
      return centers;
    } catch (error) {
      console.error('Error fetching fulfillment centers:', error);
      throw error;
    }
  }

  /**
   * Send to fulfillment center
   */
  async sendToFulfillmentCenter(sellerId, cardIds, centerId) {
    try {
      const connection = await this.pool.getConnection();
      
      const [result] = await connection.query(
        `INSERT INTO fulfillment_shipments (seller_id, fulfillment_center_id, card_count, status, created_at)
         VALUES (?, ?, ?, 'in_transit', NOW())`,
        [sellerId, centerId, cardIds.length]
      );

      // Add cards to shipment
      for (const cardId of cardIds) {
        await connection.query(
          `INSERT INTO fulfillment_items (shipment_id, card_id) VALUES (?, ?)`,
          [result.insertId, cardId]
        );
      }

      connection.release();
      return { id: result.insertId, status: 'in_transit' };
    } catch (error) {
      console.error('Error sending to fulfillment center:', error);
      throw error;
    }
  }

  /**
   * Get authentication center info
   */
  async getAuthenticationCenterInfo() {
    try {
      const connection = await this.pool.getConnection();
      const [info] = await connection.query(
        `SELECT * FROM authentication_centers WHERE is_active = true LIMIT 1`
      );
      connection.release();
      return info[0] || null;
    } catch (error) {
      console.error('Error fetching authentication center info:', error);
      throw error;
    }
  }

  /**
   * Submit card for authentication
   */
  async submitForAuthentication(cardId, sellerId, serviceType = 'standard') {
    try {
      const connection = await this.pool.getConnection();
      
      const [result] = await connection.query(
        `INSERT INTO authentication_submissions (card_id, seller_id, service_type, status, created_at)
         VALUES (?, ?, ?, 'submitted', NOW())`,
        [cardId, sellerId, serviceType]
      );
      
      connection.release();
      return { id: result.insertId, status: 'submitted' };
    } catch (error) {
      console.error('Error submitting for authentication:', error);
      throw error;
    }
  }

  /**
   * Get international marketplace regions
   */
  async getInternationalMarketplaceRegions() {
    try {
      const connection = await this.pool.getConnection();
      const [regions] = await connection.query(
        `SELECT id, region_code, region_name, currency, language, is_active FROM marketplace_regions WHERE is_active = true`
      );
      connection.release();
      return regions;
    } catch (error) {
      console.error('Error fetching marketplace regions:', error);
      throw error;
    }
  }

  /**
   * Get regional marketplace stats
   */
  async getRegionalMarketplaceStats(regionCode) {
    try {
      const connection = await this.pool.getConnection();
      const [stats] = await connection.query(
        `SELECT * FROM regional_marketplace_stats WHERE region_code = ?`,
        [regionCode]
      );
      connection.release();
      return stats[0] || null;
    } catch (error) {
      console.error('Error fetching regional marketplace stats:', error);
      throw error;
    }
  }
}

export default AdvancedMarketplaceService;
