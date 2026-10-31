/**
 * eBay API Service
 * Handles eBay Browse API integration for card search and valuation
 */

const EBAY_API_URL = process.env.EBAY_API_URL || 'https://api.ebay.com/browse/v1'
const EBAY_AUTH_TOKEN = process.env.EBAY_AUTH_TOKEN

// Cache for API responses (1 hour TTL)
const cache = new Map()
const CACHE_TTL = 60 * 60 * 1000

/**
 * Search eBay for cards matching the given criteria
 * @param {string} cardName - Card name/player name
 * @param {string} cardNumber - Card number
 * @param {number} year - Card year
 * @param {string} sport - Sport type (Baseball, Basketball, etc.)
 * @returns {Promise<Array>} Array of eBay listings
 */
export async function searchEbayCards(cardName, cardNumber, year, sport) {
  try {
    // Build search query
    const searchQuery = buildSearchQuery(cardName, cardNumber, year, sport)
    
    // Check cache first
    const cacheKey = `ebay_search_${searchQuery}`
    if (cache.has(cacheKey)) {
      const cached = cache.get(cacheKey)
      if (Date.now() - cached.timestamp < CACHE_TTL) {
        console.log(`[eBay] Cache hit for: ${searchQuery}`)
        return cached.data
      }
    }

    // If no auth token, return mock data for development
    if (!EBAY_AUTH_TOKEN || EBAY_AUTH_TOKEN === 'YOUR_EBAY_AUTH_TOKEN') {
      console.log('[eBay] No auth token configured, returning mock data')
      return getMockEbayResults(cardName, cardNumber, year)
    }

    // Make API request
    const response = await fetch(`${EBAY_API_URL}/item_summary/search`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${EBAY_AUTH_TOKEN}`,
        'Content-Type': 'application/json',
        'X-EBAY-C-MARKETPLACE-ID': 'EBAY_US'
      },
      params: {
        q: searchQuery,
        limit: 10,
        sort: 'newlyListed'
      }
    })

    if (!response.ok) {
      throw new Error(`eBay API error: ${response.status} ${response.statusText}`)
    }

    const data = await response.json()
    const results = parseEbayResults(data.itemSummaries || [])

    // Cache the results
    cache.set(cacheKey, {
      data: results,
      timestamp: Date.now()
    })

    return results
  } catch (error) {
    console.error('[eBay] Search error:', error.message)
    // Return mock data on error for development
    return getMockEbayResults(cardName, cardNumber, year)
  }
}

/**
 * Get the average price from eBay listings
 * @param {Array} listings - Array of eBay listings
 * @returns {number} Average price
 */
export function getAveragePrice(listings) {
  if (!listings || listings.length === 0) return 0
  
  const total = listings.reduce((sum, listing) => {
    const price = parseFloat(listing.price) || 0
    return sum + price
  }, 0)
  
  return Math.round((total / listings.length) * 100) / 100
}

/**
 * Build eBay search query from card details
 * @private
 */
function buildSearchQuery(cardName, cardNumber, year, sport) {
  const parts = []
  
  if (year) parts.push(year)
  if (cardName) parts.push(cardName)
  if (cardNumber) parts.push(`#${cardNumber}`)
  if (sport) parts.push(sport)
  
  return parts.join(' ')
}

/**
 * Parse eBay API results into standardized format
 * @private
 */
function parseEbayResults(items) {
  return items.map(item => ({
    id: item.itemId,
    title: item.title,
    price: item.price?.value || 0,
    currency: item.price?.currency || 'USD',
    condition: item.condition || 'Unknown',
    image: item.image?.imageUrl || null,
    url: item.itemWebUrl || null,
    seller: item.seller?.username || 'Unknown',
    sellerRating: item.seller?.feedbackPercentage || 0,
    soldCount: item.soldItemCount || 0,
    listingDate: item.itemCreationDate || null,
    shippingCost: item.shippingOptions?.[0]?.shippingCost?.value || 0
  }))
}

/**
 * Get mock eBay results for development/testing
 * @private
 */
function getMockEbayResults(cardName, cardNumber, year) {
  const basePrice = Math.random() * 500 + 50
  
  return [
    {
      id: 'mock_1',
      title: `${year} ${cardName} #${cardNumber} - PSA 9`,
      price: Math.round(basePrice * 100) / 100,
      currency: 'USD',
      condition: 'Used - Very Good',
      image: null,
      url: 'https://www.ebay.com/itm/mock-1',
      seller: 'Mock Seller 1',
      sellerRating: 98.5,
      soldCount: 42,
      listingDate: new Date().toISOString(),
      shippingCost: 5.99
    },
    {
      id: 'mock_2',
      title: `${year} ${cardName} #${cardNumber} - BGS 8.5`,
      price: Math.round((basePrice * 1.2) * 100) / 100,
      currency: 'USD',
      condition: 'Used - Very Good',
      image: null,
      url: 'https://www.ebay.com/itm/mock-2',
      seller: 'Mock Seller 2',
      sellerRating: 99.2,
      soldCount: 156,
      listingDate: new Date().toISOString(),
      shippingCost: 7.99
    },
    {
      id: 'mock_3',
      title: `${year} ${cardName} #${cardNumber} - Raw`,
      price: Math.round((basePrice * 0.8) * 100) / 100,
      currency: 'USD',
      condition: 'Used - Good',
      image: null,
      url: 'https://www.ebay.com/itm/mock-3',
      seller: 'Mock Seller 3',
      sellerRating: 97.8,
      soldCount: 89,
      listingDate: new Date().toISOString(),
      shippingCost: 4.99
    }
  ]
}

/**
 * Clear cache (useful for testing)
 * @private
 */
export function clearCache() {
  cache.clear()
}

export default {
  searchEbayCards,
  getAveragePrice,
  clearCache
}
