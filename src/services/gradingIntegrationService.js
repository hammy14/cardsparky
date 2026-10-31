/**
 * Grading Integration Service
 * Handles grading company partnerships, submission workflows, pricing, and tracking
 * Tasks: 1281-1284
 */

const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class GradingIntegrationService {
  /**
   * Create grading submission
   * Task 1281: Build grading submission workflow
   */
  static async createSubmission(userId, submissionData) {
    const submissionId = uuidv4();
    const createdAt = new Date();

    const query = `
      INSERT INTO grading_submissions (
        id, user_id, grading_company, card_count, service_level,
        total_cost, status, tracking_number, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      submissionId,
      userId,
      submissionData.gradingCompany,
      submissionData.cardCount,
      submissionData.serviceLevel || 'standard',
      submissionData.totalCost,
      'pending',
      null,
      createdAt,
      createdAt
    ];

    try {
      await db.query(query, values);
      return { id: submissionId, userId, ...submissionData, status: 'pending' };
    } catch (error) {
      throw new Error(`Failed to create submission: ${error.message}`);
    }
  }

  /**
   * Add card to submission
   */
  static async addCardToSubmission(submissionId, cardData) {
    const cardId = uuidv4();
    const query = `
      INSERT INTO submission_cards (
        id, submission_id, card_number, player_name, year, set_name,
        condition, notes, added_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      cardId,
      submissionId,
      cardData.cardNumber,
      cardData.playerName,
      cardData.year,
      cardData.setName,
      cardData.condition || null,
      cardData.notes || null,
      new Date()
    ];

    try {
      await db.query(query, values);
      return { id: cardId, submissionId, ...cardData };
    } catch (error) {
      throw new Error(`Failed to add card to submission: ${error.message}`);
    }
  }

  /**
   * Get submission
   */
  static async getSubmission(submissionId) {
    const query = `SELECT * FROM grading_submissions WHERE id = ?`;

    try {
      const [rows] = await db.query(query, [submissionId]);
      return rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to fetch submission: ${error.message}`);
    }
  }

  /**
   * Get submission cards
   */
  static async getSubmissionCards(submissionId) {
    const query = `
      SELECT * FROM submission_cards 
      WHERE submission_id = ?
      ORDER BY added_at ASC
    `;

    try {
      const [rows] = await db.query(query, [submissionId]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch submission cards: ${error.message}`);
    }
  }

  /**
   * Get partnership pricing
   * Task 1282: Implement partnership pricing
   */
  static async getPartnershipPricing(gradingCompany, serviceLevel) {
    const query = `
      SELECT * FROM grading_partnership_pricing 
      WHERE grading_company = ? AND service_level = ?
    `;

    try {
      const [rows] = await db.query(query, [gradingCompany, serviceLevel]);
      return rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to fetch partnership pricing: ${error.message}`);
    }
  }

  /**
   * Get all partnership pricing
   */
  static async getAllPartnershipPricing() {
    const query = `
      SELECT * FROM grading_partnership_pricing 
      ORDER BY grading_company, service_level
    `;

    try {
      const [rows] = await db.query(query);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch all partnership pricing: ${error.message}`);
    }
  }

  /**
   * Calculate submission cost
   */
  static async calculateSubmissionCost(gradingCompany, cardCount, serviceLevel) {
    const pricing = await this.getPartnershipPricing(gradingCompany, serviceLevel);
    if (!pricing) {
      throw new Error('Pricing not found for this combination');
    }

    const costPerCard = pricing.cost_per_card;
    const totalCost = cardCount * costPerCard;

    return {
      costPerCard,
      cardCount,
      totalCost,
      serviceLevel,
      gradingCompany,
      estimatedTurnaround: pricing.estimated_turnaround_days
    };
  }

  /**
   * Track submission
   * Task 1283: Build submission tracking
   */
  static async trackSubmission(submissionId) {
    const submission = await this.getSubmission(submissionId);
    if (!submission) {
      throw new Error('Submission not found');
    }

    const query = `
      SELECT * FROM submission_tracking 
      WHERE submission_id = ?
      ORDER BY updated_at DESC
    `;

    try {
      const [rows] = await db.query(query, [submissionId]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to track submission: ${error.message}`);
    }
  }

  /**
   * Update submission status
   */
  static async updateSubmissionStatus(submissionId, status, trackingNumber = null) {
    const trackingId = uuidv4();
    const query = `
      INSERT INTO submission_tracking (
        id, submission_id, status, tracking_number, updated_at
      ) VALUES (?, ?, ?, ?, ?)
    `;

    const values = [trackingId, submissionId, status, trackingNumber, new Date()];

    try {
      await db.query(query, values);
      
      // Update main submission record
      const updateQuery = `
        UPDATE grading_submissions 
        SET status = ?, tracking_number = ?, updated_at = ?
        WHERE id = ?
      `;
      await db.query(updateQuery, [status, trackingNumber, new Date(), submissionId]);
      
      return { id: trackingId, submissionId, status, trackingNumber };
    } catch (error) {
      throw new Error(`Failed to update submission status: ${error.message}`);
    }
  }

  /**
   * Get user submissions
   */
  static async getUserSubmissions(userId, limit = 50, offset = 0) {
    const query = `
      SELECT * FROM grading_submissions 
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `;

    try {
      const [rows] = await db.query(query, [userId, limit, offset]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch user submissions: ${error.message}`);
    }
  }

  /**
   * Grade and list workflow
   * Task 1284: Implement Grade and List workflow
   */
  static async createGradeAndListOrder(userId, orderData) {
    const orderId = uuidv4();
    const createdAt = new Date();

    const query = `
      INSERT INTO grade_and_list_orders (
        id, user_id, grading_company, card_count, service_level,
        listing_platform, reserve_price, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      orderId,
      userId,
      orderData.gradingCompany,
      orderData.cardCount,
      orderData.serviceLevel || 'standard',
      orderData.listingPlatform || 'ebay',
      orderData.reservePrice || 0,
      'pending',
      createdAt,
      createdAt
    ];

    try {
      await db.query(query, values);
      return { id: orderId, userId, ...orderData, status: 'pending' };
    } catch (error) {
      throw new Error(`Failed to create grade and list order: ${error.message}`);
    }
  }

  /**
   * Add card to grade and list order
   */
  static async addCardToGradeAndListOrder(orderId, cardData) {
    const cardId = uuidv4();
    const query = `
      INSERT INTO grade_and_list_cards (
        id, order_id, card_number, player_name, year, set_name,
        condition, estimated_grade, listing_title, added_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      cardId,
      orderId,
      cardData.cardNumber,
      cardData.playerName,
      cardData.year,
      cardData.setName,
      cardData.condition || null,
      cardData.estimatedGrade || null,
      cardData.listingTitle || null,
      new Date()
    ];

    try {
      await db.query(query, values);
      return { id: cardId, orderId, ...cardData };
    } catch (error) {
      throw new Error(`Failed to add card to grade and list order: ${error.message}`);
    }
  }

  /**
   * Get grade and list order
   */
  static async getGradeAndListOrder(orderId) {
    const query = `SELECT * FROM grade_and_list_orders WHERE id = ?`;

    try {
      const [rows] = await db.query(query, [orderId]);
      return rows[0] || null;
    } catch (error) {
      throw new Error(`Failed to fetch grade and list order: ${error.message}`);
    }
  }

  /**
   * Get grade and list order cards
   */
  static async getGradeAndListOrderCards(orderId) {
    const query = `
      SELECT * FROM grade_and_list_cards 
      WHERE order_id = ?
      ORDER BY added_at ASC
    `;

    try {
      const [rows] = await db.query(query, [orderId]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch grade and list order cards: ${error.message}`);
    }
  }

  /**
   * Update grade and list order status
   */
  static async updateGradeAndListOrderStatus(orderId, status, listingUrl = null) {
    const query = `
      UPDATE grade_and_list_orders 
      SET status = ?, listing_url = ?, updated_at = ?
      WHERE id = ?
    `;

    const values = [status, listingUrl, new Date(), orderId];

    try {
      await db.query(query, values);
      return this.getGradeAndListOrder(orderId);
    } catch (error) {
      throw new Error(`Failed to update grade and list order status: ${error.message}`);
    }
  }

  /**
   * Get user grade and list orders
   */
  static async getUserGradeAndListOrders(userId, limit = 50, offset = 0) {
    const query = `
      SELECT * FROM grade_and_list_orders 
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `;

    try {
      const [rows] = await db.query(query, [userId, limit, offset]);
      return rows;
    } catch (error) {
      throw new Error(`Failed to fetch user grade and list orders: ${error.message}`);
    }
  }

  /**
   * Get grading companies
   */
  static async getGradingCompanies() {
    const query = `
      SELECT DISTINCT grading_company FROM grading_partnership_pricing
      ORDER BY grading_company
    `;

    try {
      const [rows] = await db.query(query);
      return rows.map(row => row.grading_company);
    } catch (error) {
      throw new Error(`Failed to fetch grading companies: ${error.message}`);
    }
  }

  /**
   * Get service levels for company
   */
  static async getServiceLevels(gradingCompany) {
    const query = `
      SELECT DISTINCT service_level FROM grading_partnership_pricing
      WHERE grading_company = ?
      ORDER BY service_level
    `;

    try {
      const [rows] = await db.query(query, [gradingCompany]);
      return rows.map(row => row.service_level);
    } catch (error) {
      throw new Error(`Failed to fetch service levels: ${error.message}`);
    }
  }
}

module.exports = GradingIntegrationService;
