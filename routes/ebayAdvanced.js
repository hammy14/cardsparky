/**
 * eBay Advanced Market Intelligence API Routes
 * Tasks 884-887: Browse API, Valuation Engine, Trend Analysis, Competitor Monitoring
 */

import express from 'express'
import mysql from 'mysql2/promise'
import EbayBrowseService from '../src/services/ebayBrowse.js'
import EbayOAuthService from '../src/services/ebayOAuth.js'
import CardValuationEngine from '../src/services/cardValuationEngine.js'
import MarketTrendAnalysis from '../src/services/marketTrendAnalysis.js'
import CompetitorMonitoring from '../src/services/competitorMonitoring.js'

const router = express.Router()

// Initialize non-eBay services (no env/DB dependency, safe at import time)
const valuationEngine = new CardValuationEngine()
const trendAnalysis = new MarketTrendAnalysis()
const competitorMonitoring = new CompetitorMonitoring()

// This router is imported in server.js BEFORE dotenv.config() runs, so
// anything that reads process.env or opens a DB connection must be lazy
// (created on first request) rather than at module load time.
let _browseService = null
function getBrowseService() {
  if (_browseService) return _browseService
  const authPool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
    database: (process.env.DB_NAMES || '').split(',').map(s => s.trim()).find(n => n.includes('_Auth')) || 'Auth',
  })
  const oauth = new EbayOAuthService(authPool)
  // No userId -> this uses the app-level (2-legged) client-credentials
  // token, since Browse/market-intelligence here is public marketplace
  // data, not tied to any individual seller's connected account.
  _browseService = new EbayBrowseService(oauth)
  return _browseService
}

// ─────────────────────────────────────────────────────────────────────────────
// TASK 884: eBay Browse API Endpoints
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Search for items on eBay
 * POST /api/ebay/browse/search
 */
