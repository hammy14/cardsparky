/**
 * eBay Pricing & Promotion Management Service
 * Handles price adjustments, promotion templates, and bulk pricing updates
 */

class EbayPricingService {
  constructor(userId = 'default') {
    this.userId = userId
    this.priceRules = new Map()
    this.promotions = new Map()
    this.priceHistory = []
    this.operationLog = []
  }

  /**
   * Create price adjustment rule
   */
  createPriceRule(ruleName, ruleData) {
    try {
      if (!ruleName) throw new Error('Rule name is required')
      if (!ruleData.type) throw new Error('Rule type is required')

      const rule = {
        name: ruleName,
        type: ruleData.type, // 'PERCENTAGE', 'FIXED', 'TIERED'
        value: ruleData.value,
        minPrice: ruleData.minPrice || 0,
        maxPrice: ruleData.maxPrice || Infinity,
        conditions: ruleData.conditions || {},
        active: ruleData.active !== false,
        createdAt: new Date().toISOString(),
      }

      this.priceRules.set(ruleName, rule)
      this._logOperation('CREATE_RULE', ruleName, 'success')

      return {
        success: true,
        rule,
      }
    } catch (err) {
      this._logOperation('CREATE_RULE', ruleName, 'error', err.message)
      throw err
    }
  }

  /**
   * Get price rule
   */
  getPriceRule(ruleName) {
    const rule = this.priceRules.get(ruleName)
    if (!rule) {
      throw new Error(`Price rule '${ruleName}' not found`)
    }
    return rule
  }

  /**
   * List all price rules
   */
  listPriceRules() {
    return Array.from(this.priceRules.values())
  }

  /**
   * Delete price rule
   */
  deletePriceRule(ruleName) {
    if (!this.priceRules.has(ruleName)) {
      throw new Error(`Price rule '${ruleName}' not found`)
    }
    this.priceRules.delete(ruleName)
    this._logOperation('DELETE_RULE', ruleName, 'success')
    return { success: true }
  }

  /**
   * Apply price rule to price
   */
  applyPriceRule(basePrice, ruleName) {
    try {
      const rule = this.getPriceRule(ruleName)

      if (!rule.active) {
        throw new Error(`Price rule '${ruleName}' is not active`)
      }

      if (basePrice < rule.minPrice || basePrice > rule.maxPrice) {
        return basePrice // Rule doesn't apply
      }

      let adjustedPrice = basePrice

      switch (rule.type) {
        case 'PERCENTAGE':
          adjustedPrice = basePrice * (1 + rule.value / 100)
          break
        case 'FIXED':
          adjustedPrice = basePrice + rule.value
          break
        case 'TIERED':
          // Apply tiered pricing based on quantity or other factors
          adjustedPrice = this._applyTieredPricing(basePrice, rule)
          break
        default:
          throw new Error(`Unknown rule type: ${rule.type}`)
      }

      return Math.max(0, adjustedPrice)
    } catch (err) {
      console.error(`[eBay Pricing] Error applying rule ${ruleName}:`, err)
      throw err
    }
  }

  /**
   * Apply tiered pricing
   */
  _applyTieredPricing(basePrice, rule) {
    const tiers = rule.value || []
    for (const tier of tiers) {
      if (basePrice >= tier.minPrice && basePrice <= tier.maxPrice) {
        return basePrice * (1 + tier.adjustment / 100)
      }
    }
    return basePrice
  }

  /**
   * Create promotion template
   */
  createPromotionTemplate(templateName, promotionData) {
    try {
      if (!templateName) throw new Error('Template name is required')
      if (!promotionData.type) throw new Error('Promotion type is required')

      const template = {
        name: templateName,
        type: promotionData.type, // 'PERCENTAGE_OFF', 'FIXED_PRICE', 'BUY_ONE_GET_ONE', 'VOLUME_DISCOUNT'
        discount: promotionData.discount,
        startDate: promotionData.startDate,
        endDate: promotionData.endDate,
        applicableItems: promotionData.applicableItems || [],
        conditions: promotionData.conditions || {},
        createdAt: new Date().toISOString(),
      }

      this.promotions.set(templateName, template)
      this._logOperation('CREATE_PROMOTION', templateName, 'success')

      return {
        success: true,
        template,
      }
    } catch (err) {
      this._logOperation('CREATE_PROMOTION', templateName, 'error', err.message)
      throw err
    }
  }

  /**
   * Get promotion template
   */
  getPromotionTemplate(templateName) {
    const template = this.promotions.get(templateName)
    if (!template) {
      throw new Error(`Promotion template '${templateName}' not found`)
    }
    return template
  }

  /**
   * List all promotion templates
   */
  listPromotionTemplates() {
    return Array.from(this.promotions.values())
  }

  /**
   * Delete promotion template
   */
  deletePromotionTemplate(templateName) {
    if (!this.promotions.has(templateName)) {
      throw new Error(`Promotion template '${templateName}' not found`)
    }
    this.promotions.delete(templateName)
    this._logOperation('DELETE_PROMOTION', templateName, 'success')
    return { success: true }
  }

