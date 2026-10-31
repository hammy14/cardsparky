/**
 * eBay Analytics Service (Task 889)
 * Provides comprehensive analytics and reporting for eBay operations
 */

class EbayAnalyticsService {
  constructor() {
    this.salesMetrics = []
    this.profitAnalysis = []
    this.customerMetrics = []
    this.inventoryMetrics = []
    this.analyticsData = []
  }

  /**
   * Calculate sales metrics
   */
  calculateSalesMetrics(periodData = {}) {
    try {
      const { startDate, endDate, items = [] } = periodData

      const metrics = {
        periodStart: startDate,
        periodEnd: endDate,
        totalSales: 0,
        totalItemsSold: 0,
        averagePrice: 0,
        conversionRate: 0,
        topItems: [],
        byCategory: {},
        recordedAt: new Date().toISOString()
      }

      if (items.length > 0) {
        metrics.totalSales = items.reduce((sum, item) => sum + (item.price || 0), 0)
        metrics.totalItemsSold = items.length
        metrics.averagePrice = metrics.totalSales / items.length
        metrics.conversionRate = (items.filter(i => i.sold).length / items.length) * 100

        // Top items
        metrics.topItems = items
          .sort((a, b) => (b.price || 0) - (a.price || 0))
          .slice(0, 5)

        // By category
        items.forEach(item => {
          const cat = item.category || 'Uncategorized'
          if (!metrics.byCategory[cat]) {
            metrics.byCategory[cat] = { count: 0, total: 0 }
          }
          metrics.byCategory[cat].count++
          metrics.byCategory[cat].total += item.price || 0
        })
      }

      this.salesMetrics.push(metrics)
      return { success: true, metrics }
    } catch (err) {
      console.error('[Analytics] Sales metrics error:', err)
      throw err
    }
  }

  /**
   * Calculate profit analysis
   */
  calculateProfitAnalysis(items = []) {
    try {
      const analysis = {
        totalProfit: 0,
        totalCost: 0,
        totalRevenue: 0,
        averageProfitMargin: 0,
        byItem: [],
        recordedAt: new Date().toISOString()
      }

      items.forEach(item => {
        const cost = item.cost || 0
        const price = item.price || 0
        const fees = item.fees || 0
        const profit = price - cost - fees

        analysis.totalCost += cost
        analysis.totalRevenue += price
        analysis.totalProfit += profit

        analysis.byItem.push({
          itemId: item.itemId,
          itemName: item.name,
          cost,
          price,
          fees,
          profit,
          profitMargin: price > 0 ? ((profit / price) * 100).toFixed(2) : 0
        })
      })

      if (items.length > 0) {
        analysis.averageProfitMargin = (analysis.totalProfit / analysis.totalRevenue * 100).toFixed(2)
      }

      this.profitAnalysis.push(analysis)
      return { success: true, analysis }
    } catch (err) {
      console.error('[Analytics] Profit analysis error:', err)
      throw err
    }
  }

  /**
   * Calculate customer metrics
   */
  calculateCustomerMetrics(customers = []) {
    try {
      const metrics = {
        totalCustomers: customers.length,
        repeatCustomers: 0,
        averageOrderValue: 0,
        averageRating: 0,
        topCustomers: [],
        recordedAt: new Date().toISOString()
      }

      let totalSpent = 0
      let totalRating = 0

      customers.forEach(customer => {
        if (customer.purchaseCount > 1) metrics.repeatCustomers++
        totalSpent += customer.totalSpent || 0
        totalRating += customer.rating || 0
      })

      if (customers.length > 0) {
        metrics.averageOrderValue = (totalSpent / customers.length).toFixed(2)
        metrics.averageRating = (totalRating / customers.length).toFixed(2)
      }

      metrics.topCustomers = customers
        .sort((a, b) => (b.totalSpent || 0) - (a.totalSpent || 0))
        .slice(0, 10)

      this.customerMetrics.push(metrics)
      return { success: true, metrics }
    } catch (err) {
      console.error('[Analytics] Customer metrics error:', err)
      throw err
    }
  }

  /**
   * Calculate inventory metrics
   */
  calculateInventoryMetrics(inventory = []) {
    try {
      const metrics = {
        totalItems: inventory.length,
        totalValue: 0,
        averageValue: 0,
        lowStockItems: 0,
        outOfStockItems: 0,
        turnoverRate: 0,
        recordedAt: new Date().toISOString()
      }

      inventory.forEach(item => {
        metrics.totalValue += item.value || 0
        if (item.quantity < 5) metrics.lowStockItems++
        if (item.quantity === 0) metrics.outOfStockItems++
      })

      if (inventory.length > 0) {
        metrics.averageValue = (metrics.totalValue / inventory.length).toFixed(2)
      }

      this.inventoryMetrics.push(metrics)
      return { success: true, metrics }
    } catch (err) {
      console.error('[Analytics] Inventory metrics error:', err)
      throw err
    }
  }

  /**
   * Get sales metrics
   */
  getSalesMetrics(limit = 10) {
    return this.salesMetrics.slice(-limit)
  }

  /**
   * Get profit analysis
   */
  getProfitAnalysis(limit = 10) {
    return this.profitAnalysis.slice(-limit)
  }

  /**
   * Get customer metrics
   */
  getCustomerMetrics(limit = 10) {
    return this.customerMetrics.slice(-limit)
  }

  /**
   * Get inventory metrics
   */
  getInventoryMetrics(limit = 10) {
    return this.inventoryMetrics.slice(-limit)
  }

  /**
   * Get analytics summary
   */
  getAnalyticsSummary() {
    const lastSales = this.salesMetrics[this.salesMetrics.length - 1]
    const lastProfit = this.profitAnalysis[this.profitAnalysis.length - 1]
    const lastCustomer = this.customerMetrics[this.customerMetrics.length - 1]
    const lastInventory = this.inventoryMetrics[this.inventoryMetrics.length - 1]

    return {
      sales: lastSales || null,
      profit: lastProfit || null,
      customers: lastCustomer || null,
      inventory: lastInventory || null,
      timestamp: new Date().toISOString()
    }
  }

  /**
   * Clear analytics
   */
  clearAnalytics() {
    this.salesMetrics = []
    this.profitAnalysis = []
    this.customerMetrics = []
    this.inventoryMetrics = []
  }
}

export default EbayAnalyticsService
