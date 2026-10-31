/**
 * Market Trend Analysis Service
 * Analyzes eBay market data to identify trends and patterns
 */

class MarketTrendAnalysis {
  constructor() {
    this.trends = new Map()
    this.trendHistory = []
    this.seasonalPatterns = new Map()
  }

  /**
   * Analyze trending cards
   */
  analyzeTrendingCards(marketData, options = {}) {
    try {
      if (!marketData || marketData.length === 0) {
        throw new Error('Market data is required')
      }

      const limit = options.limit || 20
      const timeWindow = options.timeWindow || 30 // days

      // Group by card name
      const cardGroups = {}
      marketData.forEach(item => {
        if (!cardGroups[item.title]) {
          cardGroups[item.title] = []
        }
        cardGroups[item.title].push(item)
      })

      // Calculate trend score for each card
      const trendingCards = Object.entries(cardGroups)
        .map(([cardName, items]) => {
          const trendScore = this._calculateTrendScore(items)
          const priceChange = this._calculatePriceChange(items)
          const volumeChange = this._calculateVolumeChange(items)
          const demandLevel = this._calculateDemandLevel(items)

          return {
            cardName,
            trendScore,
            priceChange,
            volumeChange,
            demandLevel,
            itemCount: items.length,
            averagePrice: (items.reduce((sum, i) => sum + (i.price || 0), 0) / items.length).toFixed(2),
            trend: trendScore > 0.7 ? 'RISING' : trendScore < 0.3 ? 'FALLING' : 'STABLE'
          }
        })
        .sort((a, b) => b.trendScore - a.trendScore)
        .slice(0, limit)

      const analysis = {
        trendingCards,
        analysisDate: new Date().toISOString(),
        dataPoints: marketData.length,
        timeWindow
      }

      this.trends.set('trending_cards', analysis)
      this.trendHistory.push(analysis)

      return {
        success: true,
        analysis
      }
    } catch (err) {
      console.error('[Market Trends] Trending cards analysis error:', err)
      throw err
    }
  }

  /**
   * Analyze category trends
   */
  analyzeCategoryTrends(marketData, options = {}) {
    try {
      if (!marketData || marketData.length === 0) {
        throw new Error('Market data is required')
      }

      // Group by category
      const categoryGroups = {}
      marketData.forEach(item => {
        const category = item.category || 'Uncategorized'
        if (!categoryGroups[category]) {
          categoryGroups[category] = []
        }
        categoryGroups[category].push(item)
      })

      // Analyze each category
      const categoryTrends = Object.entries(categoryGroups)
        .map(([category, items]) => {
          const trendScore = this._calculateTrendScore(items)
          const priceChange = this._calculatePriceChange(items)
          const volumeChange = this._calculateVolumeChange(items)

          return {
            category,
            trendScore,
            priceChange,
            volumeChange,
            itemCount: items.length,
            averagePrice: (items.reduce((sum, i) => sum + (i.price || 0), 0) / items.length).toFixed(2),
            trend: trendScore > 0.7 ? 'RISING' : trendScore < 0.3 ? 'FALLING' : 'STABLE'
          }
        })
        .sort((a, b) => b.trendScore - a.trendScore)

      const analysis = {
        categoryTrends,
        analysisDate: new Date().toISOString(),
        dataPoints: marketData.length
      }

      this.trends.set('category_trends', analysis)
      this.trendHistory.push(analysis)

      return {
        success: true,
        analysis
      }
    } catch (err) {
      console.error('[Market Trends] Category trends analysis error:', err)
      throw err
    }
  }

