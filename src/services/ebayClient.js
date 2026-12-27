/**
 * eBay API Client Wrapper Library
 * Provides modular methods for all eBay API endpoints with retry logic and error handling
 */

import { getEbayEndpoint, EBAY_CONFIG } from '../config/ebay.js'

class EbayApiClient {
  /**
   * @param {EbayOAuthService} oauth - shared OAuth service instance (DB-backed)
   * @param {object} options
   * @param {number|string} [options.userId] - CardSparky user id; when set,
   *   requests authenticate as that user's connected eBay account (3-legged).
   *   When omitted, requests use the app-level client-credentials token
   *   (2-legged) - only valid for public marketplace endpoints like Browse.
   */
  constructor(oauth, { userId, appScope } = {}) {
    if (!oauth) throw new Error('EbayApiClient requires an EbayOAuthService instance')
    this.oauth = oauth
    this.userId = userId
    // When set (and no userId), requests use an app-level token minted for
    // this specific scope set - e.g. Marketplace Insights. When omitted,
    // app-level requests use the base scope.
    this.appScope = appScope
    this.requestCount = 0
    this.errorCount = 0
  }

  /**
   * Make HTTP request to eBay API with retry logic
   */
  async request(method, endpoint, data = null, options = {}) {
    const { retries = EBAY_CONFIG.RETRY.MAX_ATTEMPTS, timeout = 30000 } = options

    let lastError
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        return await this._makeRequest(method, endpoint, data, timeout)
      } catch (err) {
        lastError = err
        const isRetryable = this._isRetryableError(err)

        if (attempt < retries && isRetryable) {
          const delay = this._calculateBackoffDelay(attempt)
          console.warn(
            `[eBay API] Request failed (attempt ${attempt}/${retries}), retrying in ${delay}ms:`,
            err.message
          )
          await this._sleep(delay)
        } else {
          throw err
        }
      }
    }

    throw lastError
  }

  /**
   * Internal method to make HTTP request
   */
  async _makeRequest(method, endpoint, data, timeout) {
    const accessToken = this.userId
      ? await this.oauth.getValidAccessToken(this.userId)
      : await this.oauth.getValidAppAccessToken(this.appScope || undefined)

    const url = endpoint.startsWith('http') ? endpoint : `${getEbayEndpoint('API')}${endpoint}`

    const options = {
      method,
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-EBAY-C-MARKETPLACE-ID': 'EBAY_US',
      },
      timeout,
    }

    if (data) {
      options.body = JSON.stringify(data)
    }

    this.requestCount++

    try {
      const response = await fetch(url, options)

      // Log response headers for rate limit info
      const callLimit = response.headers.get('X-EBAY-API-CALL-LIMIT')
      if (callLimit) {
        console.debug(`[eBay API] Call limit: ${callLimit}`)
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw this._createApiError(response.status, errorData)
      }

      return await response.json()
    } catch (err) {
      this.errorCount++
      throw err
    }
  }

  /**
   * Create standardized API error
   */
  _createApiError(status, data) {
    const error = new Error(
      data.message || data.error_description || `eBay API Error: ${status}`
    )
    error.status = status
    error.code = data.error_code || data.error
    error.details = data
    return error
  }

  /**
   * Check if error is retryable
   */
  _isRetryableError(err) {
    // Retry on network errors, timeouts, and 5xx errors
    if (err.code === 'ECONNREFUSED' || err.code === 'ETIMEDOUT') return true
    if (err.status >= 500) return true
    if (err.status === 429) return true // Rate limited
    return false
  }

  /**
   * Calculate exponential backoff delay
   */
  _calculateBackoffDelay(attempt) {
    const delay = EBAY_CONFIG.RETRY.INITIAL_DELAY * Math.pow(
      EBAY_CONFIG.RETRY.BACKOFF_MULTIPLIER,
      attempt - 1
    )
    return Math.min(delay, EBAY_CONFIG.RETRY.MAX_DELAY)
  }

  /**
   * Sleep utility
   */
  _sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  // ── Browse API Methods ──────────────────────────────────────────────────

  /**
   * Search for items on eBay (Browse API - active listings only).
   * Accepts any of Browse's real query params: q, category_ids, filter,
   * sort, limit, offset. See:
   * https://developer.ebay.com/api-docs/buy/browse/resources/item_summary/methods/search
   */
  async searchItems(params = {}) {
    const query = new URLSearchParams()
    if (params.q) query.set('q', params.q)
    if (params.category_ids) query.set('category_ids', params.category_ids)
    if (params.filter) query.set('filter', params.filter)
    query.set('sort', params.sort || 'newlyListed')
    query.set('limit', String(params.limit || 50))
    query.set('offset', String(params.offset || 0))

    return this.request('GET', `/buy/browse/v1/item_summary/search?${query.toString()}`)
  }

  /**
   * Get item details
   */
  async getItem(itemId) {
    return this.request('GET', `/buy/browse/v1/item/${itemId}`)
  }

  /**
   * Get item by legacy ID
   */
  async getItemByLegacyId(legacyItemId) {
    return this.request('GET', `/buy/browse/v1/item/get_item_by_legacy_id?legacy_item_id=${legacyItemId}`)
  }

  // ── Marketplace Insights API (SOLD/completed items) ──────────────────────
  // RESTRICTED: requires an approved Application Growth Check + the
  // buy.marketplace.insights scope. The client must be constructed with
  // { appScope: EBAY_CONFIG.MARKETPLACE_INSIGHTS_SCOPE }. Returns sold items
  // from roughly the last 90 days. This is the programmatic equivalent of
  // Seller Hub -> Research -> Product Research (Terapeak).

  /**
   * Search sold/completed items.
   */
  async getItemSales(query, options = {}) {
    const params = new URLSearchParams()
    params.set('q', query)
    if (options.category_ids) params.set('category_ids', options.category_ids)
    if (options.filter) params.set('filter', options.filter)
    params.set('limit', String(options.limit || 50))
    params.set('offset', String(options.offset || 0))
    return this.request('GET', `/buy/marketplace_insights/v1/item_sales/search?${params.toString()}`)
  }

  // ── Inventory API Methods ──────────────────────────────────────────────

  /**
   * Get inventory items
   */
  async getInventoryItems(options = {}) {
    // Only limit/offset are valid for this eBay endpoint. Do NOT spread caller
    // options (routes pass req.query, which includes our own `owner` param and
    // would make eBay 400 on the unknown query parameter).
    const params = new URLSearchParams({
      limit: options.limit || 25,
      offset: options.offset || 0,
    })

    return this.request('GET', `/sell/inventory/v1/inventory_item?${params}`)
  }

  /**
   * Get inventory item by SKU
   */
  async getInventoryItem(sku) {
    return this.request('GET', `/sell/inventory/v1/inventory_item/${sku}`)
  }

  /**
   * Create inventory item
   */
  async createInventoryItem(sku, itemData) {
    return this.request('POST', `/sell/inventory/v1/inventory_item/${sku}`, itemData)
  }

  /**
   * Update inventory item
   */
  async updateInventoryItem(sku, itemData) {
    return this.request('PUT', `/sell/inventory/v1/inventory_item/${sku}`, itemData)
  }

  /**
   * Delete inventory item
   */
  async deleteInventoryItem(sku) {
    return this.request('DELETE', `/sell/inventory/v1/inventory_item/${sku}`)
  }

  // ── Listing API Methods (real eBay flow) ────────────────────────────────
  // eBay has no single "create a listing" call. The actual flow is:
  //   1. createOrReplaceInventoryItem(sku, ...)   - product data
  //   2. createOffer({ sku, ... })                - price/qty/policies -> offerId
  //   3. publishOffer(offerId)                    - makes it a live listing
  // (`/sell/listing/v1/item_draft` used in earlier versions of this file does
  // not exist in eBay's API and was never callable.)

  /**
   * Create an offer for an existing inventory item (step 2 above).
   */
  async createOffer(offerData) {
    return this.request('POST', `/sell/inventory/v1/offer`, offerData)
  }

  /**
   * Update an offer before publishing (or to revise a still-unpublished draft).
   */
  async updateOffer(offerId, offerData) {
    return this.request('PUT', `/sell/inventory/v1/offer/${offerId}`, offerData)
  }

  /**
   * Publish an offer, creating a live eBay listing (step 3 above).
   */
  async publishOffer(offerId) {
    return this.request('POST', `/sell/inventory/v1/offer/${offerId}/publish`)
  }

  /**
   * Withdraw (end) a published listing.
   */
  async withdrawOffer(offerId) {
    return this.request('POST', `/sell/inventory/v1/offer/${offerId}/withdraw`)
  }

  /**
   * Get an offer by id.
   */
  async getOffer(offerId) {
    return this.request('GET', `/sell/inventory/v1/offer/${offerId}`)
  }

  /**
   * Get all offers for a given SKU.
   */
  async getOffersForSku(sku) {
    return this.request('GET', `/sell/inventory/v1/offer?sku=${encodeURIComponent(sku)}`)
  }

  /**
   * Delete an offer.
   */
  async deleteOffer(offerId) {
    return this.request('DELETE', `/sell/inventory/v1/offer/${offerId}`)
  }

  // ── Account API Methods (business policies & locations) ────────────────
  // Publishing an offer requires the seller to already have opted into
  // Business Policies and have at least one fulfillment/payment/return
  // policy and one inventory location set up on their eBay account.

  async getFulfillmentPolicies(marketplaceId = EBAY_CONFIG.MARKETPLACE_ID) {
    return this.request('GET', `/sell/account/v1/fulfillment_policy?marketplace_id=${marketplaceId}`)
  }

  async getPaymentPolicies(marketplaceId = EBAY_CONFIG.MARKETPLACE_ID) {
    return this.request('GET', `/sell/account/v1/payment_policy?marketplace_id=${marketplaceId}`)
  }

  async getReturnPolicies(marketplaceId = EBAY_CONFIG.MARKETPLACE_ID) {
    return this.request('GET', `/sell/account/v1/return_policy?marketplace_id=${marketplaceId}`)
  }

  async getInventoryLocations() {
    return this.request('GET', `/sell/inventory/v1/location`)
  }

  // ── Taxonomy API Methods (category resolution) ──────────────────────────

  /**
   * Suggest the best-matching leaf category for free-text query, e.g.
   * "Baseball trading card". Resolves the numeric categoryId eBay needs on
   * an offer, without us maintaining our own hardcoded category table.
   */
  async getCategorySuggestions(query, categoryTreeId = EBAY_CONFIG.DEFAULT_CATEGORY_TREE_ID) {
    return this.request(
      'GET',
      `/commerce/taxonomy/v1/category_tree/${categoryTreeId}/get_category_suggestions?q=${encodeURIComponent(query)}`
    )
  }

  /**
   * Get the default category tree id for a marketplace (needed before the
   * first getCategorySuggestions call in a new environment).
   */
  async getDefaultCategoryTreeId(marketplaceId = EBAY_CONFIG.MARKETPLACE_ID) {
    return this.request('GET', `/commerce/taxonomy/v1/get_default_category_tree_id?marketplace_id=${marketplaceId}`)
  }

  /**
   * Get required/recommended item aspects for a category (e.g. "Sport",
   * "Player/Athlete", "Grade") so we know what to send in product.aspects.
   */
  async getItemAspectsForCategory(categoryId, categoryTreeId = EBAY_CONFIG.DEFAULT_CATEGORY_TREE_ID) {
    return this.request(
      'GET',
      `/commerce/taxonomy/v1/category_tree/${categoryTreeId}/get_item_aspects_for_category?category_id=${categoryId}`
    )
  }

  // ── Order API Methods ──────────────────────────────────────────────────

  /**
   * Get orders
   */
  async getOrders(options = {}) {
    // Whitelist eBay-valid params only. Routes pass req.query (which includes
    // our own `owner`); forwarding unknown params makes eBay 400.
    const params = new URLSearchParams({
      limit: options.limit || 25,
      offset: options.offset || 0,
    })
    if (options.filter) params.set('filter', options.filter)

    return this.request('GET', `/sell/fulfillment/v1/order?${params}`)
  }

  /**
   * Get order by ID
   */
  async getOrder(orderId) {
    return this.request('GET', `/sell/fulfillment/v1/order/${orderId}`)
  }

  /**
   * Create shipping fulfillment
   */
  async createShippingFulfillment(orderId, fulfillmentData) {
    return this.request(
      'POST',
      `/sell/fulfillment/v1/order/${orderId}/shipping_fulfillment`,
      fulfillmentData
    )
  }

  /**
   * Get shipping fulfillments
   */
  async getShippingFulfillments(orderId) {
    return this.request('GET', `/sell/fulfillment/v1/order/${orderId}/shipping_fulfillment`)
  }

  // ── Analytics API Methods ──────────────────────────────────────────────

  /**
   * Get traffic report
   */
  async getTrafficReport(options = {}) {
    const params = new URLSearchParams({
      dimension: options.dimension || 'DAY',
      filter: options.filter || '',
      ...options,
    })

    return this.request('GET', `/sell/analytics/v1/traffic_report?${params}`)
  }

  /**
   * Get sales report
   */
  async getSalesReport(options = {}) {
    const params = new URLSearchParams({
      dimension: options.dimension || 'DAY',
      filter: options.filter || '',
      ...options,
    })

    return this.request('GET', `/sell/analytics/v1/sales_report?${params}`)
  }

  /**
   * Get customer service metrics
   */
  async getCustomerServiceMetrics(options = {}) {
    const params = new URLSearchParams({
      metric_type: options.metricType || 'ITEM_NOT_AS_DESCRIBED',
      ...options,
    })

    return this.request('GET', `/sell/analytics/v1/customer_service_metric?${params}`)
  }

  // ── Utility Methods ────────────────────────────────────────────────────

  /**
   * Get client statistics
   */
  getStats() {
    return {
      userId: this.userId,
      totalRequests: this.requestCount,
      totalErrors: this.errorCount,
      errorRate: this.requestCount > 0 ? (this.errorCount / this.requestCount * 100).toFixed(2) + '%' : '0%',
    }
  }

  /**
   * Reset statistics
   */
  resetStats() {
    this.requestCount = 0
    this.errorCount = 0
  }
}

export default EbayApiClient
