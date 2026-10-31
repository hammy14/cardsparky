/**
 * Card Field Name Constants
 * Centralized definition of all card field names used across the application
 */

// Database field names
export const CARD_FIELDS = {
  // Identity
  SPORT: 'Sport',
  YEAR: 'Year',
  CARD_SET: 'Card',
  NAME: 'Name',
  NUMBER: 'Number',
  TYPE: 'Type',
  
  // Details
  ROOKIE_CARD: 'RookieCard',
  SERIAL_NUMBERED: 'SerielNumbered',
  SERIAL_NUMBER: 'SerialNumber',
  QTY: 'Qty',
  
  // Financial
  UNGRADED_PRICE: 'UngradedPrice',
  COST: 'Cost',
  
  // Purchase Info
  PRODUCT_TYPE: 'ProductType',
  PURCHASE_NAME: 'PurchaseName',
  
  // Grading & Image
  IMAGE_URL: 'ImageUrl',
  GRADING_COMPANY: 'GradingCompany',
  GRADE: 'Grade',
  
  // Price Mapping IDs
  SPORTSCARDSPRO_ID: 'sportscardspro_id',
  PRICECHARTING_ID: 'pricecharting_id',
}

// Sports that use SportsCardPro API
export const SPORTS_CARDPRO = [
  'Baseball',
  'Basketball',
  'Football',
  'Soccer',
  'Hockey',
  'UFC',
  'Wrestling',
  'Racing',
  'Formula 1',
  'Boxing',
  'Golf',
  'Tennis',
]

// All supported sports — the single source of truth for My Cards sport
// options. Every My Cards page (Add Cards, Individual Cards, Player Summary)
// imports this list so the dropdowns can't drift apart. It is a superset of
// what those pages previously hardcoded (adds Fortnite / Garbage Pail Kids /
// Star Wars) so no existing filter option is lost.
export const ALL_SPORTS = [
  'Baseball',
  'Basketball',
  'Football',
  'Hockey',
  'Soccer',
  'Wrestling',
  'UFC',
  'Racing',
  'Formula 1',
  'Golf',
  'Pokemon',
  'Magic',
  'YuGiOh',
  'Funko',
  'Fortnite',
  'Garbage Pail Kids',
  'Star Wars',
]

// Card types
export const CARD_TYPES = ['Base', 'Insert', 'Parallel']

// API type enum
export const API_TYPES = {
  SPORTSCARDPRO: 'sportscardspro',
  PRICECHARTING: 'pricecharting',
}

// Price condition fields (from API responses)
export const PRICE_CONDITIONS = {
  LOOSE: 'loose-price',
  NEW: 'new-price',
  CIB: 'cib-price',
}

// Card grade price tiers — how PriceCharting/SportsCardsPro API price keys map
// to CARD grades (their key names are reused from video games; for cards the
// meaning differs). Source: PriceCharting API "Description of Keys".
export const CARD_PRICE_TIERS = [
  // Row 1: raw + lower graded tiers
  { key: 'loose-price',        label: 'Ungraded', primary: true },
  { key: 'new-price',          label: 'Grade 8' },
  { key: 'graded-price',       label: 'Grade 9' },
  { key: 'box-only-price',     label: 'Grade 9.5' },
  // Row 2: gem-mint slabs by grader
  { key: 'manual-only-price',  label: 'PSA 10' },
  { key: 'bgs-10-price',       label: 'BGS 10' },
  { key: 'condition-17-price', label: 'CGC 10' },
  { key: 'condition-18-price', label: 'SGC 10' },
]

// Dealer retail buy/sell recommended prices (cib = Grade 7, new = Grade 8, loose = Ungraded)
export const CARD_RETAIL_BUY = [
  { key: 'retail-loose-buy', label: 'Buy Ungraded' },
]
export const CARD_RETAIL_SELL = [
  { key: 'retail-loose-sell', label: 'Sell Ungraded' },
]

// Price condition labels and descriptions
export const PRICE_CONDITION_INFO = {
  [PRICE_CONDITIONS.LOOSE]: {
    label: 'Loose',
    description: 'Played / No Box',
  },
  [PRICE_CONDITIONS.NEW]: {
    label: 'New',
    description: 'Unopened / Mint',
  },
  [PRICE_CONDITIONS.CIB]: {
    label: 'CIB',
    description: 'Complete In Box',
  },
}

// API response field names
export const API_FIELDS = {
  PRODUCT_NAME: 'product-name',
  CONSOLE_NAME: 'console-name',
  PRODUCT_ID: 'id',
}
