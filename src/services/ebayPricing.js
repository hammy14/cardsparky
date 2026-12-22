/**
 * eBay Pricing & Promotion Management Service
 * Handles price adjustment rules, promotion templates, and bulk pricing updates.
 *
 * Task #2363: price rules and promotion templates are now persisted to MySQL
 * (owner-scoped) instead of in-memory Maps. Previously the service was
 * instantiated per request with empty Maps, so a rule created in one request
 * was gone by the next — effectively nothing persisted at all. Price history
 * and the operation log remain in-memory (transient telemetry, out of scope).
 *
 * Pass a mysql2 pool and the owner: new EbayPricingService(pool, owner).
 */

class EbayPricingService {
  constructor(pool = null, owner = 'default') {
    this.pool = pool
    this.owner = owner
    this.priceHistory = []
    this.operationLog = []
    this._ready = false
  }

  async _ensure() {
    if (this._ready || !this.pool) return
    await this.pool.query(`CREATE TABLE IF NOT EXISTS ebay_pricing_rules (
      owner VARCHAR(25) NOT NULL,
      name VARCHAR(100) NOT NULL,
      type VARCHAR(20) NOT NULL,
      value JSON NULL,
      min_price DECIMAL(12,2) NOT NULL DEFAULT 0,
      max_price DECIMAL(12,2) NULL,
      conditions JSON NULL,
      active TINYINT(1) NOT NULL DEFAULT 1,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (owner, name)
    )`).catch(() => {})
    await this.pool.query(`CREATE TABLE IF NOT EXISTS ebay_card_promotions (
      owner VARCHAR(25) NOT NULL,
      name VARCHAR(100) NOT NULL,
      type VARCHAR(30) NOT NULL,
      discount JSON NULL,
      start_date DATETIME NULL,
      end_date DATETIME NULL,
      applicable_items JSON NULL,
      conditions JSON NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (owner, name)
    )`).catch(() => {})
    this._ready = true
  }

  _requirePool() {
    if (!this.pool) throw new Error('Pricing storage is not configured')
  }

  static _parseJson(v, fallback) {
    if (v == null) return fallback
    if (typeof v === 'object') return v
    try { return JSON.parse(v) } catch { return fallback }
  }

  _ruleFromRow(row) {
    return {
      name: row.name,
      type: row.type,
      value: EbayPricingService._parseJson(row.value, row.value),
      minPrice: Number(row.min_price) || 0,
      maxPrice: row.max_price == null ? Infinity : Number(row.max_price),
      conditions: EbayPricingService._parseJson(row.conditions, {}),
      active: Boolean(row.active),
      createdAt: row.created_at,
    }
  }

  _promoFromRow(row) {
    return {
      name: row.name,
      type: row.type,
      discount: EbayPricingService._parseJson(row.discount, row.discount),
      startDate: row.start_date,
      endDate: row.end_date,
      applicableItems: EbayPricingService._parseJson(row.applicable_items, []),
      conditions: EbayPricingService._parseJson(row.conditions, {}),
      createdAt: row.created_at,
    }
  }

  /** Create or replace a price adjustment rule */
  async createPriceRule(ruleName, ruleData) {
    try {
      this._requirePool()
      if (!ruleName) throw new Error('Rule name is required')
      if (!ruleData.type) throw new Error('Rule type is required')
      await this._ensure()
      const maxPrice = (ruleData.maxPrice == null || ruleData.maxPrice === Infinity) ? null : ruleData.maxPrice
      await this.pool.query(
        `INSERT INTO ebay_pricing_rules (owner, name, type, value, min_price, max_price, conditions, active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE type = VALUES(type), value = VALUES(value),
           min_price = VALUES(min_price), max_price = VALUES(max_price),
           conditions = VALUES(conditions), active = VALUES(active)`,
        [this.owner, ruleName, ruleData.type, JSON.stringify(ruleData.value ?? null),
         ruleData.minPrice || 0, maxPrice, JSON.stringify(ruleData.conditions || {}),
         ruleData.active !== false ? 1 : 0]
      )
      this._logOperation('CREATE_RULE', ruleName, 'success')
      return { success: true, rule: await this.getPriceRule(ruleName) }
    } catch (err) {
      this._logOperation('CREATE_RULE', ruleName, 'error', err.message)
      throw err
    }
  }

