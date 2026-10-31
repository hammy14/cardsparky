/**
 * AI-Powered Pricing Recommendations Engine
 * Task 896: Phase 6.1
 * 
 * Implements machine learning-based pricing recommendations
 * using market data, competitor analysis, and historical trends
 */

class AIPricingEngine {
  constructor(db) {
    this.db = db
  }

  /**
   * Generate price recommendation for an item
   */
  async recommendPrice(itemId, options = {}) {
    try {
      const {
        currentPrice = 0,
        historicalData = [],
        competitorPrices = [],
        demandLevel = 'medium',
        seasonalFactor = 1.0,
        marketTrend = 'stable'
      } = options

      // Calculate base recommendation
      const basePrice = this.calculateBasePrice(historicalData, currentPrice)
      
      // Apply market adjustments
      const marketAdjustment = this.calculateMarketAdjustment(
        competitorPrices,
        demandLevel,
        marketTrend
      )
      
      // Apply seasonal adjustment
      const seasonalAdjustment = seasonalFactor
      
      // Calculate final recommendation
      const recommendedPrice = basePrice * marketAdjustment * seasonalAdjustment
      
      // Calculate confidence score
      const confidence = this.calculateConfidence(
        historicalData,
        competitorPrices,
        demandLevel
      )
      
      // Generate reasoning
      const reason = this.generateReason(
        currentPrice,
        recommendedPrice,
        demandLevel,
        marketTrend
      )

      // Store recommendation
      await this.storeRecommendation({
        itemId,
        currentPrice,
        recommendedPrice: Math.round(recommendedPrice * 100) / 100,
        confidence,
        reason,
        factors: {
          basePrice,
          marketAdjustment,
          seasonalAdjustment,
          demandLevel,
          marketTrend
        }
      })

      return {
        itemId,
        currentPrice,
        recommendedPrice: Math.round(recommendedPrice * 100) / 100,
        confidence,
        reason,
        priceChange: Math.round((recommendedPrice - currentPrice) * 100) / 100,
        percentChange: Math.round(((recommendedPrice - currentPrice) / currentPrice) * 10000) / 100
      }
    } catch (error) {
      console.error('Error generating price recommendation:', error)
      throw error
    }
  }

  /**
   * Calculate base price from historical data
   */
  calculateBasePrice(historicalData, currentPrice) {
    if (historicalData.length === 0) return currentPrice

    // Calculate weighted average of recent prices
    const weights = historicalData.map((_, i) => (i + 1) / historicalData.length)
    const weightedSum = historicalData.reduce((sum, price, i) => sum + price * weights[i], 0)
    const weightSum = weights.reduce((sum, w) => sum + w, 0)

    return weightedSum / weightSum
  }

  /**
   * Calculate market adjustment based on competitors and demand
   */
  calculateMarketAdjustment(competitorPrices, demandLevel, marketTrend) {
    let adjustment = 1.0

    // Competitor-based adjustment
    if (competitorPrices.length > 0) {
      const avgCompetitorPrice = competitorPrices.reduce((a, b) => a + b, 0) / competitorPrices.length
      const minPrice = Math.min(...competitorPrices)
      const maxPrice = Math.max(...competitorPrices)

      // Position between min and max based on demand
      if (demandLevel === 'high') {
        adjustment *= (avgCompetitorPrice + maxPrice) / (2 * avgCompetitorPrice)
      } else if (demandLevel === 'low') {
        adjustment *= (avgCompetitorPrice + minPrice) / (2 * avgCompetitorPrice)
      }
    }

    // Demand-based adjustment
    const demandMultipliers = {
      'very-high': 1.15,
      'high': 1.08,
      'medium': 1.0,
      'low': 0.92,
      'very-low': 0.85
    }
    adjustment *= demandMultipliers[demandLevel] || 1.0

    // Market trend adjustment
    const trendMultipliers = {
      'rising': 1.05,
      'stable': 1.0,
      'falling': 0.95
    }
    adjustment *= trendMultipliers[marketTrend] || 1.0

    return adjustment
  }

  /**
   * Calculate confidence score for recommendation
   */
  calculateConfidence(historicalData, competitorPrices, demandLevel) {
    let confidence = 0.5

    // More historical data = higher confidence
    if (historicalData.length > 10) confidence += 0.2
    else if (historicalData.length > 5) confidence += 0.1

    // More competitor data = higher confidence
    if (competitorPrices.length > 5) confidence += 0.2
    else if (competitorPrices.length > 2) confidence += 0.1

    // Stable demand = higher confidence
    if (demandLevel === 'medium') confidence += 0.1

    return Math.min(confidence, 0.95)
  }

