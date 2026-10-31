/**
 * Buyer Protection Service
 * Task 1234: Buyer protection program
 */

import mysql from 'mysql2/promise';

class BuyerProtectionService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Create buyer protection claim
   */
  async createClaim(buyerId, orderId, claimType, description, evidence = []) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `INSERT INTO buyer_protection_claims (buyer_id, order_id, claim_type, description, evidence, status, created_at)
         VALUES (?, ?, ?, ?, ?, 'pending', NOW())`,
        [buyerId, orderId, claimType, description, JSON.stringify(evidence)]
      );

      connection.release();

      return {
        claimId: result.insertId,
        buyerId,
        orderId,
        claimType,
        status: 'pending',
        createdAt: new Date()
      };
    } catch (error) {
      console.error('Error creating protection claim:', error);
      throw error;
    }
  }

  /**
   * Get buyer claims
   */
  async getBuyerClaims(buyerId) {
    try {
      const connection = await this.pool.getConnection();

      const [claims] = await connection.query(
        `SELECT * FROM buyer_protection_claims WHERE buyer_id = ? ORDER BY created_at DESC`,
        [buyerId]
      );

      connection.release();

      return claims.map(c => ({
        ...c,
        evidence: JSON.parse(c.evidence)
      }));
    } catch (error) {
      console.error('Error fetching buyer claims:', error);
      throw error;
    }
  }

  /**
   * Get claim details
   */
  async getClaimDetails(claimId) {
    try {
      const connection = await this.pool.getConnection();

      const [claims] = await connection.query(
        `SELECT * FROM buyer_protection_claims WHERE id = ?`,
        [claimId]
      );

      connection.release();

      if (claims.length === 0) {
        return null;
      }

      const claim = claims[0];
      return {
        ...claim,
        evidence: JSON.parse(claim.evidence)
      };
    } catch (error) {
      console.error('Error fetching claim details:', error);
      throw error;
    }
  }

  /**
   * Approve claim
   */
  async approveClaim(claimId, refundAmount, notes = '') {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `UPDATE buyer_protection_claims SET status = 'approved', refund_amount = ?, notes = ?, resolved_at = NOW() WHERE id = ?`,
        [refundAmount, notes, claimId]
      );

      connection.release();

      return { success: true, claimId, refundAmount };
    } catch (error) {
      console.error('Error approving claim:', error);
      throw error;
    }
  }

  /**
   * Reject claim
   */
  async rejectClaim(claimId, reason = '') {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `UPDATE buyer_protection_claims SET status = 'rejected', notes = ?, resolved_at = NOW() WHERE id = ?`,
        [reason, claimId]
      );

      connection.release();

      return { success: true, claimId };
    } catch (error) {
      console.error('Error rejecting claim:', error);
      throw error;
    }
  }

  /**
   * Get protection coverage
   */
  async getProtectionCoverage(buyerId) {
    try {
      const connection = await this.pool.getConnection();

      const [coverage] = await connection.query(
        `SELECT 
          COUNT(*) as total_purchases,
          SUM(CASE WHEN status = 'approved' THEN refund_amount ELSE 0 END) as total_refunded,
          COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_claims,
          COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_claims
         FROM buyer_protection_claims WHERE buyer_id = ?`,
        [buyerId]
      );

      connection.release();

      return coverage[0];
    } catch (error) {
      console.error('Error fetching protection coverage:', error);
      throw error;
    }
  }

  /**
   * Get protection statistics
   */
  async getProtectionStatistics() {
    try {
      const connection = await this.pool.getConnection();

      const [stats] = await connection.query(
        `SELECT 
          COUNT(*) as total_claims,
          COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_claims,
          COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected_claims,
          COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_claims,
          SUM(CASE WHEN status = 'approved' THEN refund_amount ELSE 0 END) as total_refunded,
          AVG(CASE WHEN status = 'approved' THEN refund_amount ELSE NULL END) as avg_refund
         FROM buyer_protection_claims`
      );

      connection.release();

      return stats[0];
    } catch (error) {
      console.error('Error fetching protection statistics:', error);
      throw error;
    }
  }
}

export default BuyerProtectionService;
