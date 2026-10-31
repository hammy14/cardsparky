/**
 * eBay Listing Management Service
 *
 * Orchestrates eBay's real listing flow:
 *   1. createOrReplaceInventoryItem(sku, ...) - product data (title, images, aspects)
 *   2. createOffer({ sku, ... })              - price/qty/category/policies
 *   3. publishOffer(offerId)                  - go live
 *
 * Publishing requires the seller's eBay account to already have:
 *   - at least one inventory location (merchantLocationKey)
 *   - fulfillment, payment, and return business policies
 * These are fetched from the seller's own account (getSellerPolicies) rather
 * than guessed/defaulted here, since shipping/return terms are the seller's
 * choice and picking wrong values on their behalf would be misleading.
 */

import EbayApiClient from './ebayClient.js'

class EbayListingService {
  constructor(oauth, userId) {
    if (!userId) throw new Error('EbayListingService requires a userId (per-user eBay connection)')
    this.client = new EbayApiClient(oauth, { userId })
    this.userId = userId
    this.operationLog = []
  }

  /**
   * Fetch the seller's existing business policies + inventory location from
   * their own eBay account. Returns which pieces are missing so the caller
   * can show a clear, actionable error instead of a cryptic eBay API failure.
   */
  async getSellerPolicies() {
    // Resolve a real access token FIRST and let a missing/invalid connection
    // surface as its own clear error (EBAY_NOT_CONNECTED), rather than being
    // swallowed by the catches below and misreported as "policies missing".
    await this.client.oauth.getValidAccessToken(this.userId)

    const [fulfillment, payment, returnPolicies, locations] = await Promise.all([
      this.client.getFulfillmentPolicies().catch(() => ({ fulfillmentPolicies: [] })),
      this.client.getPaymentPolicies().catch(() => ({ paymentPolicies: [] })),
      this.client.getReturnPolicies().catch(() => ({ returnPolicies: [] })),
      this.client.getInventoryLocations().catch(() => ({ locations: [] })),
    ])

    const fulfillmentPolicyId = fulfillment.fulfillmentPolicies?.[0]?.fulfillmentPolicyId || null
    const paymentPolicyId = payment.paymentPolicies?.[0]?.paymentPolicyId || null
    const returnPolicyId = returnPolicies.returnPolicies?.[0]?.returnPolicyId || null
    const merchantLocationKey = locations.locations?.[0]?.merchantLocationKey || null

    const missing = []
    if (!fulfillmentPolicyId) missing.push('fulfillment (shipping) policy')
    if (!paymentPolicyId) missing.push('payment policy')
    if (!returnPolicyId) missing.push('return policy')
    if (!merchantLocationKey) missing.push('inventory location (ship-from address)')

    return {
      ready: missing.length === 0,
      missing,
      fulfillmentPolicyId,
      paymentPolicyId,
      returnPolicyId,
      merchantLocationKey,
    }
  }

  /**
   * Resolve the best eBay leaf category for a free-text query (e.g.
   * "2021 Topps Chrome Baseball card") via the Taxonomy API, instead of
   * maintaining our own hardcoded sport -> categoryId table.
   */
  async resolveCategoryId(query) {
    try {
      const result = await this.client.getCategorySuggestions(query)
      const top = result.categorySuggestions?.[0]
      return top?.category?.categoryId || null
    } catch (err) {
      console.warn('[eBay Listing] Category suggestion failed:', err.message)
      return null
    }
  }

  /**
   * Step 1: create/replace the inventory item record for a SKU.
   */
  async createInventoryItem(sku, itemData) {
    if (!sku) throw new Error('SKU is required')
    if (!itemData.title) throw new Error('Title is required')

    const payload = {
      availability: {
        shipToLocationAvailability: { quantity: itemData.quantity || 1 },
      },
      condition: itemData.condition || 'NEW',
      conditionDescriptors: itemData.conditionDescriptors || undefined,
      product: {
        title: itemData.title,
        description: itemData.description || itemData.title,
        aspects: itemData.aspects || {},
        imageUrls: itemData.imageUrls || [],
      },
    }

    const result = await this.client.request('PUT', `/sell/inventory/v1/inventory_item/${encodeURIComponent(sku)}`, payload)
    this._logOperation('CREATE_INVENTORY_ITEM', sku, 'success')
    return result
  }

