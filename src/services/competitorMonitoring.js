/**
 * Competitor Price Monitoring Service
 * Monitors competitor listings and prices for competitive positioning
 */

class CompetitorMonitoring {
  constructor() {
    this.competitors = new Map()
    this.monitoredListings = new Map()
    this.priceAlerts = []
    this.monitoringLog = []
  }

  /**
   * Add competitor to monitor
   */
  addCompetitor(sellerId, competitorData = {}) {
    try {
      if (!sellerId) throw new Error('Seller ID is required')

      const competitor = {
        sellerId,
        sellerName: competitorData.sellerName || 'Unknown',
        category: competitorData.category || 'Sports Cards',
        addedAt: new Date().toISOString(),
        lastChecked: null,
        listingCount: 0,
        averagePrice: 0,
        priceRange: {
          min: 0,
          max: 0
        },
        active: true
      }

      this.competitors.set(sellerId, competitor)
      this._logMonitoring('ADD_COMPETITOR', sellerId, 'success')

      return {
        success: true,
        competitor
      }
    } catch (err) {
      this._logMonitoring('ADD_COMPETITOR', sellerId, 'error', err.message)
      console.error('[Competitor Monitoring] Add competitor error:', err)
      throw err
    }
  }

  /**
   * Remove competitor from monitoring
   */
  removeCompetitor(sellerId) {
    try {
      if (!sellerId) throw new Error('Seller ID is required')

      if (!this.competitors.has(sellerId)) {
        throw new Error(`Competitor ${sellerId} not found`)
      }

      this.competitors.delete(sellerId)
      this._logMonitoring('REMOVE_COMPETITOR', sellerId, 'success')

      return {
        success: true,
        sellerId
      }
    } catch (err) {
      this._logMonitoring('REMOVE_COMPETITOR', sellerId, 'error', err.message)
      console.error('[Competitor Monitoring] Remove competitor error:', err)
      throw err
    }
  }

  /**
   * Get competitor data
   */
  getCompetitor(sellerId) {
    try {
      if (!sellerId) throw new Error('Seller ID is required')

      const competitor = this.competitors.get(sellerId)
      if (!competitor) {
        throw new Error(`Competitor ${sellerId} not found`)
      }

      return {
        success: true,
        competitor
      }
    } catch (err) {
      console.error('[Competitor Monitoring] Get competitor error:', err)
      throw err
    }
  }

  /**
   * List all monitored competitors
   */
  listCompetitors() {
    return {
      success: true,
      competitors: Array.from(this.competitors.values()),
      total: this.competitors.size
    }
  }

  /**
   * Monitor competitor listings
   */
  async monitorCompetitorListings(sellerId, listings = []) {
    try {
      if (!sellerId) throw new Error('Seller ID is required')

      const competitor = this.competitors.get(sellerId)
      if (!competitor) {
        throw new Error(`Competitor ${sellerId} not found`)
      }

      const monitoredListings = []
      const priceChanges = []

      for (const listing of listings) {
        const listingId = listing.itemId
        const existingListing = this.monitoredListings.get(listingId)

        // Check for price changes
        if (existingListing && existingListing.price !== listing.price) {
          const priceChange = listing.price - existingListing.price
          const percentChange = ((priceChange / existingListing.price) * 100).toFixed(2)

          priceChanges.push({
            itemId: listingId,
            title: listing.title,
            oldPrice: existingListing.price,
            newPrice: listing.price,
            priceChange,
            percentChange,
            changeType: priceChange > 0 ? 'INCREASE' : 'DECREASE'
          })

          // Create alert if significant change
          if (Math.abs(percentChange) > 5) {
            this._createPriceAlert(sellerId, listing, priceChange, percentChange)
          }
        }

        // Store listing
        const monitoredListing = {
          itemId: listingId,
          sellerId,
          title: listing.title,
          price: listing.price,
          quantity: listing.quantity || 1,
          condition: listing.condition || 'NEW',
          lastChecked: new Date().toISOString(),
          priceHistory: existingListing?.priceHistory || [],
          listingDate: listing.listingDate || new Date().toISOString()
        }

        // Add to price history
        monitoredListing.priceHistory.push({
          price: listing.price,
          timestamp: new Date().toISOString()
        })

        this.monitoredListings.set(listingId, monitoredListing)
        monitoredListings.push(monitoredListing)
      }

      // Update competitor data
      competitor.lastChecked = new Date().toISOString()
      competitor.listingCount = listings.length
      competitor.averagePrice = listings.length > 0
        ? (listings.reduce((sum, l) => sum + l.price, 0) / listings.length).toFixed(2)
        : 0
      competitor.priceRange = {
        min: listings.length > 0 ? Math.min(...listings.map(l => l.price)).toFixed(2) : 0,
        max: listings.length > 0 ? Math.max(...listings.map(l => l.price)).toFixed(2) : 0
      }

      this._logMonitoring('MONITOR_LISTINGS', sellerId, 'success', `${listings.length} listings`)

      return {
        success: true,
        sellerId,
        monitoredListings,
        priceChanges,
        totalListings: listings.length
      }
    } catch (err) {
      this._logMonitoring('MONITOR_LISTINGS', sellerId, 'error', err.message)
      console.error('[Competitor Monitoring] Monitor listings error:', err)
      throw err
    }
  }

