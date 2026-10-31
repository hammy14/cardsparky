/**
 * AI Grading Service
 * Task 1318: Improve AI Card Grading Model Accuracy
 */

import mysql from 'mysql2/promise';

class AIGradingService {
  constructor() {
    this.pool = null;
    this.modelVersion = '2.0';
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Grade card using AI model
   */
  async gradeCard(cardData) {
    try {
      const connection = await this.pool.getConnection();

      // Extract card features
      const features = this.extractFeatures(cardData);

      // Run through AI model
      const prediction = this.predictGrade(features);

      // Get confidence score
      const confidence = this.calculateConfidence(features, prediction);

      // Get sub-grades
      const subGrades = this.calculateSubGrades(features);

      // Record grading
      const [result] = await connection.query(
        `INSERT INTO ai_gradings (card_data, predicted_grade, confidence_score, sub_grades, model_version, created_at)
         VALUES (?, ?, ?, ?, ?, NOW())`,
        [JSON.stringify(cardData), prediction.grade, confidence, JSON.stringify(subGrades), this.modelVersion]
      );

      connection.release();

      return {
        gradingId: result.insertId,
        predictedGrade: prediction.grade,
        gradeRange: prediction.range,
        confidence,
        subGrades,
        recommendation: this.getRecommendation(prediction.grade, confidence)
      };
    } catch (error) {
      console.error('Error grading card:', error);
      throw error;
    }
  }

  /**
   * Extract features from card image/data
   */
  extractFeatures(cardData) {
    return {
      corners: cardData.corners || 'unknown', // sharp, slightly_worn, worn, heavily_worn
      edges: cardData.edges || 'unknown',
      surface: cardData.surface || 'unknown',
      centering: cardData.centering || 'unknown', // perfect, excellent, very_good, good, fair, poor
      color: cardData.color || 'unknown',
      print: cardData.print || 'unknown',
      cardYear: cardData.cardYear || null,
      cardSet: cardData.cardSet || null,
      playerName: cardData.playerName || null,
      cardType: cardData.cardType || 'standard'
    };
  }

  /**
   * Predict grade using AI model
   */
  predictGrade(features) {
    // Simplified AI model - in production, this would use a trained ML model
    let score = 50; // Base score

    // Corners (0-25 points)
    const cornerScores = {
      'sharp': 25,
      'slightly_worn': 20,
      'worn': 15,
      'heavily_worn': 5
    };
    score += cornerScores[features.corners] || 10;

    // Edges (0-20 points)
    const edgeScores = {
      'sharp': 20,
      'slightly_worn': 15,
      'worn': 10,
      'heavily_worn': 3
    };
    score += edgeScores[features.edges] || 8;

    // Surface (0-20 points)
    const surfaceScores = {
      'flawless': 20,
      'excellent': 18,
      'very_good': 15,
      'good': 10,
      'fair': 5,
      'poor': 1
    };
    score += surfaceScores[features.surface] || 8;

    // Centering (0-15 points)
    const centeringScores = {
      'perfect': 15,
      'excellent': 13,
      'very_good': 11,
      'good': 8,
      'fair': 4,
      'poor': 1
    };
    score += centeringScores[features.centering] || 6;

    // Normalize to 1-10 scale
    const grade = Math.min(10, Math.max(1, score / 10));

    return {
      grade: parseFloat(grade.toFixed(1)),
      range: this.getGradeRange(grade)
    };
  }

  /**
   * Get grade range description
   */
  getGradeRange(grade) {
    if (grade >= 9.5) return 'Gem Mint';
    if (grade >= 9) return 'Mint';
    if (grade >= 8.5) return 'Near Mint/Mint';
    if (grade >= 8) return 'Near Mint';
    if (grade >= 7) return 'Excellent/Mint';
    if (grade >= 6) return 'Excellent';
    if (grade >= 5) return 'Very Good/Excellent';
    if (grade >= 4) return 'Very Good';
    if (grade >= 3) return 'Good/Very Good';
    if (grade >= 2) return 'Good';
    return 'Fair/Poor';
  }

  /**
   * Calculate confidence score
   */
  calculateConfidence(features, prediction) {
    let confidence = 0.5; // Base confidence

    // Increase confidence if features are clear
    if (features.corners !== 'unknown') confidence += 0.1;
    if (features.edges !== 'unknown') confidence += 0.1;
    if (features.surface !== 'unknown') confidence += 0.1;
    if (features.centering !== 'unknown') confidence += 0.1;

    // Adjust based on grade extremes (less confident at extremes)
    if (prediction.grade > 9 || prediction.grade < 2) {
      confidence *= 0.8;
    }

    return Math.min(1, Math.max(0, confidence));
  }

  /**
   * Calculate sub-grades
   */
  calculateSubGrades(features) {
    const cornerMap = { 'sharp': 10, 'slightly_worn': 8, 'worn': 6, 'heavily_worn': 3 };
    const edgeMap = { 'sharp': 10, 'slightly_worn': 8, 'worn': 6, 'heavily_worn': 3 };
    const surfaceMap = { 'flawless': 10, 'excellent': 9, 'very_good': 8, 'good': 6, 'fair': 4, 'poor': 2 };
    const centeringMap = { 'perfect': 10, 'excellent': 9, 'very_good': 8, 'good': 7, 'fair': 5, 'poor': 3 };

    return {
      corners: cornerMap[features.corners] || 5,
      edges: edgeMap[features.edges] || 5,
      surface: surfaceMap[features.surface] || 5,
      centering: centeringMap[features.centering] || 5
    };
  }

  /**
   * Get grading recommendation
   */
  getRecommendation(grade, confidence) {
    if (confidence < 0.6) {
      return 'Low confidence - Manual review recommended';
    }
    if (grade >= 8.5) {
      return 'Excellent condition - Consider professional grading';
    }
    if (grade >= 7) {
      return 'Good condition - Suitable for collection';
    }
    if (grade >= 5) {
      return 'Fair condition - Budget-friendly option';
    }
    return 'Poor condition - Restoration may be needed';
  }

  /**
   * Get grading accuracy metrics
   */
  async getAccuracyMetrics() {
    try {
      const connection = await this.pool.getConnection();

      const [metrics] = await connection.query(
        `SELECT 
          COUNT(*) as total_gradings,
          AVG(confidence_score) as avg_confidence,
          COUNT(CASE WHEN confidence_score >= 0.8 THEN 1 END) as high_confidence_count,
          COUNT(CASE WHEN confidence_score < 0.6 THEN 1 END) as low_confidence_count,
          AVG(ABS(predicted_grade - actual_grade)) as avg_error
         FROM ai_gradings WHERE actual_grade IS NOT NULL`
      );

      connection.release();

      return metrics[0];
    } catch (error) {
      console.error('Error fetching accuracy metrics:', error);
      throw error;
    }
  }

  /**
   * Train model with feedback
   */
  async recordFeedback(gradingId, actualGrade, feedback = '') {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `UPDATE ai_gradings SET actual_grade = ?, feedback = ?, feedback_date = NOW() WHERE id = ?`,
        [actualGrade, feedback, gradingId]
      );

      connection.release();

      return { success: true, gradingId };
    } catch (error) {
      console.error('Error recording feedback:', error);
      throw error;
    }
  }

  /**
   * Get model performance
   */
  async getModelPerformance() {
    try {
      const connection = await this.pool.getConnection();

      const [performance] = await connection.query(
        `SELECT 
          model_version,
          COUNT(*) as total_gradings,
          AVG(confidence_score) as avg_confidence,
          AVG(ABS(predicted_grade - actual_grade)) as avg_error,
          COUNT(CASE WHEN ABS(predicted_grade - actual_grade) <= 0.5 THEN 1 END) as accurate_count,
          (COUNT(CASE WHEN ABS(predicted_grade - actual_grade) <= 0.5 THEN 1 END) / COUNT(*) * 100) as accuracy_percent
         FROM ai_gradings 
         WHERE actual_grade IS NOT NULL
         GROUP BY model_version
         ORDER BY model_version DESC`
      );

      connection.release();

      return performance;
    } catch (error) {
      console.error('Error fetching model performance:', error);
      throw error;
    }
  }
}

export default AIGradingService;