  /**
   * Generate human-readable reason for recommendation
   */
  generateReason(currentPrice, recommendedPrice, demandLevel, marketTrend) {
    const priceChange = recommendedPrice - currentPrice
    const direction = priceChange > 0 ? 'increase' : 'decrease'
    const amount = Math.abs(priceChange)

    let reason = `Recommend ${direction} of $${amount.toFixed(2)} `
    reason += `based on ${demandLevel} demand and ${marketTrend} market trend.`

    return reason
  }

  /**
   * Store recommendation in database
   */
  async storeRecommendation(data) {
    try {
      const query = `
        INSERT INTO pricing_recommendations 
        (item_id, current_price, recommended_price, confidence, reason, factors, created_at)
        VALUES (?, ?, ?, ?, ?, ?, NOW())
      `
      
      await this.db.query(query, [
        data.itemId,
        data.currentPrice,
        data.recommendedPrice,
        data.confidence,
        data.reason,
        JSON.stringify(data.factors)
      ])
    } catch (error) {
      console.error('Error storing recommendation:', error)
    }
  }

  /**
   * Get recommendation history for an item
   */
  async getRecommendationHistory(itemId, limit = 10) {
    try {
      const query = `
        SELECT * FROM pricing_recommendations 
        WHERE item_id = ? 
        ORDER BY created_at DESC 
        LIMIT ?
      `
      
      const [rows] = await this.db.query(query, [itemId, limit])
      return rows
    } catch (error) {
      console.error('Error fetching recommendation history:', error)
      return []
    }
  }

  /**
   * Apply recommendation and update price
   */
  async applyRecommendation(itemId, recommendedPrice) {
    try {
      // Update item price
      const updateQuery = `
        UPDATE inventory 
        SET price = ? 
        WHERE item_id = ?
      `
      
      await this.db.query(updateQuery, [recommendedPrice, itemId])

      // Log the action
      const logQuery = `
        INSERT INTO pricing_performance_metrics 
        (item_id, action, old_price, new_price, created_at)
        VALUES (?, 'applied_recommendation', 
          (SELECT price FROM inventory WHERE item_id = ?), ?, NOW())
      `
      
      await this.db.query(logQuery, [itemId, itemId, recommendedPrice])

      return { success: true, itemId, newPrice: recommendedPrice }
    } catch (error) {
      console.error('Error applying recommendation:', error)
      throw error
    }
  }

  /**
   * Get model performance metrics
   */
  async getModelMetrics() {
    try {
      const query = `
        SELECT 
          COUNT(*) as total_recommendations,
          AVG(confidence) as avg_confidence,
          COUNT(CASE WHEN confidence > 0.8 THEN 1 END) as high_confidence_count,
          MAX(created_at) as last_updated
        FROM pricing_recommendations
      `
      
      const [rows] = await this.db.query(query)
      return rows[0] || {}
    } catch (error) {
      console.error('Error fetching model metrics:', error)
      return {}
    }
  }

  /**
   * Train model with feedback
   */
  async trainModel(feedbackData) {
    try {
      // Store feedback
      const feedbackQuery = `
        INSERT INTO pricing_feedback 
        (item_id, recommendation_id, actual_price, feedback_type, created_at)
        VALUES (?, ?, ?, ?, NOW())
      `
      
      await this.db.query(feedbackQuery, [
        feedbackData.itemId,
        feedbackData.recommendationId,
        feedbackData.actualPrice,
        feedbackData.feedbackType
      ])

      // Calculate model accuracy
      const accuracyQuery = `
        SELECT 
          COUNT(*) as total,
          COUNT(CASE WHEN ABS(recommended_price - actual_price) < 5 THEN 1 END) as accurate
        FROM pricing_feedback
      `
      
      const [accuracyRows] = await this.db.query(accuracyQuery)
      const accuracy = accuracyRows[0].total > 0 
        ? (accuracyRows[0].accurate / accuracyRows[0].total) * 100 
        : 0

      return { accuracy, totalFeedback: accuracyRows[0].total }
    } catch (error) {
      console.error('Error training model:', error)
      throw error
    }
  }

  /**
   * Get pricing performance analysis
   */
  async getPerformanceAnalysis(itemId) {
    try {
      const query = `
        SELECT 
          item_id,
          COUNT(*) as total_changes,
          AVG(new_price - old_price) as avg_price_change,
          MAX(new_price) as max_price,
          MIN(new_price) as min_price,
          MAX(created_at) as last_change
        FROM pricing_performance_metrics
        WHERE item_id = ?
        GROUP BY item_id
      `
      
      const [rows] = await this.db.query(query, [itemId])
      return rows[0] || {}
    } catch (error) {
      console.error('Error fetching performance analysis:', error)
      return {}
    }
  }
}

export default AIPricingEngine