  /**
   * Create price alert
   */
  _createPriceAlert(sellerId, listing, priceChange, percentChange) {
    const alert = {
      alertId: `alert_${Date.now()}`,
      sellerId,
      itemId: listing.itemId,
      title: listing.title,
      priceChange,
      percentChange,
      alertType: Math.abs(percentChange) > 10 ? 'SIGNIFICANT' : 'MODERATE',
      createdAt: new Date().toISOString(),
      acknowledged: false
    }

    this.priceAlerts.push(alert)

    // Keep only last 100 alerts
    if (this.priceAlerts.length > 100) {
      this.priceAlerts.shift()
    }

    return alert
  }

  /**
   * Get price alerts
   */
  getPriceAlerts(options = {}) {
    let alerts = this.priceAlerts

    if (options.sellerId) {
      alerts = alerts.filter(a => a.sellerId === options.sellerId)
    }

    if (options.unacknowledgedOnly) {
      alerts = alerts.filter(a => !a.acknowledged)
    }

    if (options.limit) {
      alerts = alerts.slice(-options.limit)
    }

    return {
      success: true,
      alerts,
      total: alerts.length
    }
  }

  /**
   * Acknowledge alert
   */
  acknowledgeAlert(alertId) {
    try {
      const alert = this.priceAlerts.find(a => a.alertId === alertId)
      if (!alert) {
        throw new Error(`Alert ${alertId} not found`)
      }

      alert.acknowledged = true
      alert.acknowledgedAt = new Date().toISOString()

      return {
        success: true,
        alert
      }
    } catch (err) {
      console.error('[Competitor Monitoring] Acknowledge alert error:', err)
      throw err
    }
  }

  /**
   * Get competitive analysis
   */
  getCompetitiveAnalysis(options = {}) {
    try {
      const competitors = Array.from(this.competitors.values())
      if (competitors.length === 0) {
        return {
          success: true,
          message: 'No competitors monitored',
          analysis: null
        }
      }

      const avgCompetitorPrice = competitors.length > 0
        ? (competitors.reduce((sum, c) => sum + parseFloat(c.averagePrice || 0), 0) / competitors.length).toFixed(2)
        : 0

      const priceRanges = competitors.map(c => ({
        sellerId: c.sellerId,
        sellerName: c.sellerName,
        minPrice: c.priceRange.min,
        maxPrice: c.priceRange.max,
        averagePrice: c.averagePrice,
        listingCount: c.listingCount
      }))

      const analysis = {
        totalCompetitors: competitors.length,
        averageCompetitorPrice: avgCompetitorPrice,
        priceRanges,
        marketPosition: this._calculateMarketPosition(competitors),
        recommendations: this._generateRecommendations(competitors),
        analysisDate: new Date().toISOString()
      }

      return {
        success: true,
        analysis
      }
    } catch (err) {
      console.error('[Competitor Monitoring] Competitive analysis error:', err)
      throw err
    }
  }