  /**
   * Step 2: create an offer tied to that SKU, using the seller's own
   * existing business policies and location.
   */
  async createOffer({ sku, price, quantity = 1, categoryId, listingDescription, policies, merchantLocationKey }) {
    if (!sku) throw new Error('SKU is required')
    if (!price) throw new Error('Price is required')
    if (!categoryId) throw new Error('categoryId is required (resolve via resolveCategoryId)')
    if (!policies?.fulfillmentPolicyId || !policies?.paymentPolicyId || !policies?.returnPolicyId) {
      throw new Error('Seller business policies are required to create an offer')
    }
    if (!merchantLocationKey) throw new Error('merchantLocationKey is required to create an offer')

    const payload = {
      sku,
      marketplaceId: 'EBAY_US',
      format: 'FIXED_PRICE',
      availableQuantity: quantity,
      categoryId,
      listingDescription: listingDescription || undefined,
      listingPolicies: {
        fulfillmentPolicyId: policies.fulfillmentPolicyId,
        paymentPolicyId: policies.paymentPolicyId,
        returnPolicyId: policies.returnPolicyId,
      },
      pricingSummary: {
        price: { currency: 'USD', value: String(price) },
      },
      merchantLocationKey,
    }

    const result = await this.client.createOffer(payload)
    this._logOperation('CREATE_OFFER', result.offerId, 'success')
    return result
  }

  /**
   * Step 3: publish an offer, making it a live eBay listing. Returns the
   * public listingId (item number).
   */
  async publishOffer(offerId) {
    if (!offerId) throw new Error('offerId is required')
    try {
      const result = await this.client.publishOffer(offerId)
      this._logOperation('PUBLISH_OFFER', offerId, 'success', `listingId: ${result.listingId}`)
      return result
    } catch (err) {
      this._logOperation('PUBLISH_OFFER', offerId, 'error', err.message)
      throw err
    }
  }

  /**
   * End a live listing.
   */
  async withdrawOffer(offerId) {
    const result = await this.client.withdrawOffer(offerId)
    this._logOperation('WITHDRAW_OFFER', offerId, 'success')
    return result
  }

  /**
   * Full pipeline: inventory item -> offer -> publish, in one call. This is
   * what the "Push to eBay" endpoint uses.
   */
  async publishCardListing({ sku, title, description, imageUrls, condition, aspects, price, quantity, categoryQuery }) {
    const policies = await this.getSellerPolicies()
    if (!policies.ready) {
      const err = new Error(
        `Your eBay seller account is missing: ${policies.missing.join(', ')}. ` +
        `Set these up in eBay Seller Hub (Account > Business Policies, and Account > Shipping Locations) before pushing listings.`
      )
      err.code = 'EBAY_SELLER_NOT_READY'
      err.missing = policies.missing
      throw err
    }

    const categoryId = await this.resolveCategoryId(categoryQuery || title)
    if (!categoryId) {
      const err = new Error(`Could not resolve an eBay category for "${categoryQuery || title}". Try a more specific title.`)
      err.code = 'EBAY_CATEGORY_NOT_FOUND'
      throw err
    }

    await this.createInventoryItem(sku, { title, description, imageUrls, condition, aspects, quantity })

    const offer = await this.createOffer({
      sku,
      price,
      quantity,
      categoryId,
      listingDescription: description,
      policies,
      merchantLocationKey: policies.merchantLocationKey,
    })

    const published = await this.publishOffer(offer.offerId)

    return {
      sku,
      offerId: offer.offerId,
      listingId: published.listingId,
      categoryId,
    }
  }

  /**
   * Log operation
   */
  _logOperation(operation, reference, status, details = '') {
    const logEntry = { timestamp: new Date().toISOString(), operation, reference, status, details }
    this.operationLog.push(logEntry)
    if (this.operationLog.length > 100) this.operationLog.shift()
    console.log(`[eBay Listing] ${operation} ${reference}: ${status}`)
  }

  getOperationLog(limit = 10) {
    return this.operationLog.slice(-limit)
  }

  clearOperationLog() {
    this.operationLog = []
  }
}

export default EbayListingService
