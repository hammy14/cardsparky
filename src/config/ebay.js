/**
 * eBay API Configuration
 * Centralized configuration for eBay API integration
 */

export const EBAY_CONFIG = {
  // eBay API Endpoints
  SANDBOX: {
    AUTH: 'https://auth.sandbox.ebay.com',
    API: 'https://api.sandbox.ebay.com',
    BROWSE: 'https://api.sandbox.ebay.com/buy/browse/v1',
    INVENTORY: 'https://api.sandbox.ebay.com/sell/inventory/v1',
    ACCOUNT: 'https://api.sandbox.ebay.com/sell/account/v1',
    TAXONOMY: 'https://api.sandbox.ebay.com/commerce/taxonomy/v1',
    ORDER: 'https://api.sandbox.ebay.com/sell/fulfillment/v1',
    ANALYTICS: 'https://api.sandbox.ebay.com/sell/analytics/v1',
  },
  PRODUCTION: {
    AUTH: 'https://auth.ebay.com',
    API: 'https://api.ebay.com',
    BROWSE: 'https://api.ebay.com/buy/browse/v1',
    INVENTORY: 'https://api.ebay.com/sell/inventory/v1',
    ACCOUNT: 'https://api.ebay.com/sell/account/v1',
    TAXONOMY: 'https://api.ebay.com/commerce/taxonomy/v1',
    ORDER: 'https://api.ebay.com/sell/fulfillment/v1',
    ANALYTICS: 'https://api.ebay.com/sell/analytics/v1',
  },

  // OAuth 2.0 Configuration (3-legged - per-user "Connect eBay account" flow)
  OAUTH: {
    SCOPE: [
      'https://api.ebay.com/oauth/api_scope',
      'https://api.ebay.com/oauth/api_scope/sell.inventory',
      'https://api.ebay.com/oauth/api_scope/sell.fulfillment',
      'https://api.ebay.com/oauth/api_scope/sell.account',
      'https://api.ebay.com/oauth/api_scope/sell.analytics.readonly',
    ],
    TOKEN_EXPIRY_BUFFER: 300, // Refresh token 5 minutes before expiry
  },

  // Client Credentials Grant (2-legged - app-level, admin market-data access.
  // Not tied to any individual user; used for Browse/Taxonomy calls that are
  // about the public marketplace rather than a specific seller's account.)
  APP_OAUTH: {
    // Base scope only. The Browse API works with the base application scope
    // under client-credentials; buy.item.feed / buy.marketing require special
    // access grants from eBay and would cause an "invalid scope" error.
    SCOPE: [
      'https://api.ebay.com/oauth/api_scope',
    ],
  },

  // Marketplace Insights API scope (sold/completed item data). This is a
  // RESTRICTED scope - it requires an approved Application Growth Check from
  // eBay. Until that approval is granted, requesting a client-credentials
  // token with this scope returns "invalid_scope", which we surface as a
  // clean "pending approval" state. Once eBay grants access, this works with
  // no code changes.
  MARKETPLACE_INSIGHTS_SCOPE: [
    'https://api.ebay.com/oauth/api_scope/buy.marketplace.insights',
  ],

  // Default eBay marketplace/category tree for the US site
  MARKETPLACE_ID: 'EBAY_US',
  DEFAULT_CATEGORY_TREE_ID: '0',

  // API Rate Limits (per minute)
  RATE_LIMITS: {
    BROWSE: 5000,
    INVENTORY: 1000,
    LISTING: 1000,
    ORDER: 1000,
    ANALYTICS: 1000,
    DEFAULT: 1000,
  },

  // Retry Configuration
  RETRY: {
    MAX_ATTEMPTS: 3,
    INITIAL_DELAY: 1000, // 1 second
    MAX_DELAY: 10000, // 10 seconds
    BACKOFF_MULTIPLIER: 2,
  },

  // Circuit Breaker Configuration
  CIRCUIT_BREAKER: {
    FAILURE_THRESHOLD: 5,
    SUCCESS_THRESHOLD: 2,
    TIMEOUT: 60000, // 1 minute
  },
}

/**
 * Get the appropriate endpoint based on environment
 */
export function getEbayEndpoint(service = 'API') {
  const env = process.env.EBAY_ENVIRONMENT || 'SANDBOX'
  const endpoints = EBAY_CONFIG[env]
  return endpoints[service] || endpoints.API
}

/**
 * Get OAuth configuration.
 *
 * IMPORTANT eBay quirk: the `redirect_uri` value sent to eBay in both the
 * authorize request and the token exchange is NOT the callback URL - it's the
 * RuName (eBay Redirect URL name, e.g. "Card_Sparky_LLC-CardSpar-CardSp-xxxx"),
 * an identifier eBay generates. The actual browser redirect goes to the
 * "auth accepted URL" configured against that RuName in the developer portal
 * (which we point at /api/ebay/oauth/callback). So:
 *   - ruName  -> sent to eBay as redirect_uri (EBAY_RUNAME)
 *   - the callback route our server listens on is fixed and configured in the
 *     portal, not sent in these requests.
 */
export function getOAuthConfig() {
  return {
    clientId: process.env.EBAY_CLIENT_ID,
    clientSecret: process.env.EBAY_CLIENT_SECRET,
    // The RuName is what eBay expects as `redirect_uri`. Fall back to the old
    // EBAY_REDIRECT_URI var only if EBAY_RUNAME isn't set (dev convenience).
    ruName: process.env.EBAY_RUNAME || process.env.EBAY_REDIRECT_URI,
    environment: process.env.EBAY_ENVIRONMENT || 'SANDBOX',
  }
}

export default EBAY_CONFIG
