/**
 * Duplicate Card Detection Utility
 * Task 1769: Detects duplicate cards on form submit
 * Prevents users from accidentally adding the same card multiple times
 */

import { API } from '../config/api';
import { CARD_FIELDS } from '../constants/cardFields';

/**
 * Check for duplicate cards in the database
 * Compares current form with existing cards by Sport, Year, Card, Name, and Number
 * 
 * @param {Object} form - Card form data
 * @param {string} owner - Card owner
 * @param {string} excludeId - Optional: ID of card to exclude (for edit mode)
 * @returns {Promise<Object>} Result object with duplicates array and confidence score
 */
export async function checkForDuplicates(form, owner, excludeId = null) {
  try {
    // Build search parameters
    const params = new URLSearchParams({
      owner: owner || 'unknown',
      sport: form[CARD_FIELDS.SPORT] || '',
      year: form[CARD_FIELDS.YEAR] || '',
      card: form[CARD_FIELDS.CARD_SET] || '',
      name: form[CARD_FIELDS.NAME] || '',
      number: form[CARD_FIELDS.NUMBER] || '',
    });

    if (excludeId) {
      params.append('excludeId', excludeId);
    }

    const response = await fetch(`${API.MYCARDS}/check-duplicates?${params}`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error checking for duplicates:', error);
    return {
      duplicates: [],
      hasExact: false,
      hasSimilar: false,
      error: error.message,
    };
  }
}

/**
 * Calculate similarity score between two cards
 * Uses Levenshtein distance for string comparison
 * 
 * @param {string} str1 - First string
 * @param {string} str2 - Second string
 * @returns {number} Similarity score 0-100 (100 = exact match)
 */
export function calculateSimilarity(str1, str2) {
  if (!str1 || !str2) return 0;

  const s1 = String(str1).toLowerCase().trim();
  const s2 = String(str2).toLowerCase().trim();

  if (s1 === s2) return 100;

  const longer = s1.length > s2.length ? s1 : s2;
  const shorter = s1.length > s2.length ? s2 : s1;

  if (longer.length === 0) return 100;

  const editDistance = getEditDistance(longer, shorter);
  return ((longer.length - editDistance) / longer.length) * 100;
}

/**
 * Levenshtein distance algorithm
 * Calculates the minimum number of edits needed to transform one string to another
 * 
 * @param {string} s1 - First string
 * @param {string} s2 - Second string
 * @returns {number} Edit distance
 */
function getEditDistance(s1, s2) {
  const costs = [];

  for (let i = 0; i <= s1.length; i++) {
    let lastValue = i;
    for (let j = 0; j <= s2.length; j++) {
      if (i === 0) {
        costs[j] = j;
      } else if (j > 0) {
        let newValue = costs[j - 1];
        if (s1.charAt(i - 1) !== s2.charAt(j - 1)) {
          newValue = Math.min(Math.min(newValue, lastValue), costs[j]) + 1;
        }
        costs[j - 1] = lastValue;
        lastValue = newValue;
      }
    }
    if (i > 0) costs[s2.length] = lastValue;
  }

  return costs[s2.length];
}

/**
 * Compare cards for similarity
 * Returns a similarity assessment
 * 
 * @param {Object} card1 - First card
 * @param {Object} card2 - Second card
 * @returns {Object} Comparison result
 */
export function compareCards(card1, card2) {
  const sportMatch = card1.Sport === card2.Sport;
  const yearMatch = card1.Year === card2.Year;
  const cardMatch = card1.Card === card2.Card;
  const nameSimilarity = calculateSimilarity(card1.Name, card2.Name);
  const numberMatch = (card1.Number || '') === (card2.Number || '');

  // Calculate overall match score
  let matchScore = 0;
  if (sportMatch) matchScore += 20;
  if (yearMatch) matchScore += 20;
  if (cardMatch) matchScore += 20;
  if (nameSimilarity > 85) matchScore += 20;
  if (numberMatch && card1.Number) matchScore += 20;

  return {
    sportMatch,
    yearMatch,
    cardMatch,
    nameSimilarity,
    numberMatch,
    matchScore,
    isExactMatch: sportMatch && yearMatch && cardMatch && nameSimilarity > 95 && numberMatch,
    isSimilar: matchScore >= 60,
  };
}

/**
 * Format duplicate detection result for UI display
 * 
 * @param {Object} result - Duplicate check result
 * @returns {Object} Formatted result for display
 */
export function formatDuplicateResult(result) {
  if (!result.duplicates || result.duplicates.length === 0) {
    return {
      hasDuplicates: false,
      exactMatches: [],
      similarCards: [],
      message: null,
    };
  }

  const exactMatches = result.duplicates.filter(d => d.isExactMatch);
  const similarCards = result.duplicates.filter(d => !d.isExactMatch && d.isSimilar);

  let message = null;
  if (exactMatches.length > 0) {
    message = `⚠️ Exact match found: ${exactMatches[0].Name} (${exactMatches[0].Year})`;
  } else if (similarCards.length > 0) {
    message = `⚠️ Similar card found: ${similarCards[0].Name} (${similarCards[0].matchScore}% match)`;
  }

  return {
    hasDuplicates: exactMatches.length > 0 || similarCards.length > 0,
    exactMatches,
    similarCards,
    message,
  };
}

/**
 * Get user-friendly warning message
 * 
 * @param {Object} formatted - Formatted duplicate result
 * @returns {string} Warning message
 */
export function getDuplicateWarning(formatted) {
  if (formatted.exactMatches.length > 0) {
    return `You already have this card: ${formatted.exactMatches[0].Name} (${formatted.exactMatches[0].Year})`;
  }

  if (formatted.similarCards.length > 0) {
    const card = formatted.similarCards[0];
    return `Similar card found: ${card.Name} (${card.Year}) - Similarity: ${card.matchScore}%`;
  }

  return null;
}

export default {
  checkForDuplicates,
  calculateSimilarity,
  compareCards,
  formatDuplicateResult,
  getDuplicateWarning,
};