  /**
   * Detect seasonal patterns
   */
  detectSeasonalPatterns(historicalData, options = {}) {
    try {
      if (!historicalData || historicalData.length === 0) {
        throw new Error('Historical data is required')
      }

      // Group by month
      const monthlyData = {}
      historicalData.forEach(item => {
        const date = new Date(item.collectedAt || item.timestamp)
        const month = date.toLocaleString('default', { month: 'long' })
        
        if (!monthlyData[month]) {
          monthlyData[month] = []
        }
        monthlyData[month].push(item)
      })

      // Analyze seasonal patterns
      const seasonalPatterns = Object.entries(monthlyData)
        .map(([month, items]) => {
          const avgPrice = items.reduce((sum, i) => sum + (i.price || 0), 0) / items.length
          const avgVolume = items.length
          const demandLevel = this._calculateDemandLevel(items)

          return {
            month,
            averagePrice: avgPrice.toFixed(2),
            volume: avgVolume,
            demandLevel,
            itemCount: items.length
          }
        })

      const analysis = {
        seasonalPatterns,
        analysisDate: new Date().toISOString(),
        dataPoints: historicalData.length
      }

      this.trends.set('seasonal_patterns', analysis)
      this.seasonalPatterns.set('current', analysis)

      return {
        success: true,
        analysis
      }
    } catch (err) {
      console.error('[Market Trends] Seasonal patterns error:', err)
      throw err
    }
  }

  /**
   * Analyze price trends
   */
  analyzePriceTrends(marketData, options = {}) {
    try {
      if (!marketData || marketData.length === 0) {
        throw new Error('Market data is required')
      }

      const timeWindow = options.timeWindow || 30

      // Sort by date
      const sortedData = [...marketData].sort((a, b) => 
        new Date(a.collectedAt) - new Date(b.collectedAt)
      )

      // Split into periods
      const midpoint = Math.floor(sortedData.length / 2)
      const olderPeriod = sortedData.slice(0, midpoint)
      const recentPeriod = sortedData.slice(midpoint)

      const olderAvg = olderPeriod.reduce((sum, i) => sum + (i.price || 0), 0) / olderPeriod.length
      const recentAvg = recentPeriod.reduce((sum, i) => sum + (i.price || 0), 0) / recentPeriod.length

      const priceChange = ((recentAvg - olderAvg) / olderAvg) * 100
      const trend = priceChange > 5 ? 'RISING' : priceChange < -5 ? 'FALLING' : 'STABLE'

      const analysis = {
        olderPeriodAverage: olderAvg.toFixed(2),
        recentPeriodAverage: recentAvg.toFixed(2),
        priceChange: priceChange.toFixed(2),
        trend,
        timeWindow,
        analysisDate: new Date().toISOString(),
        dataPoints: marketData.length
      }

      this.trends.set('price_trends', analysis)
      this.trendHistory.push(analysis)

      return {
        success: true,
        analysis
      }
    } catch (err) {
      console.error('[Market Trends] Price trends analysis error:', err)
      throw err
    }
  }

  /**
   * Forecast demand
   */
  forecastDemand(historicalData, options = {}) {
    try {
      if (!historicalData || historicalData.length === 0) {
        throw new Error('Historical data is required')
      }

      const forecastPeriod = options.forecastPeriod || 30 // days

      // Calculate average demand
      const demandCounts = {}
      historicalData.forEach(item => {
        const level = item.demandLevel || 'MEDIUM'
        demandCounts[level] = (demandCounts[level] || 0) + 1
      })

      const totalItems = historicalData.length
      const demandDistribution = {}
      Object.entries(demandCounts).forEach(([level, count]) => {
        demandDistribution[level] = ((count / totalItems) * 100).toFixed(2)
      })

      // Simple forecast based on recent trend
      const recentData = historicalData.slice(-Math.ceil(historicalData.length / 3))
      const recentDemandCounts = {}
      recentData.forEach(item => {
        const level = item.demandLevel || 'MEDIUM'
        recentDemandCounts[level] = (recentDemandCounts[level] || 0) + 1
      })

      const forecast = {
        forecastPeriod,
        historicalDistribution: demandDistribution,
        recentTrend: recentDemandCounts,
        predictedDemandLevel: this._predictDemandLevel(recentDemandCounts),
        confidence: this._calculateForecastConfidence(historicalData),
        forecastDate: new Date().toISOString()
      }

      this.trends.set('demand_forecast', forecast)

      return {
        success: true,
        forecast
      }
    } catch (err) {
      console.error('[Market Trends] Demand forecast error:', err)
      throw err
    }
  }

