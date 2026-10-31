/**
 * PriceCharting API Integration Service
 * Searches for card prices and auto-populates UngradedPrice
 */

const PRICECHARTING_API_BASE = 'https://api.pricecharting.com'
const CACHE_DURATION = 24 * 60 * 60 * 1000 // 24 hours

// Simple in-memory cache
const cache = new Map()

function getCacheKey(sport, year, card, name) {
  return `pc_${sport}_${year}_${card}_${name}`.toLowerCase()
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
 * Search PriceCharting for card prices
 * @param {string} sport - Sport type (Baseball, Basketball, etc.)
 * @param {number} year - Card year
 * @param {string} card - Card set name
 * @param {string} name - Player/subject name
 * @returns {Promise<Array>} Array of matching cards with prices
 */
export async function searchPriceCharting(sport, year, card, name) {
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
      type: 'card',
      category: sport.toLowerCase(),
    })

    const response = await fetch(
      `${PRICECHARTING_API_BASE}/search?${params}`,
      {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'CardSparky/1.0',
        },
      }
    )

    if (!response.ok) {
      throw new Error(`PriceCharting API error: ${response.status}`)
    }

    const data = await response.json()
    const results = Array.isArray(data) ? data : data.results || []

    // Cache the results
    setCachedResult(cacheKey, results)

    return results
  } catch (error) {
    console.error('PriceCharting search error:', error)
    throw error
  }
}

/**
 * Get detailed price information for a specific card
 * @param {string} productId - PriceCharting product ID
 * @returns {Promise<Object>} Card details with pricing
 */
export async function getPriceChartingPrice(productId) {
  if (!productId) {
    throw new Error('Product ID is required')
  }

  try {
    const response = await fetch(
      `${PRICECHARTING_API_BASE}/products/${productId}`,
      {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'CardSparky/1.0',
        },
      }
    )

    if (!response.ok) {
      throw new Error(`PriceCharting API error: ${response.status}`)
    }

    return await response.json()
  } catch (error) {
    console.error('PriceCharting price fetch error:', error)
    throw error
  }
}

/**
 * Extract ungraded price from search results
 * @param {Array} results - Search results from PriceCharting
 * @returns {number|null} Ungraded price or null
 */
export function extractUngradedPrice(results) {
  if (!Array.isArray(results) || results.length === 0) {
    return null
  }

  // Get the first result's price (PriceCharting uses 'price' or 'loosePrice')
  const firstResult = results[0]
  return firstResult.price || firstResult.loosePrice || firstResult.avgPrice || null
}

/**
 * Clear the cache (useful for testing or manual refresh)
 */
export function clearPriceChartingCache() {
  cache.clear()
}

export default {
  searchPriceCharting,
  getPriceChartingPrice,
  extractUngradedPrice,
  clearPriceChartingCache,
}
