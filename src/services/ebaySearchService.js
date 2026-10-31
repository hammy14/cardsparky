/**
 * eBay Search Integration Service
 * Searches eBay for card listings and pricing
 */

const EBAY_API_BASE = import.meta.env.VITE_EBAY_API_URL || 'http://localhost:3001/api/ebay'
const CACHE_DURATION = 60 * 60 * 1000 // 1 hour

// Simple in-memory cache
const cache = new Map()

function getCacheKey(sport, year, card, name) {
  return `ebay_${sport}_${year}_${card}_${name}`.toLowerCase()
}

function getCachedResult(key) {
  const cached = cache.get(key)
  if (!cached) return null
  if (Date.now() - cached.timestamp > CACHE_DURATION) {
    cache.delete(key)
    return null
  }
  return cached.data
}

function setCachedResult(key, data) {
  cache.set(key, { data, timestamp: Date.now() })
}

/**
 * Search eBay for card listings
 * @param {string} sport - Sport type (Baseball, Basketball, etc.)
 * @param {number} year - Card year
 * @param {string} card - Card set name
 * @param {string} name - Player/subject name
 * @param {Object} options - Additional search options
 * @returns {Promise<Array>} Array of eBay listings
 */
export async function searchEbay(sport, year, card, name, options = {}) {
  if (!sport || !year || !card || !name) {
    throw new Error('Sport, year, card, and name are required')
  }

  const cacheKey = getCacheKey(sport, year, card, name)
  const cached = getCachedResult(cacheKey)
  if (cached) return cached

  try {
    const query = `${year} ${card} ${name}`
    const params = new URLSearchParams({
      q: query,
      sport,
      limit: options.limit || 20,
      sortBy: options.sortBy || 'price',
      ...options,
    })

    const response = await fetch(
      `${EBAY_API_BASE}/search?${params}`,
      {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'CardSparky/1.0',
        },
      }
    )

    if (!response.ok) {
      throw new Error(`eBay API error: ${response.status}`)
    }

    const data = await response.json()
    const results = Array.isArray(data) ? data : data.results || []

    // Cache the results
    setCachedResult(cacheKey, results)

    return results
  } catch (error) {
    console.error('eBay search error:', error)
    throw error
  }
}

/**
 * Get detailed information for a specific eBay listing
 * @param {string} itemId - eBay item ID
 * @returns {Promise<Object>} Listing details
 */
export async function getEbayListing(itemId) {
  if (!itemId) {
    throw new Error('Item ID is required')
  }

  try {
    const response = await fetch(
      `${EBAY_API_BASE}/listing/${itemId}`,
      {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'CardSparky/1.0',
        },
      }
    )

    if (!response.ok) {
      throw new Error(`eBay API error: ${response.status}`)
    }

    return await response.json()
  } catch (error) {
    console.error('eBay listing fetch error:', error)
    throw error
  }
}

/**
 * Extract average price from search results
 * @param {Array} results - Search results from eBay
 * @returns {number|null} Average price or null
 */
export function extractAveragePrice(results) {
  if (!Array.isArray(results) || results.length === 0) {
    return null
  }

  const prices = results
    .map(r => parseFloat(r.price || r.currentPrice || 0))
    .filter(p => p > 0)

  if (prices.length === 0) return null

  const sum = prices.reduce((a, b) => a + b, 0)
  return Math.round((sum / prices.length) * 100) / 100
}

/**
 * Extract lowest price from search results
 * @param {Array} results - Search results from eBay
 * @returns {number|null} Lowest price or null
 */
export function extractLowestPrice(results) {
  if (!Array.isArray(results) || results.length === 0) {
    return null
  }

  const prices = results
    .map(r => parseFloat(r.price || r.currentPrice || 0))
    .filter(p => p > 0)

  return prices.length > 0 ? Math.min(...prices) : null
}

/**
 * Clear the cache (useful for testing or manual refresh)
 */
export function clearEbayCache() {
  cache.clear()
}

export default {
  searchEbay,
  getEbayListing,
  extractAveragePrice,
  extractLowestPrice,
  clearEbayCache,
}