  async getPriceRule(ruleName) {
    this._requirePool()
    await this._ensure()
    const [[row]] = await this.pool.query(
      `SELECT * FROM ebay_pricing_rules WHERE owner = ? AND name = ? LIMIT 1`,
      [this.owner, ruleName]
    )
    if (!row) throw new Error(`Price rule '${ruleName}' not found`)
    return this._ruleFromRow(row)
  }

  async listPriceRules() {
    this._requirePool()
    await this._ensure()
    const [rows] = await this.pool.query(
      `SELECT * FROM ebay_pricing_rules WHERE owner = ? ORDER BY name`, [this.owner]
    )
    return rows.map(r => this._ruleFromRow(r))
  }

  async deletePriceRule(ruleName) {
    this._requirePool()
    await this._ensure()
    const [res] = await this.pool.query(
      `DELETE FROM ebay_pricing_rules WHERE owner = ? AND name = ?`, [this.owner, ruleName]
    )
    if (!res.affectedRows) throw new Error(`Price rule '${ruleName}' not found`)
    this._logOperation('DELETE_RULE', ruleName, 'success')
    return { success: true }
  }

  /** Apply a stored price rule to a base price */
  async applyPriceRule(basePrice, ruleName) {
    const rule = await this.getPriceRule(ruleName)
    if (!rule.active) throw new Error(`Price rule '${ruleName}' is not active`)
    if (basePrice < rule.minPrice || basePrice > rule.maxPrice) return basePrice

    let adjustedPrice = basePrice
    switch (rule.type) {
      case 'PERCENTAGE':
        adjustedPrice = basePrice * (1 + Number(rule.value) / 100)
        break
      case 'FIXED':
        adjustedPrice = basePrice + Number(rule.value)
        break
      case 'TIERED':
        adjustedPrice = this._applyTieredPricing(basePrice, rule)
        break
      default:
        throw new Error(`Unknown rule type: ${rule.type}`)
    }
    return Math.max(0, adjustedPrice)
  }

  _applyTieredPricing(basePrice, rule) {
    const tiers = Array.isArray(rule.value) ? rule.value : []
    for (const tier of tiers) {
      if (basePrice >= tier.minPrice && basePrice <= tier.maxPrice) {
        return basePrice * (1 + tier.adjustment / 100)
      }
    }
    return basePrice
  }

  /** Create or replace a promotion template */
  async createPromotionTemplate(templateName, promotionData) {
    try {
      this._requirePool()
      if (!templateName) throw new Error('Template name is required')
      if (!promotionData.type) throw new Error('Promotion type is required')
      await this._ensure()
      await this.pool.query(
        `INSERT INTO ebay_card_promotions (owner, name, type, discount, start_date, end_date, applicable_items, conditions)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE type = VALUES(type), discount = VALUES(discount),
           start_date = VALUES(start_date), end_date = VALUES(end_date),
           applicable_items = VALUES(applicable_items), conditions = VALUES(conditions)`,
        [this.owner, templateName, promotionData.type, JSON.stringify(promotionData.discount ?? null),
         promotionData.startDate || null, promotionData.endDate || null,
         JSON.stringify(promotionData.applicableItems || []), JSON.stringify(promotionData.conditions || {})]
      )
      this._logOperation('CREATE_PROMOTION', templateName, 'success')
      return { success: true, template: await this.getPromotionTemplate(templateName) }
    } catch (err) {
      this._logOperation('CREATE_PROMOTION', templateName, 'error', err.message)
      throw err
    }
  }

  async getPromotionTemplate(templateName) {
    this._requirePool()
    await this._ensure()
    const [[row]] = await this.pool.query(
      `SELECT * FROM ebay_card_promotions WHERE owner = ? AND name = ? LIMIT 1`,
      [this.owner, templateName]
    )
    if (!row) throw new Error(`Promotion template '${templateName}' not found`)
    return this._promoFromRow(row)
  }

  async listPromotionTemplates() {
    this._requirePool()
    await this._ensure()
    const [rows] = await this.pool.query(
      `SELECT * FROM ebay_card_promotions WHERE owner = ? ORDER BY name`, [this.owner]
    )
    return rows.map(r => this._promoFromRow(r))
  }

