/**
 * cardToEbay — maps a CardValue row to the fields the eBay Sell APIs need
 * (SKU, title, description, condition, and structured item aspects).
 *
 * Task #2361. Previously the push-to-ebay endpoint built a title/description
 * inline and sent only Sport/Year/Player aspects. eBay uses item aspects for
 * search visibility and category requirements, so richer aspects materially
 * improve a listing. This module is the single source of truth for that mapping
 * so push-to-ebay, listing drafts (#2362), and the Portfolio "List on eBay"
 * action (#2364) all produce consistent listings.
 *
 * Note: eBay aspect names and allowed values vary by leaf category. These are
 * the common trading-card aspects; the live verification task (#2366) tunes
 * them against a connected seller account.
 */

const EBAY_TITLE_MAX = 80 // eBay listing title hard limit

export function cardSku(card) {
  return `CS-${card.ID}`
}

/** Build a clean, 80-char-capped eBay title from a card row. */
export function buildCardTitle(card) {
  return [
    card.Year,
    card.Card,
    card.Name,
    card.Number ? `#${card.Number}` : '',
    card.GradingCompany && card.Grade ? `${card.GradingCompany} ${card.Grade}` : '',
  ]
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, EBAY_TITLE_MAX)
}

/** Structured item aspects. Only includes aspects we actually have a value for. */
export function buildCardAspects(card) {
  const aspects = {}
  const add = (key, value) => {
    if (value === undefined || value === null) return
    const v = String(value).trim()
    if (v) aspects[key] = [v]
  }

  add('Sport', card.Sport)
  add('Year', card.Year)
  add('Player', card.Name)
  add('Set', card.Card)
  add('Card Number', card.Number)
  if (card.Type) add('Parallel/Variety', card.Type)

  const graded = Boolean(card.GradingCompany && card.Grade)
  aspects['Graded'] = [graded ? 'Yes' : 'No']
  if (graded) {
    add('Grade', card.Grade)
    add('Professional Grader', card.GradingCompany)
  }

  const features = []
  if (card.RookieCard) features.push('Rookie')
  if (card.SerielNumbered && Number(card.SerielNumbered) > 0) features.push('Serial Numbered')
  if (features.length) aspects['Features'] = features

  return aspects
}

/** eBay Inventory API condition enum from a card's grade state and optional override. */
export function buildCardCondition(card, conditionOverride) {
  if (card.GradingCompany && card.Grade) return 'USED' // graded slabs list as used/collectible
  if (conditionOverride && String(conditionOverride).toLowerCase() === 'new') return 'NEW'
  return 'USED'
}

/**
 * Full set of fields for publishCardListing(), composed from a card row.
 * opts: { condition, description, price, quantity } (price/quantity come from
 * the seller's listing form, not the card record).
 */
export function buildCardListingFields(card, opts = {}) {
  const title = buildCardTitle(card) || `${card.Sport || ''} Card`.trim()
  const graded = Boolean(card.GradingCompany && card.Grade)
  const conditionDesc = graded
    ? `Graded ${card.GradingCompany} ${card.Grade}.`
    : (opts.condition || 'Ungraded.')
  const description = opts.description || `${title}. ${conditionDesc} Sport: ${card.Sport || 'N/A'}.`

  return {
    sku: cardSku(card),
    title,
    description,
    condition: buildCardCondition(card, opts.condition),
    aspects: buildCardAspects(card),
    categoryQuery: `${card.Sport || ''} trading card ${card.Card || ''}`.trim(),
  }
}

export default { cardSku, buildCardTitle, buildCardAspects, buildCardCondition, buildCardListingFields }