  /**
   * Calculate promotional price
   */
  calculatePromotionalPrice(basePrice, templateName, quantity = 1) {
    try {
      const template = this.getPromotionTemplate(templateName)

      // Check if promotion is active
      const now = new Date()
      if (template.startDate && new Date(template.startDate) > now) {
        return basePrice // Promotion hasn't started
      }
      if (template.endDate && new Date(template.endDate) < now) {
        return basePrice // Promotion has ended
      }

      let promotionalPrice = basePrice

      switch (template.type) {
        case 'PERCENTAGE_OFF':
          promotionalPrice = basePrice * (1 - template.discount / 100)
          break
        case 'FIXED_PRICE':
          promotionalPrice = template.discount
          break
        case 'BUY_ONE_GET_ONE':
          // BOGO: every other item is free
          promotionalPrice = (basePrice * Math.ceil(quantity / 2)) / quantity
          break
        case 'VOLUME_DISCOUNT':
          // Apply volume discount based on quantity
          const discountTier = template.discount.find(t => quantity >= t.minQuantity)
          if (discountTier) {
            promotionalPrice = basePrice * (1 - discountTier.discount / 100)
          }
          break
        default:
          throw new Error(`Unknown promotion type: ${template.type}`)
      }

      return Math.max(0, promotionalPrice)
    } catch (err) {
      console.error(`[eBay Pricing] Error calculating promotional price:`, err)
      throw err
    }
  }

  /**
   * Bulk update prices
   */
  bulkUpdatePrices(priceUpdates) {
    const results = {
      successful: [],
      failed: [],
      total: priceUpdates.length,
    }

    for (const update of priceUpdates) {
      try {
        let newPrice = update.newPrice

        // Apply price rule if specified
        if (update.priceRule) {
          newPrice = this.applyPriceRule(update.basePrice, update.priceRule)
        }

        // Apply promotion if specified
        if (update.promotion) {
          newPrice = this.calculatePromotionalPrice(
            newPrice,
            update.promotion,
            update.quantity
          )
        }

        this._recordPriceChange(update.sku, update.basePrice, newPrice)

        results.successful.push({
          sku: update.sku,
          oldPrice: update.basePrice,
          newPrice: newPrice.toFixed(2),
        })
      } catch (err) {
        results.failed.push({
          sku: update.sku,
          error: err.message,
        })
      }
    }

    return results
  }

  /**
   * Get price history for SKU
   */
  getPriceHistory(sku, limit = 10) {
    const history = this.priceHistory.filter(h => h.sku === sku)
    return history.slice(-limit)
  }

  /**
   * Record price change
   */
  _recordPriceChange(sku, oldPrice, newPrice) {
    const record = {
      sku,
      oldPrice,
      newPrice,
      timestamp: new Date().toISOString(),
      change: ((newPrice - oldPrice) / oldPrice * 100).toFixed(2) + '%',
    }

    this.priceHistory.push(record)

    // Keep only last 1000 records
    if (this.priceHistory.length > 1000) {
      this.priceHistory.shift()
    }
  }

  /**
   * Get price statistics
   */
  getPriceStatistics(sku) {
    const history = this.getPriceHistory(sku, 100)

    if (history.length === 0) {
      return {
        sku,
        message: 'No price history available',
      }
    }

    const prices = history.map(h => h.newPrice)
    const changes = history.map(h => parseFloat(h.change))

    return {
      sku,
      currentPrice: prices[prices.length - 1],
      minPrice: Math.min(...prices),
      maxPrice: Math.max(...prices),
      averagePrice: (prices.reduce((a, b) => a + b, 0) / prices.length).toFixed(2),
      totalChanges: history.length,
      averageChange: (changes.reduce((a, b) => a + b, 0) / changes.length).toFixed(2) + '%',
      history: history.slice(-5),
    }
  }

  /**
   * Track promotion performance
   */
  trackPromotionPerformance(templateName, metrics) {
    try {
      const template = this.getPromotionTemplate(templateName)

      const performance = {
        templateName,
        type: template.type,
        startDate: template.startDate,
        endDate: template.endDate,
        metrics: {
          impressions: metrics.impressions || 0,
          clicks: metrics.clicks || 0,
          conversions: metrics.conversions || 0,
          revenue: metrics.revenue || 0,
          itemsSold: metrics.itemsSold || 0,
        },
        calculatedAt: new Date().toISOString(),
      }

      // Calculate CTR and conversion rate
      if (performance.metrics.impressions > 0) {
        performance.metrics.ctr = (
          (performance.metrics.clicks / performance.metrics.impressions) * 100
        ).toFixed(2) + '%'
      }

      if (performance.metrics.clicks > 0) {
        performance.metrics.conversionRate = (
          (performance.metrics.conversions / performance.metrics.clicks) * 100
        ).toFixed(2) + '%'
      }

      if (performance.metrics.itemsSold > 0) {
        performance.metrics.averageRevenuePerItem = (
          performance.metrics.revenue / performance.metrics.itemsSold
        ).toFixed(2)
      }

      return performance
    } catch (err) {
      console.error(`[eBay Pricing] Error tracking promotion performance:`, err)
      throw err
    }
  }

  /**
   * Log operation
   */
  _logOperation(operation, reference, status, details = '') {
    const logEntry = {
      timestamp: new Date().toISOString(),
      operation,
      reference,
      status,
      details,
    }

    this.operationLog.push(logEntry)

    // Keep only last 100 logs
    if (this.operationLog.length > 100) {
      this.operationLog.shift()
    }

    console.log(`[eBay Pricing] ${operation} ${reference}: ${status}`)
  }

  /**
   * Get operation log
   */
  getOperationLog(limit = 10) {
    return this.operationLog.slice(-limit)
  }

  /**
   * Clear operation log
   */
  clearOperationLog() {
    this.operationLog = []
  }
}

export default EbayPricingService