  async deletePromotionTemplate(templateName) {
    this._requirePool()
    await this._ensure()
    const [res] = await this.pool.query(
      `DELETE FROM ebay_card_promotions WHERE owner = ? AND name = ?`, [this.owner, templateName]
    )
    if (!res.affectedRows) throw new Error(`Promotion template '${templateName}' not found`)
    this._logOperation('DELETE_PROMOTION', templateName, 'success')
    return { success: true }
  }

  /** Calculate a promotional price from a stored template */
  async calculatePromotionalPrice(basePrice, templateName, quantity = 1) {
    const template = await this.getPromotionTemplate(templateName)
    const now = new Date()
    if (template.startDate && new Date(template.startDate) > now) return basePrice
    if (template.endDate && new Date(template.endDate) < now) return basePrice

    let promotionalPrice = basePrice
    switch (template.type) {
      case 'PERCENTAGE_OFF':
        promotionalPrice = basePrice * (1 - Number(template.discount) / 100)
        break
      case 'FIXED_PRICE':
        promotionalPrice = Number(template.discount)
        break
      case 'BUY_ONE_GET_ONE':
        promotionalPrice = (basePrice * Math.ceil(quantity / 2)) / quantity
        break
      case 'VOLUME_DISCOUNT': {
        const tiers = Array.isArray(template.discount) ? template.discount : []
        const discountTier = tiers.find(t => quantity >= t.minQuantity)
        if (discountTier) promotionalPrice = basePrice * (1 - discountTier.discount / 100)
        break
      }
      default:
        throw new Error(`Unknown promotion type: ${template.type}`)
    }
    return Math.max(0, promotionalPrice)
  }

  /** Bulk update prices, optionally applying a rule and/or promotion */
  async bulkUpdatePrices(priceUpdates) {
    const results = { successful: [], failed: [], total: priceUpdates.length }
    for (const update of priceUpdates) {
      try {
        let newPrice = update.newPrice
        if (update.priceRule) newPrice = await this.applyPriceRule(update.basePrice, update.priceRule)
        if (update.promotion) newPrice = await this.calculatePromotionalPrice(newPrice, update.promotion, update.quantity)
        this._recordPriceChange(update.sku, update.basePrice, newPrice)
        results.successful.push({ sku: update.sku, oldPrice: update.basePrice, newPrice: newPrice.toFixed(2) })
      } catch (err) {
        results.failed.push({ sku: update.sku, error: err.message })
      }
    }
    return results
  }

  getPriceHistory(sku, limit = 10) {
    const history = this.priceHistory.filter(h => h.sku === sku)
    return history.slice(-limit)
  }

  _recordPriceChange(sku, oldPrice, newPrice) {
    const record = {
      sku, oldPrice, newPrice,
      timestamp: new Date().toISOString(),
      change: ((newPrice - oldPrice) / oldPrice * 100).toFixed(2) + '%',
    }
    this.priceHistory.push(record)
    if (this.priceHistory.length > 1000) this.priceHistory.shift()
  }

  getPriceStatistics(sku) {
    const history = this.getPriceHistory(sku, 100)
    if (history.length === 0) return { sku, message: 'No price history available' }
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

  async trackPromotionPerformance(templateName, metrics) {
    const template = await this.getPromotionTemplate(templateName)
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
    if (performance.metrics.impressions > 0) {
      performance.metrics.ctr = ((performance.metrics.clicks / performance.metrics.impressions) * 100).toFixed(2) + '%'
    }
    if (performance.metrics.clicks > 0) {
      performance.metrics.conversionRate = ((performance.metrics.conversions / performance.metrics.clicks) * 100).toFixed(2) + '%'
    }
    if (performance.metrics.itemsSold > 0) {
      performance.metrics.averageRevenuePerItem = (performance.metrics.revenue / performance.metrics.itemsSold).toFixed(2)
    }
    return performance
  }

  _logOperation(operation, reference, status, details = '') {
    this.operationLog.push({ timestamp: new Date().toISOString(), operation, reference, status, details })
    if (this.operationLog.length > 100) this.operationLog.shift()
    console.log(`[eBay Pricing] ${operation} ${reference}: ${status}`)
  }

  getOperationLog(limit = 10) {
    return this.operationLog.slice(-limit)
  }

  clearOperationLog() {
    this.operationLog = []
  }
}

export default EbayPricingService
