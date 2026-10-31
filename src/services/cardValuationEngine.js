/**
 * Card Valuation Engine
 * Analyzes market data to determine fair market value for cards
 */

class CardValuationEngine {
  constructor() {
    this.valuations = new Map()
    this.valuationHistory = []
    this.conditionMultipliers = {
      'MINT': 1.5,
      'NEAR_MINT': 1.3,
      'EXCELLENT': 1.1,
      'VERY_GOOD': 0.9,
      'GOOD': 0.7,
      'FAIR': 0.5,
      'POOR': 0.3
    }
    this.rarityMultipliers = {
      'COMMON': 0.5,
      'UNCOMMON': 1.0,
      'RARE': 2.0,
      'VERY_RARE': 3.5,
      'ULTRA_RARE': 5.0,
      'LEGENDARY': 8.0
    }
  }

  /**
   * Calculate card valuation
   */
  calculateValuation(cardData, marketData = []) {
    try {
      if (!cardData.cardId) throw new Error('Card ID is required')
      if (!cardData.cardName) throw new Error('Card name is required')

      // Get base price from market data
      const basePrice = this._calculateBasePrice(marketData)
      if (basePrice === 0) {
        throw new Error('No market data available for valuation')
      }

      // Apply condition multiplier
      const conditionMultiplier = this.conditionMultipliers[cardData.condition] || 1.0
      const conditionAdjustedPrice = basePrice * conditionMultiplier

      // Apply rarity multiplier
      const rarityMultiplier = this.rarityMultipliers[cardData.rarity] || 1.0
      const rarityAdjustedPrice = conditionAdjustedPrice * rarityMultiplier

      // Apply demand factor
      const demandFactor = this._calculateDemandFactor(marketData)
      const demandAdjustedPrice = rarityAdjustedPrice * demandFactor

      // Calculate estimates
      const fairMarketValue = Math.round(demandAdjustedPrice * 100) / 100
      const lowEstimate = Math.round(fairMarketValue * 0.85 * 100) / 100
      const highEstimate = Math.round(fairMarketValue * 1.15 * 100) / 100

      const valuation = {
        cardId: cardData.cardId,
        cardName: cardData.cardName,
        condition: cardData.condition,
        rarity: cardData.rarity,
        fairMarketValue,
        lowEstimate,
        highEstimate,
        basePrice,
        conditionMultiplier,
        rarityMultiplier,
        demandFactor,
        demandLevel: this._calculateDemandLevel(marketData),
        trend: this._calculateTrend(marketData),
        confidence: this._calculateConfidence(marketData),
        valuatedAt: new Date().toISOString()
      }

      // Store valuation
      this.valuations.set(cardData.cardId, valuation)
      this.valuationHistory.push(valuation)

      return {
        success: true,
        valuation
      }
    } catch (err) {
      console.error('[Card Valuation] Calculation error:', err)
      throw err
    }
  }

  /**
   * Calculate base price from market data
   */
  _calculateBasePrice(marketData) {
    if (!marketData || marketData.length === 0) return 0

    const prices = marketData
      .map(d => d.soldPrice || d.price)
      .filter(p => p && p > 0)

    if (prices.length === 0) return 0

    // Use median price as base
    const sorted = [...prices].sort((a, b) => a - b)
    const mid = Math.floor(sorted.length / 2)
    return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
  }

  /**
   * Calculate demand factor
   */
  _calculateDemandFactor(marketData) {
    if (!marketData || marketData.length === 0) return 1.0

    const demandLevels = {
      'VERY_HIGH': 1.3,
      'HIGH': 1.15,
      'MEDIUM': 1.0,
      'LOW': 0.85,
      'VERY_LOW': 0.7
    }

    const demandLevel = this._calculateDemandLevel(marketData)
    return demandLevels[demandLevel] || 1.0
  }

  /**
   * Calculate demand level
   */
  _calculateDemandLevel(marketData) {
    if (!marketData || marketData.length === 0) return 'MEDIUM'

    const demandCounts = {}
    marketData.forEach(d => {
      demandCounts[d.demandLevel] = (demandCounts[d.demandLevel] || 0) + 1
    })

    const totalItems = marketData.length
    const veryHighCount = demandCounts['VERY_HIGH'] || 0
    const highCount = demandCounts['HIGH'] || 0

    const veryHighPercentage = (veryHighCount / totalItems) * 100
    const highPercentage = (highCount / totalItems) * 100

    if (veryHighPercentage > 30) return 'VERY_HIGH'
    if (highPercentage > 30 || veryHighPercentage > 10) return 'HIGH'
    if (highPercentage > 10) return 'MEDIUM'
    return 'LOW'
  }

