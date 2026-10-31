/**
 * SportsCardPro API Integration Service
 * Searches for card prices and auto-populates UngradedPrice
 * Includes cache utilization for improved performance
 */

import { PRICE_CONDITIONS } from '../constants/cardFields'

const SPORTSCARDPRO_API_BASE = 'https://api.sportscardpro.com'
const CACHE_DURATION = 24 * 60 * 60 * 1000 // 24 hours

// Simple in-memory cache
const cache = new Map()

/**
 * Generate a consistent cache key for search parameters
 * @param {string} sport - Sport type
 * @param {number} year - Card year
 * @param {string} card - Card set name
 * @param {string} name - Player/subject name
 * @returns {string} Cache key
 */
export function getCacheKey(sport, year, card, name) {
  return `scp_${sport}_${year}_${card}_${name}`.toLowerCase()
}

/**
 * Retrieve cached result if valid
 * @param {string} key - Cache key
 * @returns {Array|null} Cached data or null if expired/not found
 */
export function getCachedResult(key) {
  const cached = cache.get(key)
  if (!cached) return null
  if (Date.now() - cached.timestamp > CACHE_DURATION) {
    cache.delete(key)
    return null
  }
  return cached.data
}

/**
 * Store result in cache
 * @param {string} key - Cache key
 * @param {Array} data - Data to cache
 */
export function setCachedResult(key, data) {
  cache.set(key, { data, timestamp: Date.now() })
}

/**
 * Search SportsCardPro for card prices
 * @param {string} sport - Sport type (Baseball, Basketball, etc.)
 * @param {number} year - Card year
 * @param {string} card - Card set name
 * @param {string} name - Player/subject name
 * @returns {Promise<Array>} Array of matching cards with prices
 */
export async function searchSportsCardPro(sport, year, card, name) {
  if (!sport || !year || !card || !name) {
    throw new Error('Sport, year, card, and name are required')
  }

  const cacheKey = getCacheKey(sport, year, card, name)
  const cached = getCachedResult(cacheKey)
  if (cached) return cached

  try {
    const params = new URLSearchParams({
      sport: sport.toLowerCase(),
      year,
      set: card,
      player: name,
    })

    const response = await fetch(
      `${SPORTSCARDPRO_API_BASE}/search?${params}`,
      {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'CardSparky/1.0',
        },
      }
    )

    if (!response.ok) {
      throw new Error(`SportsCardPro API error: ${response.status}`)
    }

    const data = await response.json()
    const results = Array.isArray(data) ? data : data.results || []

    // Cache the results
    setCachedResult(cacheKey, results)

    return results
  } catch (error) {
    console.error('SportsCardPro search error:', error)
    throw error
  }
}

/**
 * Get price for a specific card
 * @param {string} cardId - SportsCardPro card ID
 * @returns {Promise<Object>} Card details with pricing
 */
export async function getSportsCardProPrice(cardId) {
  if (!cardId) {
    throw new Error('Card ID is required')
  }

  try {
    const response = await fetch(
      `${SPORTSCARDPRO_API_BASE}/cards/${cardId}`,
      {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'CardSparky/1.0',
        },
      }
    )

    if (!response.ok) {
      throw new Error(`SportsCardPro API error: ${response.status}`)
    }

    return await response.json()
  } catch (error) {
    console.error('SportsCardPro price fetch error:', error)
    throw error
  }
}

/**
 * Extract ungraded price from search results
 * @param {Array} results - Search results from SportsCardPro
 * @returns {number|null} Ungraded price or null
 */
export function extractUngradedPrice(results) {
  if (!Array.isArray(results) || results.length === 0) {
    return null
  }

  // Get the first result's ungraded price
  const firstResult = results[0]
  return firstResult.ungradedPrice || firstResult.price || null
}

/**
 * Clear the cache (useful for testing or manual refresh)
 */
export function clearSportsCardProCache() {
  cache.clear()
}

export default {
  searchSportsCardPro,
  getSportsCardProPrice,
  extractUngradedPrice,
  clearSportsCardProCache,
  getCacheKey,
  getCachedResult,
  setCachedResult,
}
