/**
 * eBay Browse API Service
 * Integrates with eBay Browse API for market research and competitor analysis
 */

import EbayApiClient from './ebayClient.js'

class EbayBrowseService {
  // Browse is a public-marketplace, read-only API. It can run either as a
  // specific user's connection (userId set) or as the app-level client
  // (userId omitted) for admin market-data lookups that aren't tied to any
  // individual seller's account.
  constructor(oauth, userId = null) {
    this.client = new EbayApiClient(oauth, { userId })
    this.userId = userId
    this.searchLog = []
    this.marketData = []
  }

  /**
   * Search active listings on eBay (Browse API).
   */
  async searchItems(searchTerm, options = {}) {
    try {
      if (!searchTerm) throw new Error('Search term is required')

      const results = await this.client.searchItems({
        q: searchTerm,
        limit: options.limit || 50,
        offset: options.offset || 0,
        sort: options.sort || 'newlyListed',
        // Browse API's `filter` param is a string expression, e.g.
        // "price:[10..50],conditionIds:{1000}" - pass through as-is if given.
        filter: typeof options.filter === 'string' ? options.filter : undefined,
      })

      const items = results.itemSummaries || []
      this._logSearch(searchTerm, 'success', items.length)

      return {
        success: true,
        searchTerm,
        items,
        total: results.total || items.length,
        timestamp: new Date().toISOString()
      }
    } catch (err) {
      this._logSearch(searchTerm, 'error', err.message)
      console.error('[eBay Browse] Search error:', err)
      throw err
    }
  }

  /**
   * Search for specific card
   */
  async searchCard(cardName, options = {}) {
    try {
      if (!cardName) throw new Error('Card name is required')
      return await this.searchItems(cardName, options)
    } catch (err) {
      console.error('[eBay Browse] Card search error:', err)
      throw err
    }
  }

  /**
   * "Trending" is not a real eBay Browse API concept - there is no
   * trending/sort=trending endpoint. This approximates it by sorting active
   * listings by highest watch/view count within a category, which is the
   * closest real signal Browse actually exposes.
   */
  async getTrendingItems(category = 'Trading Cards', options = {}) {
    try {
      const results = await this.searchByCategory(category, {
        ...options,
        sort: 'watchCountDescending',
      })
      return { ...results, note: 'Approximated from active-listing watch counts; eBay Browse API has no dedicated "trending" endpoint.' }
    } catch (err) {
      console.error('[eBay Browse] Trending items error:', err)
      throw err
    }
  }

  /**
   * Get item details for a single active listing.
   */
  async getItemDetails(itemId) {
    try {
      if (!itemId) throw new Error('Item ID is required')
      const item = await this.client.getItem(itemId)
      return { success: true, itemId, item, timestamp: new Date().toISOString() }
    } catch (err) {
      console.error('[eBay Browse] Item details error:', err)
      throw err
    }
  }

  /**
   * Search within a category. Browse API's search takes a category_ids
   * filter rather than a separate "search by category" endpoint.
   */
  async searchByCategory(category, options = {}) {
    try {
      if (!category) throw new Error('Category is required')
      const results = await this.client.searchItems({
        category_ids: category,
        limit: options.limit || 50,
        offset: options.offset || 0,
        sort: options.sort || 'newlyListed',
      })
      const items = results.itemSummaries || []
      return { success: true, category, items, total: results.total || items.length, timestamp: new Date().toISOString() }
    } catch (err) {
      console.error('[eBay Browse] Category search error:', err)
      throw err
    }
  }

  /**
   * Browse API's search doesn't support filtering by a specific seller
   * directly; the documented approach is a keyword search with a
   * seller-scoped filter string. This is a best-effort approximation.
   */
  async searchBySeller(sellerId, options = {}) {
    try {
      if (!sellerId) throw new Error('Seller ID is required')
      const results = await this.client.searchItems({
        q: options.q || '',
        filter: `sellers:{${sellerId}}`,
        limit: options.limit || 50,
        offset: options.offset || 0,
      })
      const items = results.itemSummaries || []
      return { success: true, sellerId, items, total: results.total || items.length, timestamp: new Date().toISOString() }
    } catch (err) {
      console.error('[eBay Browse] Seller search error:', err)
      throw err
    }
  }

