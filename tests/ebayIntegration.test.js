/**
 * eBay Integration Tests
 * Tests for OAuth, API integrations, and advanced market intelligence features
 */

import EbayOAuthService from '../src/services/ebayOAuth.js'
import EbayApiClient from '../src/services/ebayClient.js'
import EbayBrowseService from '../src/services/ebayBrowse.js'
import CardValuationEngine from '../src/services/cardValuationEngine.js'
import MarketTrendAnalysis from '../src/services/marketTrendAnalysis.js'
import CompetitorMonitoring from '../src/services/competitorMonitoring.js'

// ─────────────────────────────────────────────────────────────────────────────
// Test Suite: eBay OAuth Flow
// ─────────────────────────────────────────────────────────────────────────────

// EbayOAuthService is DB-backed (per-user tokens persisted to MySQL), so
// these tests use a minimal fake pool rather than a real database
// connection. They cover the pure-logic paths (state generation, URL
// building, validation) without touching a live DB or eBay endpoint.
describe('eBay OAuth Service', () => {
  let oauthService
  let fakePool

  beforeEach(() => {
    fakePool = {
      query: async () => [[]],
    }
    oauthService = new EbayOAuthService(fakePool)
  })

  test('should generate authorization URL for a user and persist state', async () => {
    const queries = []
    fakePool.query = async (sql, params) => { queries.push({ sql, params }); return [[]] }

    const url = await oauthService.getAuthorizationUrl(42)
    expect(url).toBeDefined()
    expect(url).toContain('auth.sandbox.ebay.com/oauth2/authorize')
    expect(url).toContain('response_type=code')
    expect(url).toMatch(/state=[a-f0-9]{64}/)
    // Should have inserted the state row for userId 42
    expect(queries.some(q => q.sql.includes('INSERT INTO ebay_oauth_states') && q.params.includes(42))).toBe(true)
  })

  test('should require a userId to start the OAuth flow', async () => {
    await expect(oauthService.getAuthorizationUrl()).rejects.toThrow('userId is required')
  })

  test('should reject an invalid or expired OAuth state', async () => {
    fakePool.query = async () => [[]] // no matching state row
    await expect(oauthService.consumeState('bogus-state')).rejects.toThrow('Invalid or expired')
  })

  test('should require userId when fetching a valid access token', async () => {
    await expect(oauthService.getValidAccessToken()).rejects.toThrow('userId is required')
  })

  test('should surface a clear error when a user has no eBay connection', async () => {
    fakePool.query = async () => [[]] // no token row for this user
    try {
      await oauthService.getValidAccessToken(99)
      fail('Should throw for a user with no stored token')
    } catch (err) {
      expect(err.code).toBe('EBAY_NOT_CONNECTED')
    }
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Test Suite: eBay API Client
// ─────────────────────────────────────────────────────────────────────────────

describe('eBay API Client', () => {
  let client
  let fakeOAuth

  beforeEach(() => {
    fakeOAuth = {
      getValidAccessToken: async () => { throw new Error('no token for test') },
      getValidAppAccessToken: async () => { throw new Error('no app token for test') },
    }
    client = new EbayApiClient(fakeOAuth, { userId: 'test-user' })
  })

  test('should require an oauth service instance', () => {
    expect(() => new EbayApiClient()).toThrow('requires an EbayOAuthService')
  })

  test('should initialize with user ID', () => {
    expect(client.userId).toBe('test-user')
  })

  test('should handle request errors gracefully', async () => {
    try {
      await client.request('GET', '/invalid-endpoint', null, { retries: 1 })
      fail('Should throw error for invalid endpoint')
    } catch (err) {
      expect(err).toBeDefined()
    }
  })

  test('should use the app-level token when no userId is set', async () => {
    const appClient = new EbayApiClient(fakeOAuth) // no userId
    await expect(appClient.request('GET', '/test', null, { retries: 1 })).rejects.toThrow('no app token for test')
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Test Suite: eBay Browse Service
// ─────────────────────────────────────────────────────────────────────────────

describe('eBay Browse Service', () => {
  let browseService

  beforeEach(() => {
    const fakeOAuth = {
      getValidAccessToken: async () => { throw new Error('no token for test') },
      getValidAppAccessToken: async () => { throw new Error('no app token for test') },
    }
    browseService = new EbayBrowseService(fakeOAuth, 'test-user')
  })

  test('should validate search term', async () => {
    try {
      await browseService.searchItems('')
      fail('Should throw error for empty search term')
    } catch (err) {
      expect(err.message).toContain('Search term')
    }
  })

  test('should validate card name for card search', async () => {
    try {
      await browseService.searchCard('')
      fail('Should throw error for empty card name')
    } catch (err) {
      expect(err.message).toContain('Card name')
    }
  })

  test('should validate category for category search', async () => {
    try {
      await browseService.searchByCategory('')
      fail('Should throw error for empty category')
    } catch (err) {
      expect(err.message).toContain('Category')
    }
  })

  test('should validate seller ID for seller search', async () => {
    try {
      await browseService.searchBySeller('')
      fail('Should throw error for empty seller ID')
    } catch (err) {
      expect(err.message).toContain('Seller ID')
    }
  })

  test('getPriceHistory should clearly state sold-price history is unavailable via Browse API', async () => {
    // Browse API only exposes active listings, never sold prices. Real
    // sold-comp history requires eBay's separate, access-restricted
    // Marketplace Insights API - this method intentionally throws rather
    // than returning fabricated data.
    try {
      await browseService.getPriceHistory('some-item-id')
      fail('Should throw - sold-price history is not available via Browse API')
    } catch (err) {
      expect(err.code).toBe('EBAY_SOLD_HISTORY_UNAVAILABLE')
      expect(err.message).toContain('Marketplace Insights')
    }
  })

  test('should validate search terms array for market data collection', async () => {
    try {
      await browseService.collectMarketData(null)
      fail('Should throw error for null search terms')
    } catch (err) {
      expect(err.message).toContain('array')
    }
  })

  test('should return market statistics', () => {
    const stats = browseService.getMarketStatistics()
    expect(stats).toBeDefined()
    expect(stats.count).toBe(0)
  })

  test('should manage search log', () => {
    const log = browseService.getSearchLog()
    expect(Array.isArray(log)).toBe(true)
  })

  test('should clear search log', () => {
    browseService.clearSearchLog()
    const log = browseService.getSearchLog()
    expect(log.length).toBe(0)
  })

  test('should manage market data', () => {
    const data = browseService.getMarketData()
    expect(Array.isArray(data)).toBe(true)
  })

  test('should clear market data', () => {
    browseService.clearMarketData()
    const data = browseService.getMarketData()
    expect(data.length).toBe(0)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Test Suite: Card Valuation Engine
// ─────────────────────────────────────────────────────────────────────────────

describe('Card Valuation Engine', () => {
  let engine

  beforeEach(() => {
    engine = new CardValuationEngine()
  })

  test('should validate card data', () => {
    try {
      engine.calculateValuation({})
      fail('Should throw error for missing card ID')
    } catch (err) {
      expect(err.message).toContain('Card ID')
    }
  })

  test('should validate card name', () => {
    try {
      engine.calculateValuation({ cardId: '123' })
      fail('Should throw error for missing card name')
    } catch (err) {
      expect(err.message).toContain('Card name')
    }
  })

  test('should require market data', () => {
    try {
      engine.calculateValuation({
        cardId: '123',
        cardName: 'Test Card'
      }, [])
      fail('Should throw error for no market data')
    } catch (err) {
      expect(err.message).toContain('market data')
    }
  })

  test('should calculate valuation with valid data', () => {
    const result = engine.calculateValuation(
      {
        cardId: '123',
        cardName: 'Test Card',
        condition: 'MINT',
        rarity: 'RARE'
      },
      [
        { price: 100, demandLevel: 'HIGH' },
        { price: 110, demandLevel: 'HIGH' },
        { price: 105, demandLevel: 'MEDIUM' }
      ]
    )

    expect(result.success).toBe(true)
    expect(result.valuation).toBeDefined()
    expect(result.valuation.fairMarketValue).toBeGreaterThan(0)
    expect(result.valuation.lowEstimate).toBeLessThan(result.valuation.fairMarketValue)
    expect(result.valuation.highEstimate).toBeGreaterThan(result.valuation.fairMarketValue)
  })

  test('should retrieve valuation', () => {
    engine.calculateValuation(
      { cardId: '123', cardName: 'Test Card', condition: 'MINT', rarity: 'RARE' },
      [{ price: 100, demandLevel: 'HIGH' }]
    )

    const valuation = engine.getValuation('123')
    expect(valuation).toBeDefined()
    expect(valuation.cardId).toBe('123')
  })

  test('should throw error for non-existent valuation', () => {
    try {
      engine.getValuation('non-existent')
      fail('Should throw error')
    } catch (err) {
      expect(err.message).toContain('No valuation found')
    }
  })

  test('should get valuation history', () => {
    engine.calculateValuation(
      { cardId: '123', cardName: 'Test Card', condition: 'MINT', rarity: 'RARE' },
      [{ price: 100, demandLevel: 'HIGH' }]
    )

    const history = engine.getValuationHistory('123')
    expect(Array.isArray(history)).toBe(true)
    expect(history.length).toBeGreaterThan(0)
  })

  test('should bulk calculate valuations', () => {
    const cards = [
      { cardId: '1', cardName: 'Card 1', condition: 'MINT', rarity: 'RARE' },
      { cardId: '2', cardName: 'Card 2', condition: 'EXCELLENT', rarity: 'UNCOMMON' }
    ]

    const marketDataMap = {
      '1': [{ price: 100, demandLevel: 'HIGH' }],
      '2': [{ price: 50, demandLevel: 'MEDIUM' }]
    }

    const results = engine.bulkCalculateValuations(cards, marketDataMap)
    expect(results.successful.length).toBeGreaterThan(0)
  })

  test('should get all valuations', () => {
    engine.calculateValuation(
      { cardId: '123', cardName: 'Test Card', condition: 'MINT', rarity: 'RARE' },
      [{ price: 100, demandLevel: 'HIGH' }]
    )

    const valuations = engine.getAllValuations()
    expect(Array.isArray(valuations)).toBe(true)
    expect(valuations.length).toBeGreaterThan(0)
  })

  test('should get valuation statistics', () => {
    engine.calculateValuation(
      { cardId: '123', cardName: 'Test Card', condition: 'MINT', rarity: 'RARE' },
      [{ price: 100, demandLevel: 'HIGH' }]
    )

    const stats = engine.getValuationStatistics()
    expect(stats.totalValuations).toBeGreaterThan(0)
    expect(stats.averageValue).toBeDefined()
  })

  test('should clear valuations', () => {
    engine.calculateValuation(
      { cardId: '123', cardName: 'Test Card', condition: 'MINT', rarity: 'RARE' },
      [{ price: 100, demandLevel: 'HIGH' }]
    )

    engine.clearValuations()
    const valuations = engine.getAllValuations()
    expect(valuations.length).toBe(0)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Test Suite: Market Trend Analysis
// ─────────────────────────────────────────────────────────────────────────────

describe('Market Trend Analysis', () => {
  let trendAnalysis

  beforeEach(() => {
    trendAnalysis = new MarketTrendAnalysis()
  })

  test('should validate market data for card analysis', () => {
    try {
      trendAnalysis.analyzeTrendingCards(null)
      fail('Should throw error for null market data')
    } catch (err) {
      expect(err.message).toContain('Market data is required')
    }
  })

  test('should analyze trending cards', () => {
    // analyzeTrendingCards groups by item.title, not item.cardName
    const marketData = [
      { title: 'Card 1', price: 100, viewCount: 50, watchCount: 10, soldCount: 5 },
      { title: 'Card 2', price: 150, viewCount: 100, watchCount: 20, soldCount: 10 }
    ]

    const result = trendAnalysis.analyzeTrendingCards(marketData)
    expect(result).toBeDefined()
    expect(result.success).toBe(true)
    expect(result.analysis.trendingCards).toBeDefined()
  })

  test('should analyze category trends', () => {
    const marketData = [
      { category: 'Sports', price: 100, soldCount: 5 },
      { category: 'Sports', price: 110, soldCount: 6 }
    ]

    const result = trendAnalysis.analyzeCategoryTrends(marketData)
    expect(result).toBeDefined()
  })

  test('should detect seasonal patterns', () => {
    const historicalData = [
      { date: '2024-01-01', price: 100, volume: 10 },
      { date: '2024-02-01', price: 105, volume: 12 },
      { date: '2024-03-01', price: 110, volume: 15 }
    ]

    const result = trendAnalysis.detectSeasonalPatterns(historicalData)
    expect(result).toBeDefined()
  })

  test('should analyze price trends', () => {
    const marketData = [
      { price: 100, date: '2024-01-01' },
      { price: 105, date: '2024-01-02' },
      { price: 110, date: '2024-01-03' }
    ]

    const result = trendAnalysis.analyzePriceTrends(marketData)
    expect(result).toBeDefined()
  })

  test('should forecast demand', () => {
    const historicalData = [
      { date: '2024-01-01', demand: 'HIGH', volume: 100 },
      { date: '2024-01-02', demand: 'HIGH', volume: 110 },
      { date: '2024-01-03', demand: 'MEDIUM', volume: 90 }
    ]

    const result = trendAnalysis.forecastDemand(historicalData)
    expect(result).toBeDefined()
  })

  test('should get all trends', () => {
    const trends = trendAnalysis.getAllTrends()
    expect(Array.isArray(trends)).toBe(true)
  })

  test('should get trend history', () => {
    const history = trendAnalysis.getTrendHistory(10)
    expect(Array.isArray(history)).toBe(true)
  })

  test('should clear trends', () => {
    trendAnalysis.clearTrends()
    const trends = trendAnalysis.getAllTrends()
    expect(trends.length).toBe(0)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Test Suite: Competitor Monitoring
// ─────────────────────────────────────────────────────────────────────────────

describe('Competitor Monitoring', () => {
  let monitoring

  beforeEach(() => {
    monitoring = new CompetitorMonitoring()
  })

  test('should validate seller ID when adding competitor', () => {
    try {
      monitoring.addCompetitor('')
      fail('Should throw error for empty seller ID')
    } catch (err) {
      expect(err.message).toContain('Seller ID')
    }
  })

  test('should add competitor', () => {
    const result = monitoring.addCompetitor('seller123', {
      sellerName: 'Test Seller',
      category: 'Sports Cards'
    })

    expect(result.success).toBe(true)
    expect(result.competitor).toBeDefined()
    expect(result.competitor.sellerId).toBe('seller123')
  })

  test('should retrieve competitor', () => {
    monitoring.addCompetitor('seller123', { sellerName: 'Test Seller' })
    const result = monitoring.getCompetitor('seller123')

    expect(result.success).toBe(true)
    expect(result.competitor).toBeDefined()
    expect(result.competitor.sellerId).toBe('seller123')
  })

  test('should throw error for non-existent competitor', () => {
    try {
      monitoring.getCompetitor('non-existent')
      fail('Should throw error')
    } catch (err) {
      expect(err.message).toContain('not found')
    }
  })

  test('should remove competitor', () => {
    monitoring.addCompetitor('seller123')
    const result = monitoring.removeCompetitor('seller123')

    expect(result.success).toBe(true)
  })

  test('should get all competitors', () => {
    monitoring.addCompetitor('seller1')
    monitoring.addCompetitor('seller2')

    const result = monitoring.listCompetitors()
    expect(result.success).toBe(true)
    expect(Array.isArray(result.competitors)).toBe(true)
    expect(result.competitors.length).toBeGreaterThanOrEqual(2)
  })

  test('should get price alerts', () => {
    const result = monitoring.getPriceAlerts()
    expect(result.success).toBe(true)
    expect(Array.isArray(result.alerts)).toBe(true)
  })

  test('should get monitoring log', () => {
    const log = monitoring.getMonitoringLog(10)
    expect(Array.isArray(log)).toBe(true)
  })

  test('should clear competitors', () => {
    monitoring.addCompetitor('seller123')
    monitoring.clearAllData()

    const result = monitoring.listCompetitors()
    expect(result.competitors.length).toBe(0)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Integration Tests
// ─────────────────────────────────────────────────────────────────────────────

describe('eBay Integration', () => {
  test('should work with all services together', () => {
    const fakeOAuth = { getValidAccessToken: async () => 'x', getValidAppAccessToken: async () => 'x' }
    const browse = new EbayBrowseService(fakeOAuth)
    const valuation = new CardValuationEngine()
    const trends = new MarketTrendAnalysis()
    const competitors = new CompetitorMonitoring()

    // Add competitor
    competitors.addCompetitor('seller123', { sellerName: 'Test Seller' })

    // Calculate valuation
    const result = valuation.calculateValuation(
      { cardId: '1', cardName: 'Test Card', condition: 'MINT', rarity: 'RARE' },
      [{ price: 100, demandLevel: 'HIGH' }]
    )

    expect(result.success).toBe(true)
    expect(competitors.getCompetitor('seller123')).toBeDefined()
  })
})
