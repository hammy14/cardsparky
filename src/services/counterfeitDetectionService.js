/**
 * Counterfeit Detection Service
 * Task 1233 & 1237: Flag potential counterfeits and counterfeit detection
 */

import mysql from 'mysql2/promise';

class CounterfeitDetectionService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Analyze card for counterfeit indicators
   */
  async analyzeCard(cardData) {
    try {
      const indicators = [];
      let riskScore = 0;

      // Check 1: Grade inconsistency
      if (cardData.subGrades) {
        const grades = Object.values(cardData.subGrades);
        const avgGrade = grades.reduce((a, b) => a + b, 0) / grades.length;
        const variance = Math.max(...grades) - Math.min(...grades);

        if (variance > 2) {
          indicators.push({
            type: 'grade_inconsistency',
            severity: 'medium',
            description: 'Significant variance in sub-grades',
            variance
          });
          riskScore += 15;
        }
      }

      // Check 2: Unusual pricing
      if (cardData.estimatedValue && cardData.marketPrice) {
        const priceDiff = Math.abs(cardData.estimatedValue - cardData.marketPrice) / cardData.marketPrice;
        if (priceDiff > 0.5) {
          indicators.push({
            type: 'price_anomaly',
            severity: 'high',
            description: 'Price significantly differs from market',
            priceDiff: (priceDiff * 100).toFixed(1) + '%'
          });
          riskScore += 25;
        }
      }

      // Check 3: Cert number format
      if (cardData.certNumber) {
        if (!this.validateCertFormat(cardData.certNumber, cardData.grader)) {
          indicators.push({
            type: 'invalid_cert_format',
            severity: 'high',
            description: 'Certificate number format invalid',
            certNumber: cardData.certNumber
          });
          riskScore += 30;
        }
      }

      // Check 4: Duplicate cert numbers
      if (cardData.certNumber && cardData.grader) {
        const isDuplicate = await this.checkDuplicateCert(cardData.certNumber, cardData.grader);
        if (isDuplicate) {
          indicators.push({
            type: 'duplicate_cert',
            severity: 'critical',
            description: 'Certificate number already registered'
          });
          riskScore += 50;
        }
      }

      // Check 5: Seller history
      if (cardData.sellerId) {
        const sellerRisk = await this.getSellerRiskScore(cardData.sellerId);
        if (sellerRisk > 30) {
          indicators.push({
            type: 'seller_risk',
            severity: 'medium',
            description: 'Seller has history of flagged items',
            sellerRiskScore: sellerRisk
          });
          riskScore += 20;
        }
      }

      // Check 6: Image analysis (placeholder for ML model)
      if (cardData.imageUrl) {
        const imageRisk = await this.analyzeCardImage(cardData.imageUrl);
        if (imageRisk > 0) {
          indicators.push({
            type: 'image_anomaly',
            severity: 'medium',
            description: 'Image analysis detected anomalies',
            imageRiskScore: imageRisk
          });
          riskScore += imageRisk;
        }
      }

      return {
        riskScore: Math.min(100, riskScore),
        riskLevel: this.getRiskLevel(riskScore),
        indicators,
        recommendation: this.getRecommendation(riskScore)
      };
    } catch (error) {
      console.error('Error analyzing card:', error);
      throw error;
    }
  }

  /**
   * Validate certificate number format
   */
  validateCertFormat(certNumber, grader) {
    const formats = {
      'PSA': /^\d{8}$/,
      'BGS': /^\d{8}$/,
      'SGC': /^\d{7}$/,
      'CGC': /^\d{8}$/
    };

    const format = formats[grader];
    return format ? format.test(certNumber) : false;
  }

  /**
   * Check for duplicate certificate
   */
  async checkDuplicateCert(certNumber, grader) {
    try {
      const connection = await this.pool.getConnection();

      const tableName = `${grader.toLowerCase()}_certificates`;

      const [certs] = await connection.query(
        `SELECT COUNT(*) as count FROM ${tableName} WHERE cert_number = ?`,
        [certNumber]
      );

      connection.release();

      return certs[0].count > 1;
    } catch (error) {
      console.error('Error checking duplicate cert:', error);
      return false;
    }
  }

  /**
   * Get seller risk score
   */
  async getSellerRiskScore(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [flags] = await connection.query(
        `SELECT COUNT(*) as count FROM cert_flags 
         WHERE seller_id = ? AND flagged_at > DATE_SUB(NOW(), INTERVAL 90 DAY)`,
        [sellerId]
      );

      connection.release();

      return Math.min(100, flags[0].count * 10);
    } catch (error) {
      console.error('Error getting seller risk score:', error);
      return 0;
    }
  }

  /**
   * Analyze card image for anomalies
   */
  async analyzeCardImage(imageUrl) {
    // Placeholder for ML-based image analysis
    // In production, this would call a computer vision API
    return 0;
  }

  /**
   * Get risk level
   */
  getRiskLevel(riskScore) {
    if (riskScore >= 70) return 'critical';
    if (riskScore >= 50) return 'high';
    if (riskScore >= 30) return 'medium';
    if (riskScore >= 10) return 'low';
    return 'minimal';
  }

  /**
   * Get recommendation
   */
  getRecommendation(riskScore) {
    if (riskScore >= 70) return 'Do not purchase - High counterfeit risk';
    if (riskScore >= 50) return 'Verify with grader before purchase';
    if (riskScore >= 30) return 'Request additional documentation';
    if (riskScore >= 10) return 'Proceed with caution';
    return 'Safe to purchase';
  }

  /**
   * Flag card as counterfeit
   */
  async flagAsCounterfeit(cardId, reason, evidence) {
    try {
      const connection = await this.pool.getConnection();

      const [result] = await connection.query(
        `INSERT INTO counterfeit_flags (card_id, reason, evidence, flagged_at)
         VALUES (?, ?, ?, NOW())`,
        [cardId, reason, JSON.stringify(evidence)]
      );

      connection.release();

      return {
        flagId: result.insertId,
        cardId,
        reason
      };
    } catch (error) {
      console.error('Error flagging card:', error);
      throw error;
    }
  }

  /**
   * Get counterfeit report
   */
  async getCounterfeitReport(cardId) {
    try {
      const connection = await this.pool.getConnection();

      const [report] = await connection.query(
        `SELECT * FROM counterfeit_flags WHERE card_id = ? ORDER BY flagged_at DESC`,
        [cardId]
      );

      connection.release();

      return report.map(r => ({
        ...r,
        evidence: JSON.parse(r.evidence)
      }));
    } catch (error) {
      console.error('Error fetching counterfeit report:', error);
      throw error;
    }
  }
}

export default CounterfeitDetectionService;
