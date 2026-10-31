/**
 * eBay Marketplace Insights Service (SOLD item data)
 *
 * Wraps the Marketplace Insights API (item_sales/search) to return recent
 * SOLD/completed listings for a card - the real "sold comps" collectors want.
 *
 * RESTRICTED ACCESS: this API requires an approved Application Growth Check
 * from eBay and the buy.marketplace.insights scope. Until that approval is
 * granted, minting a client-credentials token for this scope fails with
 * "invalid_scope". We catch that and surface a clean EBAY_INSIGHTS_NOT_APPROVED
 * error so the UI can show a "sold data pending eBay approval" state rather
 * than a raw failure. Once eBay grants access, this works with no code change.
 */

import EbayApiClient from './ebayClient.js'
import { EBAY_CONFIG } from '../config/ebay.js'

class EbayInsightsService {
  constructor(oauth) {
    this.client = new EbayApiClient(oauth, { appScope: EBAY_CONFIG.MARKETPLACE_INSIGHTS_SCOPE })
  }

  /**
   * Search recent SOLD items. Returns normalized listings + summary stats,
   * or throws EBAY_INSIGHTS_NOT_APPROVED if access isn't granted yet.
   */
  async searchSoldItems(query, { limit = 50, filter } = {}) {
    if (!query) throw new Error('Search query is required')

    let result
    try {
      result = await this.client.getItemSales(query, { limit, filter })
    } catch (err) {
      // Not-yet-approved / insufficient-permission signals from either the
      // token mint (invalid_scope) or the API call (403 / permission).
      if (/scope|insufficient|permission|forbidden|403|access is denied|not authorized/i.test(err.message)) {
        const e = new Error(
          'Sold-price data requires eBay Marketplace Insights access, which has not been granted for this application yet. ' +
          'Once eBay approves the Application Growth Check request, sold comps will appear here automatically.'
        )
        e.code = 'EBAY_INSIGHTS_NOT_APPROVED'
        throw e
      }
      throw err
    }

    const itemSales = result.itemSales || []
    const listings = itemSales.map(it => ({
      id: it.itemId,
      title: it.title,
      price: parseFloat(it.lastSoldPrice?.value ?? it.price?.value ?? 0),
      currency: it.lastSoldPrice?.currency || it.price?.currency || 'USD',
      soldDate: it.lastSoldDate || null,
      soldQuantity: it.totalSoldQuantity ?? null,
      condition: it.condition || 'Unspecified',
      seller: it.seller?.username || null,
      imageUrl: it.image?.imageUrl || it.thumbnailImages?.[0]?.imageUrl || null,
      itemWebUrl: it.itemWebUrl || null,
      listingType: 'SOLD',
    })).filter(l => l.price > 0)

    const prices = listings.map(l => l.price).sort((a, b) => a - b)
    const avg = prices.length ? prices.reduce((a, b) => a + b, 0) / prices.length : 0
    const median = prices.length ? prices[Math.floor(prices.length / 2)] : 0

    return {
      available: true,
      listings,
      count: listings.length,
      averagePrice: avg,
      medianPrice: median,
      minPrice: prices[0] || 0,
      maxPrice: prices[prices.length - 1] || 0,
    }
  }
}

export default EbayInsightsService