router.post('/browse/search', async (req, res) => {
  try {
    const { searchTerm, limit = 50, offset = 0, sort = 'newlyListed', filter = {} } = req.body
    if (!searchTerm) return res.status(400).json({ error: 'Search term is required' })

    const result = await getBrowseService().searchItems(searchTerm, { limit, offset, sort, filter })
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Search for a specific card
 * POST /api/ebay/browse/search-card
 */
router.post('/browse/search-card', async (req, res) => {
  try {
    const { cardName, limit = 50, offset = 0 } = req.body
    if (!cardName) return res.status(400).json({ error: 'Card name is required' })

    const result = await getBrowseService().searchCard(cardName, { limit, offset })
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Get trending items
 * GET /api/ebay/browse/trending
 */
router.get('/browse/trending', async (req, res) => {
  try {
    const { category = 'Sports Cards', limit = 50 } = req.query
    const result = await getBrowseService().getTrendingItems(category, { limit: parseInt(limit) })
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Get item details
 * GET /api/ebay/browse/item/:itemId
 */
router.get('/browse/item/:itemId', async (req, res) => {
  try {
    const { itemId } = req.params
    const result = await getBrowseService().getItemDetails(itemId)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Search by category
 * POST /api/ebay/browse/search-category
 */
router.post('/browse/search-category', async (req, res) => {
  try {
    const { category, limit = 50, offset = 0, sort = 'newlyListed' } = req.body
    if (!category) return res.status(400).json({ error: 'Category is required' })

    const result = await getBrowseService().searchByCategory(category, { limit, offset, sort })
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Search by seller
 * GET /api/ebay/browse/seller/:sellerId
 */
router.get('/browse/seller/:sellerId', async (req, res) => {
  try {
    const { sellerId } = req.params
    const { limit = 50, offset = 0 } = req.query
    const result = await getBrowseService().searchBySeller(sellerId, { limit: parseInt(limit), offset: parseInt(offset) })
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Get price history for item
 * GET /api/ebay/browse/price-history/:itemId
 */
router.get('/browse/price-history/:itemId', async (req, res) => {
  try {
    const { itemId } = req.params
    const { days = 30 } = req.query
    const result = await getBrowseService().getPriceHistory(itemId, parseInt(days))
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Collect market data
 * POST /api/ebay/browse/collect-market-data
 */
router.post('/browse/collect-market-data', async (req, res) => {
  try {
    const { searchTerms, limit = 100 } = req.body
    if (!searchTerms || !Array.isArray(searchTerms)) {
      return res.status(400).json({ error: 'Search terms array is required' })
    }

    const result = await getBrowseService().collectMarketData(searchTerms, { limit })
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Get market statistics
 * GET /api/ebay/browse/market-stats
 */
router.get('/browse/market-stats', (req, res) => {
  try {
    const { searchTerm } = req.query
    const stats = getBrowseService().getMarketStatistics(searchTerm)
    res.json(stats)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Get search log
 * GET /api/ebay/browse/search-log
 */
router.get('/browse/search-log', (req, res) => {
  try {
    const { limit = 10 } = req.query
    const log = getBrowseService().getSearchLog(parseInt(limit))
    res.json({ log })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Get market data
 * GET /api/ebay/browse/market-data
 */
router.get('/browse/market-data', (req, res) => {
  try {
    const { limit = 100 } = req.query
    const data = getBrowseService().getMarketData(parseInt(limit))
    res.json({ data, count: data.length })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ─────────────────────────────────────────────────────────────────────────────
// TASK 885: Card Valuation Engine Endpoints
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Calculate card valuation
 * POST /api/ebay/valuation/calculate
 */
router.post('/valuation/calculate', (req, res) => {
  try {
    const { cardData, marketData = [] } = req.body
    if (!cardData) return res.status(400).json({ error: 'Card data is required' })

    const result = valuationEngine.calculateValuation(cardData, marketData)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Get valuation for card
 * GET /api/ebay/valuation/:cardId
 */
router.get('/valuation/:cardId', (req, res) => {
  try {
    const { cardId } = req.params
    const valuation = valuationEngine.getValuation(cardId)
    res.json({ success: true, valuation })
  } catch (err) {
    res.status(404).json({ error: err.message })
  }
})

/**
 * Get valuation history
 * GET /api/ebay/valuation/:cardId/history
 */
router.get('/valuation/:cardId/history', (req, res) => {
  try {
    const { cardId } = req.params
    const { limit = 10 } = req.query
    const history = valuationEngine.getValuationHistory(cardId, parseInt(limit))
    res.json({ success: true, cardId, history })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Bulk calculate valuations
 * POST /api/ebay/valuation/bulk
 */
router.post('/valuation/bulk', (req, res) => {
  try {
    const { cards, marketDataMap = {} } = req.body
    if (!cards || !Array.isArray(cards)) {
      return res.status(400).json({ error: 'Cards array is required' })
    }

    const results = valuationEngine.bulkCalculateValuations(cards, marketDataMap)
    res.json(results)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Get all valuations
 * GET /api/ebay/valuation/all
 */
router.get('/valuation/all', (req, res) => {
  try {
    const valuations = valuationEngine.getAllValuations()
    res.json({ success: true, count: valuations.length, valuations })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Get valuation statistics
 * GET /api/ebay/valuation/stats
 */
router.get('/valuation/stats', (req, res) => {
  try {
    const stats = valuationEngine.getValuationStatistics()
    res.json({ success: true, stats })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Clear valuations
 * DELETE /api/ebay/valuation/clear
 */
router.delete('/valuation/clear', (req, res) => {
  try {
    valuationEngine.clearValuations()
    res.json({ success: true, message: 'Valuations cleared' })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ─────────────────────────────────────────────────────────────────────────────
// TASK 886: Market Trend Analysis Endpoints
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Analyze trending cards
 * POST /api/ebay/trends/analyze-cards
 */
router.post('/trends/analyze-cards', (req, res) => {
  try {
    const { marketData, options = {} } = req.body
    if (!marketData || !Array.isArray(marketData)) {
      return res.status(400).json({ error: 'Market data array is required' })
    }

    const result = trendAnalysis.analyzeTrendingCards(marketData, options)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Analyze category trends
 * POST /api/ebay/trends/analyze-category
 */
router.post('/trends/analyze-category', (req, res) => {
  try {
    const { marketData, options = {} } = req.body
    if (!marketData || !Array.isArray(marketData)) {
      return res.status(400).json({ error: 'Market data array is required' })
    }

    const result = trendAnalysis.analyzeCategoryTrends(marketData, options)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Detect seasonal patterns
 * POST /api/ebay/trends/seasonal-patterns
 */
router.post('/trends/seasonal-patterns', (req, res) => {
  try {
    const { historicalData, options = {} } = req.body
    if (!historicalData || !Array.isArray(historicalData)) {
      return res.status(400).json({ error: 'Historical data array is required' })
    }

    const result = trendAnalysis.detectSeasonalPatterns(historicalData, options)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Analyze price trends
 * POST /api/ebay/trends/price-trends
 */
router.post('/trends/price-trends', (req, res) => {
  try {
    const { marketData, options = {} } = req.body
    if (!marketData || !Array.isArray(marketData)) {
      return res.status(400).json({ error: 'Market data array is required' })
    }

    const result = trendAnalysis.analyzePriceTrends(marketData, options)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Forecast demand
 * POST /api/ebay/trends/forecast-demand
 */
router.post('/trends/forecast-demand', (req, res) => {
  try {
    const { historicalData, options = {} } = req.body
    if (!historicalData || !Array.isArray(historicalData)) {
      return res.status(400).json({ error: 'Historical data array is required' })
    }

    const result = trendAnalysis.forecastDemand(historicalData, options)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Get all trends
 * GET /api/ebay/trends/all
 */
router.get('/trends/all', (req, res) => {
  try {
    const trends = trendAnalysis.getAllTrends()
    res.json({ success: true, count: trends.length, trends })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Get trend history
 * GET /api/ebay/trends/history
 */
router.get('/trends/history', (req, res) => {
  try {
    const { limit = 10 } = req.query
    const history = trendAnalysis.getTrendHistory(parseInt(limit))
    res.json({ success: true, history })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Clear trends
 * DELETE /api/ebay/trends/clear
 */
router.delete('/trends/clear', (req, res) => {
  try {
    trendAnalysis.clearTrends()
    res.json({ success: true, message: 'Trends cleared' })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ─────────────────────────────────────────────────────────────────────────────
// TASK 887: Competitor Monitoring Endpoints
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Add competitor
 * POST /api/ebay/competitors/add
 */
router.post('/competitors/add', (req, res) => {
  try {
    const { sellerId, competitorData = {} } = req.body
    if (!sellerId) return res.status(400).json({ error: 'Seller ID is required' })

    const result = competitorMonitoring.addCompetitor(sellerId, competitorData)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Get all competitors
 * GET /api/ebay/competitors
 * NOTE: literal-path routes below (/alerts, /analysis, /price-recommendations,
 * /log, /clear) must all be declared BEFORE the /:sellerId param routes
 * further down this file, or Express will match e.g. "alerts" as a sellerId.
 */
router.get('/competitors', (req, res) => {
  try {
    // listCompetitors() already returns { success, competitors, total }
    const result = competitorMonitoring.listCompetitors()
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Get price alerts
 * GET /api/ebay/competitors/alerts
 */
router.get('/competitors/alerts', (req, res) => {
  try {
    // getPriceAlerts() already returns { success, alerts, total }
    const result = competitorMonitoring.getPriceAlerts(req.query)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Get competitive analysis
 * POST /api/ebay/competitors/analysis
 */
router.post('/competitors/analysis', (req, res) => {
  try {
    // getCompetitiveAnalysis() analyzes all currently-monitored competitors;
    // it doesn't take a sellerIds filter, so options is passed through as-is
    // for forward compatibility but currently has no filtering effect.
    const result = competitorMonitoring.getCompetitiveAnalysis(req.body || {})
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Get price recommendations
 * POST /api/ebay/competitors/price-recommendations
 * Body: { yourPrice: number, options?: object }
 */
router.post('/competitors/price-recommendations', (req, res) => {
  try {
    const { yourPrice, options = {} } = req.body
    if (yourPrice === undefined || yourPrice === null || isNaN(parseFloat(yourPrice))) {
      return res.status(400).json({ error: 'yourPrice (number) is required' })
    }
    // getPriceRecommendations() already returns { success, ... }
    const result = competitorMonitoring.getPriceRecommendations(parseFloat(yourPrice), options)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Get monitoring log
 * GET /api/ebay/competitors/log
 */
router.get('/competitors/log', (req, res) => {
  try {
    const { limit = 10 } = req.query
    const log = competitorMonitoring.getMonitoringLog(parseInt(limit))
    res.json({ success: true, log })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Clear competitors
 * DELETE /api/ebay/competitors/clear
 */
router.delete('/competitors/clear', (req, res) => {
  try {
    // clearAllData() clears competitors, monitored listings, alerts, and logs
    competitorMonitoring.clearAllData()
    res.json({ success: true, message: 'Competitor data cleared' })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Remove competitor
 * DELETE /api/ebay/competitors/:sellerId
 */
router.delete('/competitors/:sellerId', (req, res) => {
  try {
    const { sellerId } = req.params
    const result = competitorMonitoring.removeCompetitor(sellerId)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/**
 * Get competitor
 * GET /api/ebay/competitors/:sellerId
 */
router.get('/competitors/:sellerId', (req, res) => {
  try {
    const { sellerId } = req.params
    const result = competitorMonitoring.getCompetitor(sellerId)
    res.json(result)
  } catch (err) {
    res.status(404).json({ error: err.message })
  }
})

/**
 * Update competitor prices (re-monitors listings, which records price changes)
 * POST /api/ebay/competitors/:sellerId/update-prices
 */
router.post('/competitors/:sellerId/update-prices', async (req, res) => {
  try {
    const { sellerId } = req.params
    const { prices } = req.body
    if (!prices || !Array.isArray(prices)) {
      return res.status(400).json({ error: 'Prices array is required' })
    }
    // The service tracks price changes via monitorCompetitorListings, which
    // expects listing objects ({ itemId, title, price, ... }), not bare prices.
    const listings = prices.map((p, i) => (
      typeof p === 'object' ? p : { itemId: `${sellerId}-${i}`, price: p }
    ))
    const result = await competitorMonitoring.monitorCompetitorListings(sellerId, listings)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router
