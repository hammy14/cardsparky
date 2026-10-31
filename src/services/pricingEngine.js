/**
 * Pricing Engine Service (Task 890)
 * Implements dynamic pricing and repricing strategies
 */

class PricingEngine {
  constructor() {
    this.pricingRules = new Map()
    this.repricingHistory = []
    this.priceExperiments = new Map()
    this.pricingAlerts = []
  }

  /**
   * Create pricing rule
   */
  createPricingRule(ruleName, ruleConfig = {}) {
    try {
      if (!ruleName) throw new Error('Rule name is required')
      if (!ruleConfig.ruleType) throw new Error('Rule type is required')

      const ruleId = `rule_${Date.now()}`
      const rule = {
        ruleId,
        ruleName,
        ruleType: ruleConfig.ruleType, // competitor, demand, seasonal, margin
        ruleConfig,
        active: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }

      this.pricingRules.set(ruleId, rule)
      return { success: true, rule }
    } catch (err) {
      console.error('[Pricing] Rule creation error:', err)
      throw err
    }
  }

  /**
   * Get pricing rule
   */
  getPricingRule(ruleId) {
    const rule = this.pricingRules.get(ruleId)
    if (!rule) throw new Error('Rule not found')
    return rule
  }

  /**
   * Get all pricing rules
   */
  getAllPricingRules() {
    return Array.from(this.pricingRules.values())
  }

  /**
   * Update pricing rule
   */
  updatePricingRule(ruleId, updates = {}) {
    try {
      const rule = this.getPricingRule(ruleId)
      Object.assign(rule, updates)
      rule.updatedAt = new Date().toISOString()
      return { success: true, rule }
    } catch (err) {
      console.error('[Pricing] Rule update error:', err)
      throw err
    }
  }

  /**
   * Delete pricing rule
   */
  deletePricingRule(ruleId) {
    try {
      if (!this.pricingRules.has(ruleId)) throw new Error('Rule not found')
      this.pricingRules.delete(ruleId)
      return { success: true, message: 'Rule deleted' }
    } catch (err) {
      console.error('[Pricing] Rule deletion error:', err)
      throw err
    }
  }

  /**
   * Apply repricing
   */
  applyRepricing(itemId, currentPrice, marketData = {}) {
    try {
      if (!itemId) throw new Error('Item ID is required')
      if (!currentPrice) throw new Error('Current price is required')

      let newPrice = currentPrice
      let reason = 'No repricing needed'

      // Apply competitor-based pricing
      if (marketData.competitorPrice) {
        const competitorPrice = marketData.competitorPrice
        if (competitorPrice < currentPrice) {
          newPrice = competitorPrice * 0.95 // 5% undercut
          reason = 'Competitor undercut'
        }
      }

      // Apply demand-based pricing
      if (marketData.demandLevel === 'VERY_HIGH') {
        newPrice = currentPrice * 1.1 // 10% increase
        reason = 'High demand'
      } else if (marketData.demandLevel === 'LOW') {
        newPrice = currentPrice * 0.9 // 10% decrease
        reason = 'Low demand'
      }

      // Ensure minimum profit margin
      const minPrice = marketData.cost ? marketData.cost * 1.2 : currentPrice * 0.8
      newPrice = Math.max(newPrice, minPrice)

      const repricingRecord = {
        itemId,
        oldPrice: currentPrice,
        newPrice: Math.round(newPrice * 100) / 100,
        reason,
        ruleApplied: reason,
        repricedAt: new Date().toISOString()
      }

      this.repricingHistory.push(repricingRecord)
      return { success: true, repricing: repricingRecord }
    } catch (err) {
      console.error('[Pricing] Repricing error:', err)
      throw err
    }
  }

  /**
   * Get repricing history
   */
  getRepricingHistory(limit = 100) {
    return this.repricingHistory.slice(-limit)
  }

  /**
   * Create price experiment
   */
  createPriceExperiment(experimentName, experimentData = {}) {
    try {
      if (!experimentName) throw new Error('Experiment name is required')
      if (!experimentData.itemId) throw new Error('Item ID is required')

      const experimentId = `exp_${Date.now()}`
      const experiment = {
        experimentId,
        experimentName,
        itemId: experimentData.itemId,
        controlPrice: experimentData.controlPrice,
        variantPrice: experimentData.variantPrice,
        status: 'running',
        startedAt: new Date().toISOString(),
        endedAt: null,
        results: null
      }

      this.priceExperiments.set(experimentId, experiment)
      return { success: true, experiment }
    } catch (err) {
      console.error('[Pricing] Experiment creation error:', err)
      throw err
    }
  }

  /**
   * End price experiment
   */
  endPriceExperiment(experimentId, results = {}) {
    try {
      const experiment = this.priceExperiments.get(experimentId)
      if (!experiment) throw new Error('Experiment not found')

      experiment.status = 'completed'
      experiment.endedAt = new Date().toISOString()
      experiment.results = results

      return { success: true, experiment }
    } catch (err) {
      console.error('[Pricing] Experiment end error:', err)
      throw err
    }
  }

  /**
   * Get price experiments
   */
  getPriceExperiments() {
    return Array.from(this.priceExperiments.values())
  }

  /**
   * Create pricing alert
   */
  createPricingAlert(itemId, alertType, message) {
    try {
      const alert = {
        alertId: `alert_${Date.now()}`,
        itemId,
        alertType,
        message,
        severity: this._calculateSeverity(alertType),
        acknowledged: false,
        createdAt: new Date().toISOString()
      }

      this.pricingAlerts.push(alert)
      return { success: true, alert }
    } catch (err) {
      console.error('[Pricing] Alert creation error:', err)
      throw err
    }
  }

  /**
   * Calculate alert severity
   */
  _calculateSeverity(alertType) {
    const severityMap = {
      'PRICE_DROP': 'high',
      'COMPETITOR_UNDERCUT': 'high',
      'LOW_MARGIN': 'medium',
      'PRICE_INCREASE': 'low'
    }
    return severityMap[alertType] || 'medium'
  }

  /**
   * Get pricing alerts
   */
  getPricingAlerts(limit = 50) {
    return this.pricingAlerts.slice(-limit)
  }

  /**
   * Get repricing performance
   */
  getRepricingPerformance() {
    const totalReprices = this.repricingHistory.length
    const successfulReprices = this.repricingHistory.filter(r => r.newPrice > 0).length
    const failedReprices = totalReprices - successfulReprices

    const priceChanges = this.repricingHistory.map(r => r.newPrice - r.oldPrice)
    const averagePriceChange = priceChanges.length > 0 
      ? priceChanges.reduce((a, b) => a + b, 0) / priceChanges.length 
      : 0

    return {
      totalReprices,
      successfulReprices,
      failedReprices,
      averagePriceChange: Math.round(averagePriceChange * 100) / 100,
      successRate: totalReprices > 0 ? ((successfulReprices / totalReprices) * 100).toFixed(2) : 0
    }
  }

  /**
   * Clear pricing data
   */
  clearPricingData() {
    this.pricingRules.clear()
    this.repricingHistory = []
    this.priceExperiments.clear()
    this.pricingAlerts = []
  }
}

export default PricingEngine