  /**
   * Calculate trend score
   */
  _calculateTrendScore(items) {
    if (items.length === 0) return 0.5

    // More recent items = higher score
    const now = new Date()
    const recentCount = items.filter(i => {
      const itemDate = new Date(i.collectedAt || i.timestamp)
      const daysOld = (now - itemDate) / (1000 * 60 * 60 * 24)
      return daysOld < 7
    }).length

    const recencyScore = Math.min(recentCount / items.length, 1)

    // High demand items = higher score
    const highDemandCount = items.filter(i => 
      i.demandLevel === 'VERY_HIGH' || i.demandLevel === 'HIGH'
    ).length

    const demandScore = highDemandCount / items.length

    return (recencyScore * 0.6 + demandScore * 0.4)
  }

  /**
   * Calculate price change
   */
  _calculatePriceChange(items) {
    if (items.length < 2) return 0

    const prices = items.map(i => i.price || 0).filter(p => p > 0)
    if (prices.length < 2) return 0

    const oldPrice = prices[0]
    const newPrice = prices[prices.length - 1]

    return ((newPrice - oldPrice) / oldPrice * 100).toFixed(2)
  }

  /**
   * Calculate volume change
   */
  _calculateVolumeChange(items) {
    if (items.length < 2) return 0

    const midpoint = Math.floor(items.length / 2)
    const oldVolume = midpoint
    const newVolume = items.length - midpoint

    return ((newVolume - oldVolume) / oldVolume * 100).toFixed(2)
  }

  /**
   * Calculate demand level
   */
  _calculateDemandLevel(items) {
    if (items.length === 0) return 'MEDIUM'

    const demandCounts = {}
    items.forEach(i => {
      const level = i.demandLevel || 'MEDIUM'
      demandCounts[level] = (demandCounts[level] || 0) + 1
    })

    const veryHighCount = demandCounts['VERY_HIGH'] || 0
    const highCount = demandCounts['HIGH'] || 0

    const veryHighPercentage = (veryHighCount / items.length) * 100
    const highPercentage = (highCount / items.length) * 100

    if (veryHighPercentage > 30) return 'VERY_HIGH'
    if (highPercentage > 30 || veryHighPercentage > 10) return 'HIGH'
    if (highPercentage > 10) return 'MEDIUM'
    return 'LOW'
  }

  /**
   * Predict demand level
   */
  _predictDemandLevel(demandCounts) {
    const total = Object.values(demandCounts).reduce((a, b) => a + b, 0)
    if (total === 0) return 'MEDIUM'

    const veryHighPercentage = ((demandCounts['VERY_HIGH'] || 0) / total) * 100
    const highPercentage = ((demandCounts['HIGH'] || 0) / total) * 100

    if (veryHighPercentage > 30) return 'VERY_HIGH'
    if (highPercentage > 30 || veryHighPercentage > 10) return 'HIGH'
    if (highPercentage > 10) return 'MEDIUM'
    return 'LOW'
  }

  /**
   * Calculate forecast confidence
   */
  _calculateForecastConfidence(historicalData) {
    // More data = higher confidence
    const dataConfidence = Math.min(historicalData.length / 100, 1) * 50

    // Consistent data = higher confidence
    const prices = historicalData.map(d => d.price || 0).filter(p => p > 0)
    if (prices.length > 0) {
      const avg = prices.reduce((a, b) => a + b, 0) / prices.length
      const variance = prices.reduce((sum, p) => sum + Math.pow(p - avg, 2), 0) / prices.length
      const stdDev = Math.sqrt(variance)
      const coefficientOfVariation = (stdDev / avg) * 100
      const consistencyConfidence = Math.max(0, 100 - coefficientOfVariation) / 100 * 50
      return Math.round((dataConfidence + consistencyConfidence) * 100) / 100
    }

    return Math.round(dataConfidence * 100) / 100
  }

  /**
   * Get all trends
   */
  getAllTrends() {
    return Array.from(this.trends.values())
  }

  /**
   * Get trend history
   */
  getTrendHistory(limit = 10) {
    return this.trendHistory.slice(-limit)
  }

  /**
   * Clear trends
   */
  clearTrends() {
    this.trends.clear()
    this.trendHistory = []
  }
}

export default MarketTrendAnalysis
