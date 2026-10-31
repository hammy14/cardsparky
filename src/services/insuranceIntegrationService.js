/**
 * Insurance Integration Service
 * Handles collectibles insurance partnerships, quotes, coverage options, and claims
 * Tasks: 1285-1287
 */

const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class InsuranceIntegrationService {
  /**
   * Get insurance partners
   * Task 1285: Partner with collectibles insurance
   */
  static async getInsurancePartners() {
    const query = `
      SELECT * FROM insurance_partners 
      WHERE is_active = true
      ORDER BY name
    `;

    try {
      const [rows] = await db.query(query);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch insurance partners: ${error.message}`);
    }
  }

  /**
   * Get insurance partner by ID
   */
  static async getInsurancePartner(partnerId) {
    const query = `SELECT * FROM insurance_partners WHERE id = ?`;

    try {
      const [rows] = await db.query(query, [partnerId]);
      return rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to fetch insurance partner: ${error.message}`);
    }
  }

  /**
   * Create insurance quote
   * Task 1286: Build insurance quote tool
   */
  static async createQuote(userId, quoteData) {
    const quoteId = uuidv4();
    const createdAt = new Date();

    const query = `
      INSERT INTO insurance_quotes (
        id, user_id, partner_id, collection_value, coverage_type,
        deductible, annual_premium, estimated_premium, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      quoteId,
      userId,
      quoteData.partnerId,
      quoteData.collectionValue,
      quoteData.coverageType || 'all_risk',
      quoteData.deductible || 500,
      0,
      quoteData.estimatedPremium || this.calculatePremium(quoteData.collectionValue),
      'pending',
      createdAt,
      createdAt
    ];

    try {
      await db.query(query, values);
      return { id: quoteId, userId, ...quoteData, status: 'pending' };
    } catch (error) {
      throw new Error(`Failed to create quote: ${error.message}`);
    }
  }

  /**
   * Calculate insurance premium
   */
  static calculatePremium(collectionValue) {
    // Base rate: 0.5% of collection value per year
    const baseRate = 0.005;
    return Math.round(collectionValue * baseRate * 100) / 100;
  }

  /**
   * Get quote
   */
  static async getQuote(quoteId) {
    const query = `SELECT * FROM insurance_quotes WHERE id = ?`;

    try {
      const [rows] = await db.query(query, [quoteId]);
      return rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to fetch quote: ${error.message}`);
    }
  }

  /**
   * Get user quotes
   */
  static async getUserQuotes(userId, limit = 50, offset = 0) {
    const query = `
      SELECT iq.*, ip.name as partner_name
      FROM insurance_quotes iq
      JOIN insurance_partners ip ON iq.partner_id = ip.id
      WHERE iq.user_id = ?
      ORDER BY iq.created_at DESC
      LIMIT ? OFFSET ?
    `;

    try {
      const [rows] = await db.query(query, [userId, limit, offset]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch user quotes: ${error.message}`);
    }
  }

  /**
   * Accept quote and create policy
   */
  static async acceptQuote(quoteId) {
    const quote = await this.getQuote(quoteId);
    if (!quote) {
      throw new Error('Quote not found');
    }

    const policyId = uuidv4();
    const query = `
      INSERT INTO insurance_policies (
        id, quote_id, user_id, partner_id, collection_value, coverage_type,
        deductible, annual_premium, status, start_date, end_date, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, DATE_ADD(?, INTERVAL 1 YEAR), ?)
    `;

    const now = new Date();
    const values = [
      policyId,
      quoteId,
      quote.user_id,
      quote.partner_id,
      quote.collection_value,
      quote.coverage_type,
      quote.deductible,
      quote.estimated_premium,
      'active',
      now,
      now,
      now
    ];

    try {
      await db.query(query, values);
      
      // Update quote status
      await db.query('UPDATE insurance_quotes SET status = ? WHERE id = ?', ['accepted', quoteId]);
      
      return { id: policyId, quoteId, status: 'active' };
    } catch (error) {
      throw new Error(`Failed to accept quote: ${error.message}`);
    }
  }

  /**
   * Get insurance policy
   */
  static async getPolicy(policyId) {
    const query = `SELECT * FROM insurance_policies WHERE id = ?`;

    try {
      const [rows] = await db.query(query, [policyId]);
      return rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to fetch policy: ${error.message}`);
    }
  }

  /**
   * Get user policies
   */
  static async getUserPolicies(userId, limit = 50, offset = 0) {
    const query = `
      SELECT ip.*, ip2.name as partner_name
      FROM insurance_policies ip
      JOIN insurance_partners ip2 ON ip.partner_id = ip2.id
      WHERE ip.user_id = ?
      ORDER BY ip.created_at DESC
      LIMIT ? OFFSET ?
    `;

    try {
      const [rows] = await db.query(query, [userId, limit, offset]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch user policies: ${error.message}`);
    }
  }

  /**
   * Get coverage options
   * Task 1287: Implement coverage options
   */
  static async getCoverageOptions(partnerId) {
    const query = `
      SELECT * FROM insurance_coverage_options 
      WHERE partner_id = ?
      ORDER BY name
    `;

    try {
      const [rows] = await db.query(query, [partnerId]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch coverage options: ${error.message}`);
    }
  }

  /**
   * Get all coverage options
   */
  static async getAllCoverageOptions() {
    const query = `
      SELECT * FROM insurance_coverage_options 
      ORDER BY partner_id, name
    `;

    try {
      const [rows] = await db.query(query);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch all coverage options: ${error.message}`);
    }
  }

  /**
   * Add coverage to policy
   */
  static async addCoverageToPolicy(policyId, coverageOptionId) {
    const coverageId = uuidv4();
    const query = `
      INSERT INTO policy_coverages (
        id, policy_id, coverage_option_id, added_at
      ) VALUES (?, ?, ?, ?)
    `;

    const values = [coverageId, policyId, coverageOptionId, new Date()];

    try {
      await db.query(query, values);
      return { id: coverageId, policyId, coverageOptionId };
    } catch (error) {
      throw new Error(`Failed to add coverage to policy: ${error.message}`);
    }
  }

  /**
   * Get policy coverages
   */
  static async getPolicyCoverages(policyId) {
    const query = `
      SELECT ico.* FROM insurance_coverage_options ico
      JOIN policy_coverages pc ON ico.id = pc.coverage_option_id
      WHERE pc.policy_id = ?
      ORDER BY ico.name
    `;

    try {
      const [rows] = await db.query(query, [policyId]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch policy coverages: ${error.message}`);
    }
  }

  /**
   * Create insurance claim
   * Task 1288: Build insurance claim support (bonus task)
   */
  static async createClaim(userId, claimData) {
    const claimId = uuidv4();
    const createdAt = new Date();

    const query = `
      INSERT INTO insurance_claims (
        id, user_id, policy_id, claim_type, claim_amount, description,
        incident_date, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      claimId,
      userId,
      claimData.policyId,
      claimData.claimType,
      claimData.claimAmount,
      claimData.description || null,
      claimData.incidentDate,
      'submitted',
      createdAt,
      createdAt
    ];

    try {
      await db.query(query, values);
      return { id: claimId, userId, ...claimData, status: 'submitted' };
    } catch (error) {
      throw new Error(`Failed to create claim: ${error.message}`);
    }
  }

  /**
   * Get claim
   */
  static async getClaim(claimId) {
    const query = `SELECT * FROM insurance_claims WHERE id = ?`;

    try {
      const [rows] = await db.query(query, [claimId]);
      return rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to fetch claim: ${error.message}`);
    }
  }

  /**
   * Get user claims
   */
  static async getUserClaims(userId, limit = 50, offset = 0) {
    const query = `
      SELECT * FROM insurance_claims 
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `;

    try {
      const [rows] = await db.query(query, [userId, limit, offset]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch user claims: ${error.message}`);
    }
  }

  /**
   * Update claim status
   */
  static async updateClaimStatus(claimId, status, notes = null) {
    const query = `
      UPDATE insurance_claims 
      SET status = ?, notes = ?, updated_at = ?
      WHERE id = ?
    `;

    const values = [status, notes, new Date(), claimId];

    try {
      await db.query(query, values);
      return this.getClaim(claimId);
    } catch (error) {
      throw new Error(`Failed to update claim status: ${error.message}`);
    }
  }

  /**
   * Add claim document
   */
  static async addClaimDocument(claimId, documentData) {
    const documentId = uuidv4();
    const query = `
      INSERT INTO claim_documents (
        id, claim_id, document_type, file_url, uploaded_at
      ) VALUES (?, ?, ?, ?, ?)
    `;

    const values = [documentId, claimId, documentData.documentType, documentData.fileUrl, new Date()];

    try {
      await db.query(query, values);
      return { id: documentId, claimId, ...documentData };
    } catch (error) {
      throw new Error(`Failed to add claim document: ${error.message}`);
    }
  }

  /**
   * Get claim documents
   */
  static async getClaimDocuments(claimId) {
    const query = `
      SELECT * FROM claim_documents 
      WHERE claim_id = ?
      ORDER BY uploaded_at DESC
    `;

    try {
      const [rows] = await db.query(query, [claimId]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch claim documents: ${error.message}`);
    }
  }

  /**
   * Update policy collection value
   */
  static async updatePolicyCollectionValue(policyId, newValue) {
    const query = `
      UPDATE insurance_policies 
      SET collection_value = ?, updated_at = ?
      WHERE id = ?
    `;

    const values = [newValue, new Date(), policyId];

    try {
      await db.query(query, values);
      return this.getPolicy(policyId);
    } catch (error) {
      throw new Error(`Failed to update policy collection value: ${error.message}`);
    }
  }

  /**
   * Renew policy
   */
  static async renewPolicy(policyId) {
    const policy = await this.getPolicy(policyId);
    if (!policy) {
      throw new Error('Policy not found');
    }

    const newPolicyId = uuidv4();
    const now = new Date();
    const query = `
      INSERT INTO insurance_policies (
        id, quote_id, user_id, partner_id, collection_value, coverage_type,
        deductible, annual_premium, status, start_date, end_date, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, DATE_ADD(?, INTERVAL 1 YEAR), ?)
    `;

    const values = [
      newPolicyId,
      policy.quote_id,
      policy.user_id,
      policy.partner_id,
      policy.collection_value,
      policy.coverage_type,
      policy.deductible,
      policy.annual_premium,
      'active',
      now,
      now,
      now
    ];

    try {
      await db.query(query, values);
      
      // Update old policy status
      await db.query('UPDATE insurance_policies SET status = ? WHERE id = ?', ['expired', policyId]);
      
      return { id: newPolicyId, status: 'active' };
    } catch (error) {
      throw new Error(`Failed to renew policy: ${error.message}`);
    }
  }
}

module.exports = InsuranceIntegrationService;