  /**
   * IMPORTANT: eBay's Browse API only exposes ACTIVE listings, never sold
   * prices. There is no price-history endpoint here. Real sold-comp history
   * requires the separate, access-restricted Marketplace Insights API
   * (apply via developer.ebay.com/grow/application-growth-check). This
   * method intentionally does not pretend to return sold-price history -
   * it throws so callers don't silently display fabricated data.
   */
  async getPriceHistory() {
    const err = new Error(
      'Sold-price history is not available via the Browse API. It requires eBay\'s ' +
      'Marketplace Insights API, which needs separate application approval ' +
      '(see developer.ebay.com/grow/application-growth-check). Currently only ' +
      'active-listing prices (asking prices, not sold prices) are available.'
    )
    err.code = 'EBAY_SOLD_HISTORY_UNAVAILABLE'
    throw err
  }

  /**
   * Collect market data for analysis
   */
  async collectMarketData(searchTerms, options = {}) {
    if (!Array.isArray(searchTerms)) {
      throw new Error('searchTerms must be an array of search term strings')
    }

    const results = {
      collected: [],
      failed: [],
      total: searchTerms.length,
      startTime: new Date().toISOString()
    }

    for (const term of searchTerms) {
      try {
        const searchResults = await this.searchItems(term, {
          limit: options.limit || 100
        })

        const marketDataPoints = searchResults.items.map(item => ({
          searchTerm: term,
          itemId: item.itemId,
          title: item.title,
          price: item.price,
          condition: item.condition,
          sellerId: item.sellerId,
          listingDate: item.listingDate,
          soldDate: item.soldDate,
          soldPrice: item.soldPrice,
          demandLevel: this._calculateDemandLevel(item),
          collectedAt: new Date().toISOString()
        }))

        this.marketData.push(...marketDataPoints)
        results.collected.push({
          term,
          count: marketDataPoints.length
        })
      } catch (err) {
        results.failed.push({
          term,
          error: err.message
        })
      }
    }

    results.endTime = new Date().toISOString()
    return results
  }

  /**
   * Calculate demand level based on item data
   */
  _calculateDemandLevel(item) {
    const views = item.viewCount || 0
    const watchers = item.watchCount || 0
    const sold = item.soldCount || 0

    const demandScore = (views * 0.1) + (watchers * 0.3) + (sold * 0.6)

    if (demandScore > 100) return 'VERY_HIGH'
    if (demandScore > 50) return 'HIGH'
    if (demandScore > 20) return 'MEDIUM'
    if (demandScore > 5) return 'LOW'
    return 'VERY_LOW'
  }

  /**
   * Get market statistics
   */
  getMarketStatistics(searchTerm = null) {
    let data = this.marketData

    if (searchTerm) {
      data = data.filter(d => d.searchTerm === searchTerm)
    }

    if (data.length === 0) {
      return {
        message: 'No market data available',
        count: 0
      }
    }

    const prices = data.map(d => d.price).filter(p => p)
    const conditions = {}
    const demandLevels = {}

    data.forEach(d => {
      conditions[d.condition] = (conditions[d.condition] || 0) + 1
      demandLevels[d.demandLevel] = (demandLevels[d.demandLevel] || 0) + 1
    })

    return {
      totalItems: data.length,
      averagePrice: prices.length > 0 ? prices.reduce((a, b) => a + b, 0) / prices.length : 0,
      minPrice: prices.length > 0 ? Math.min(...prices) : 0,
      maxPrice: prices.length > 0 ? Math.max(...prices) : 0,
      medianPrice: prices.length > 0 ? this._calculateMedian(prices) : 0,
      byCondition: conditions,
      byDemandLevel: demandLevels,
      searchTerm: searchTerm || 'ALL'
    }
  }

  /**
   * Calculate median price
   */
  _calculateMedian(prices) {
    const sorted = [...prices].sort((a, b) => a - b)
    const mid = Math.floor(sorted.length / 2)
    return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
  }

  /**
   * Log search operation
   */
  _logSearch(searchTerm, status, details) {
    const logEntry = {
      timestamp: new Date().toISOString(),
      searchTerm,
      status,
      details
    }

    this.searchLog.push(logEntry)

    // Keep only last 100 logs
    if (this.searchLog.length > 100) {
      this.searchLog.shift()
    }

    console.log(`[eBay Browse] Search "${searchTerm}": ${status}`)
  }

  /**
   * Get search log
   */
  getSearchLog(limit = 10) {
    return this.searchLog.slice(-limit)
  }

  /**
   * Clear search log
   */
  clearSearchLog() {
    this.searchLog = []
  }

  /**
   * Clear market data
   */
  clearMarketData() {
    this.marketData = []
  }

  /**
   * Get market data
   */
  getMarketData(limit = 100) {
    return this.marketData.slice(-limit)
  }
}

export default EbayBrowseService