  /**
   * Calculate price trend
   */
  _calculateTrend(marketData) {
    if (!marketData || marketData.length < 2) return 'STABLE'

    const recentData = marketData.slice(-Math.ceil(marketData.length / 2))
    const olderData = marketData.slice(0, Math.floor(marketData.length / 2))

    const recentAvg = recentData.reduce((sum, d) => sum + (d.price || 0), 0) / recentData.length
    const olderAvg = olderData.reduce((sum, d) => sum + (d.price || 0), 0) / olderData.length

    const percentChange = ((recentAvg - olderAvg) / olderAvg) * 100

    if (percentChange > 10) return 'RISING'
    if (percentChange < -10) return 'FALLING'
    return 'STABLE'
  }

  /**
   * Calculate confidence score
   */
  _calculateConfidence(marketData) {
    if (!marketData || marketData.length === 0) return 0

    // More data points = higher confidence
    const dataPointsScore = Math.min(marketData.length / 50, 1) * 40

    // Price consistency = higher confidence
    const prices = marketData.map(d => d.price || 0).filter(p => p > 0)
    if (prices.length > 0) {
      const avg = prices.reduce((a, b) => a + b, 0) / prices.length
      const variance = prices.reduce((sum, p) => sum + Math.pow(p - avg, 2), 0) / prices.length
      const stdDev = Math.sqrt(variance)
      const coefficientOfVariation = (stdDev / avg) * 100
      const consistencyScore = Math.max(0, 100 - coefficientOfVariation) / 100 * 40
      return Math.round((dataPointsScore + consistencyScore) * 100) / 100
    }

    return Math.round(dataPointsScore * 100) / 100
  }

  /**
   * Get valuation for card
   */
  getValuation(cardId) {
    const valuation = this.valuations.get(cardId)
    if (!valuation) {
      throw new Error(`No valuation found for card ${cardId}`)
    }
    return valuation
  }

  /**
   * Get valuation history for card
   */
  getValuationHistory(cardId, limit = 10) {
    const history = this.valuationHistory.filter(v => v.cardId === cardId)
    return history.slice(-limit)
  }

  /**
   * Bulk calculate valuations
   */
  bulkCalculateValuations(cards, marketDataMap = {}) {
    const results = {
      successful: [],
      failed: [],
      total: cards.length
    }

    for (const card of cards) {
      try {
        const marketData = marketDataMap[card.cardId] || []
        const result = this.calculateValuation(card, marketData)
        results.successful.push(result.valuation)
      } catch (err) {
        results.failed.push({
          cardId: card.cardId,
          error: err.message
        })
      }
    }

    return results
  }

  /**
   * Get all valuations
   */
  getAllValuations() {
    return Array.from(this.valuations.values())
  }

  /**
   * Get valuation statistics
   */
  getValuationStatistics() {
    const valuations = Array.from(this.valuations.values())

    if (valuations.length === 0) {
      return { message: 'No valuations available' }
    }

    const prices = valuations.map(v => v.fairMarketValue)
    const trends = {}
    const demandLevels = {}

    valuations.forEach(v => {
      trends[v.trend] = (trends[v.trend] || 0) + 1
      demandLevels[v.demandLevel] = (demandLevels[v.demandLevel] || 0) + 1
    })

    return {
      totalValuations: valuations.length,
      averageValue: (prices.reduce((a, b) => a + b, 0) / prices.length).toFixed(2),
      minValue: Math.min(...prices).toFixed(2),
      maxValue: Math.max(...prices).toFixed(2),
      byTrend: trends,
      byDemandLevel: demandLevels,
      averageConfidence: (valuations.reduce((sum, v) => sum + v.confidence, 0) / valuations.length).toFixed(2)
    }
  }

  /**
   * Clear valuations
   */
  clearValuations() {
    this.valuations.clear()
    this.valuationHistory = []
  }
}

export default CardValuationEngine