  /**
   * Calculate market position
   */
  _calculateMarketPosition(competitors) {
    if (competitors.length === 0) return 'UNKNOWN'

    const avgPrice = competitors.reduce((sum, c) => sum + parseFloat(c.averagePrice || 0), 0) / competitors.length

    // This would be compared with your own prices
    // For now, just return a general position
    return {
      marketAveragePrice: avgPrice.toFixed(2),
      competitorCount: competitors.length,
      priceLeader: competitors.reduce((min, c) => 
        parseFloat(c.averagePrice || 0) < parseFloat(min.averagePrice || 0) ? c : min
      ).sellerName
    }
  }

  /**
   * Generate recommendations
   */
  _generateRecommendations(competitors) {
    const recommendations = []

    if (competitors.length === 0) {
      recommendations.push('Add competitors to monitor for pricing insights')
      return recommendations
    }

    const avgPrice = competitors.reduce((sum, c) => sum + parseFloat(c.averagePrice || 0), 0) / competitors.length

    recommendations.push(`Market average price: $${avgPrice.toFixed(2)}`)
    recommendations.push(`Monitor ${competitors.length} active competitors`)

    const highestPriced = competitors.reduce((max, c) => 
      parseFloat(c.averagePrice || 0) > parseFloat(max.averagePrice || 0) ? c : max
    )
    recommendations.push(`Highest priced competitor: ${highestPriced.sellerName} at $${highestPriced.averagePrice}`)

    return recommendations
  }

  /**
   * Get price recommendations
   */
  getPriceRecommendations(yourPrice, options = {}) {
    try {
      const competitors = Array.from(this.competitors.values())
      if (competitors.length === 0) {
        return {
          success: true,
          message: 'No competitor data available',
          recommendations: null
        }
      }

      const avgCompetitorPrice = competitors.reduce((sum, c) => sum + parseFloat(c.averagePrice || 0), 0) / competitors.length
      const pricePercentile = this._calculatePricePercentile(yourPrice, competitors)

      let recommendation = 'MAINTAIN'
      let reason = 'Your price is competitive'

      if (yourPrice > avgCompetitorPrice * 1.1) {
        recommendation = 'DECREASE'
        reason = `Your price is ${((yourPrice / avgCompetitorPrice - 1) * 100).toFixed(1)}% above market average`
      } else if (yourPrice < avgCompetitorPrice * 0.9) {
        recommendation = 'INCREASE'
        reason = `Your price is ${((1 - yourPrice / avgCompetitorPrice) * 100).toFixed(1)}% below market average`
      }

      return {
        success: true,
        yourPrice,
        marketAveragePrice: avgCompetitorPrice.toFixed(2),
        pricePercentile,
        recommendation,
        reason,
        suggestedPrice: (avgCompetitorPrice * 0.95).toFixed(2)
      }
    } catch (err) {
      console.error('[Competitor Monitoring] Price recommendations error:', err)
      throw err
    }
  }

  /**
   * Calculate price percentile
   */
  _calculatePricePercentile(price, competitors) {
    const prices = competitors.map(c => parseFloat(c.averagePrice || 0)).sort((a, b) => a - b)
    const position = prices.filter(p => p <= price).length
    return Math.round((position / prices.length) * 100)
  }

  /**
   * Log monitoring operation
   */
  _logMonitoring(operation, reference, status, details = '') {
    const logEntry = {
      timestamp: new Date().toISOString(),
      operation,
      reference,
      status,
      details
    }

    this.monitoringLog.push(logEntry)

    // Keep only last 100 logs
    if (this.monitoringLog.length > 100) {
      this.monitoringLog.shift()
    }

    console.log(`[Competitor Monitoring] ${operation} ${reference}: ${status}`)
  }

  /**
   * Get monitoring log
   */
  getMonitoringLog(limit = 10) {
    return this.monitoringLog.slice(-limit)
  }

  /**
   * Clear monitoring log
   */
  clearMonitoringLog() {
    this.monitoringLog = []
  }

  /**
   * Get all monitored listings
   */
  getAllMonitoredListings(limit = 100) {
    return Array.from(this.monitoredListings.values()).slice(-limit)
  }

  /**
   * Clear all data
   */
  clearAllData() {
    this.competitors.clear()
    this.monitoredListings.clear()
    this.priceAlerts = []
    this.monitoringLog = []
  }
}

export default CompetitorMonitoring
