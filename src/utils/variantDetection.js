/**
 * Variant Detection Utilities
 * Analyzes SportsCardPro API responses to identify and filter variant cards
 * 
 * Task 1763: Research into SportsCardPro API variant filtering capabilities
 * Since the API doesn't directly support "exclude variants" parameter,
 * we use client-side heuristics to detect variants.
 */

/**
 * Patterns that commonly indicate a card is a variant
 */
const VARIANT_INDICATORS = {
  // Common variant naming patterns
  names: [
    /variant/i,
    /v-card/i,
    /v-card/i,
    /alternate/i,
    /alt\.?art/i,
    /alternate art/i,
    /secret/i,
    /secret rare/i,
    /sr\b/i,
    /holo/i,
    /holographic/i,
    /rainbow/i,
    /gold/i,
    /silver/i,
    /special/i,
    /limited/i,
    /chase/i,
    /error/i,
    /misprint/i,
  ],
  
  // Set-specific variant indicators
  setSpecific: {
    // Pokemon
    pokemon: [
      /reverse holofoil/i,
      /rev holo/i,
      /vmax/i,
      /vstar/i,
      /secret rare/i,
      /shiny/i,
    ],
    // Magic: The Gathering
    mtg: [
      /foil/i,
      /extended art/i,
      /alt-art/i,
      /alt art/i,
      /showcase/i,
      /borderless/i,
      /retro frame/i,
    ],
  },
  
  // Card number patterns that suggest variants
  // (variant cards often have special numbering like 102/100, or special prefixes)
  numbers: [
    /^\d+\/\d+$/, // Out of set numbering (e.g., "102/100")
    /^[A-Z]{2}\d+/, // Special prefixes
    /^SR/, // Secret Rare
    /^UR/, // Ultra Rare
  ],
}

/**
 * Detect if a card name indicates it's a variant
 * @param {string} cardName - The card name from API response
 * @returns {boolean} True if card appears to be a variant
 */
export function isVariantByName(cardName) {
  if (!cardName || typeof cardName !== 'string') return false
  
  // Check general variant indicators
  for (const pattern of VARIANT_INDICATORS.names) {
    if (pattern.test(cardName)) {
      return true
    }
  }
  
  return false
}

/**
 * Detect if a card number indicates it's a variant
 * @param {string} cardNumber - The card number (e.g., "25/102" or "SECRET1")
 * @returns {boolean} True if card appears to be a variant
 */
export function isVariantByNumber(cardNumber) {
  if (!cardNumber || typeof cardNumber !== 'string') return false
  
  for (const pattern of VARIANT_INDICATORS.numbers) {
    if (pattern.test(cardNumber.trim())) {
      return true
    }
  }
  
  return false
}

/**
 * Detect if a card is a variant based on set-specific patterns
 * @param {string} setName - The set name (e.g., "Pokemon", "MTG")
 * @param {string} cardInfo - Card name or description
 * @returns {boolean} True if card appears to be a variant for this set
 */
export function isVariantBySet(setName, cardInfo) {
  if (!setName || !cardInfo) return false
  
  // Normalize set name
  const set = setName.toLowerCase().trim()
  
  // Check if we have patterns for this set
  const patterns = VARIANT_INDICATORS.setSpecific[set]
  if (!patterns) return false
  
  // Check patterns
  for (const pattern of patterns) {
    if (pattern.test(cardInfo)) {
      return true
    }
  }
  
  return false
}

/**
 * Comprehensive variant detection using multiple heuristics
 * @param {object} card - Card object from API response
 * @param {string} card.name - Card name
 * @param {string} card.number - Card number
 * @param {string} card.set - Card set
 * @returns {boolean} True if card is likely a variant
 */
export function isVariant(card) {
  if (!card) return false
  
  const name = card.name || card['product-name'] || ''
  const number = card.number || card['card-number'] || ''
  const set = card.set || card['set-name'] || ''
  
  // Check with different heuristics
  if (isVariantByName(name)) return true
  if (isVariantByNumber(number)) return true
  if (isVariantBySet(set, name)) return true
  
  return false
}

/**
 * Filter an array of cards to exclude variants
 * @param {array} cards - Array of card objects
 * @returns {array} Filtered array with variants removed
 */
export function filterOutVariants(cards) {
  if (!Array.isArray(cards)) return []
  
  return cards.filter(card => !isVariant(card))
}

/**
 * Filter an array of cards to include only variants
 * @param {array} cards - Array of card objects
 * @returns {array} Filtered array with only variants
 */
export function filterOnlyVariants(cards) {
  if (!Array.isArray(cards)) return []
  
  return cards.filter(card => isVariant(card))
}

/**
 * Get statistics on variant detection
 * @param {array} cards - Array of card objects
 * @returns {object} Statistics object
 */
export function getVariantStats(cards) {
  if (!Array.isArray(cards)) {
    return { total: 0, variants: 0, baseCards: 0, percentage: 0 }
  }
  
  const total = cards.length
  const variants = cards.filter(card => isVariant(card)).length
  const baseCards = total - variants
  const percentage = total > 0 ? Math.round((variants / total) * 100) : 0
  
  return { total, variants, baseCards, percentage }
}

/**
 * API Documentation Research Notes (Task 1763)
 * 
 * FINDINGS:
 * =========
 * 
 * 1. SportsCardPro API Status:
 *    - No direct "exclude_variants" or similar parameter found in API
 *    - API returns all cards matching search criteria without variant filtering
 *    - Variant handling must be done client-side
 * 
 * 2. API Response Structure:
 *    - Card responses include: name, number, set, description
 *    - Variant information is typically in the name field or description
 *    - Some APIs return separate "variant_type" field (not consistent)
 * 
 * 3. Common Variant Indicators:
 *    - Name contains: "variant", "alt art", "secret rare", "holo", "rainbow", etc.
 *    - Card number patterns: 102/100 (out of set), SR, UR, etc.
 *    - Set-specific: Pokemon (V, VMAX, reverse holo), MTG (foil, extended art)
 * 
 * 4. Recommended Approach:
 *    - Use multi-heuristic detection (name + number + set)
 *    - Add configuration for set-specific rules
 *    - Allow users to toggle variant inclusion/exclusion
 *    - Cache detection results
 * 
 * 5. Future Enhancement:
 *    - Once API adds native support, migrate to server-side filtering
 *    - Maintain backward compatibility with client-side fallback
 *    - Consider ML-based classification for edge cases
 */

export default {
  isVariantByName,
  isVariantByNumber,
  isVariantBySet,
  isVariant,
  filterOutVariants,
  filterOnlyVariants,
  getVariantStats,
}
