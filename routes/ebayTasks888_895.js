/**
 * eBay Tasks 888-895 API Routes
 * Comprehensive endpoints for all advanced features
 */

import express from 'express'
import EbayWebhooksService from '../src/services/ebayWebhooks.js'
import EbayAnalyticsService from '../src/services/ebayAnalytics.js'
import PricingEngine from '../src/services/pricingEngine.js'
import InventoryOptimizer from '../src/services/inventoryOptimizer.js'
import CustomerManager from '../src/services/customerManager.js'
import PerformanceOptimizer from '../src/services/performanceOptimizer.js'
import SecurityManager from '../src/services/securityManager.js'

const router = express.Router()

// Initialize services
const webhooks = new EbayWebhooksService()
const analytics = new EbayAnalyticsService()
const pricing = new PricingEngine()
const inventory = new InventoryOptimizer()
const customers = new CustomerManager()
const performance = new PerformanceOptimizer()
const security = new SecurityManager()

// ─────────────────────────────────────────────────────────────────────────────
// TASK 888: Webhooks & Real-time Inventory Sync
// ─────────────────────────────────────────────────────────────────────────────

router.post('/webhooks/register', (req, res) => {
  try {
    const result = webhooks.registerWebhook(req.body)
    res.json(result)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.post('/webhooks/events', (req, res) => {
  try {
    const { webhookId, eventData } = req.body
    const result = webhooks.handleWebhookEvent(webhookId, eventData)
    res.json(result)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.get('/webhooks', (req, res) => {
  try {
    const result = webhooks.getAllWebhooks()
    res.json({ success: true, webhooks: result })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.delete('/webhooks/:webhookId', (req, res) => {
  try {
    const result = webhooks.unregisterWebhook(req.params.webhookId)
    res.json(result)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.get('/inventory/sync-status', (req, res) => {
  try {
    const status = webhooks.getSyncStatus()
    res.json({ success: true, status })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.post('/inventory/manual-sync', (req, res) => {
  try {
    const result = webhooks.syncInventory('manual')
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ─────────────────────────────────────────────────────────────────────────────
// TASK 889: Analytics & Reporting
// ─────────────────────────────────────────────────────────────────────────────

router.get('/analytics/sales', (req, res) => {
  try {
    const metrics = analytics.getSalesMetrics()
    res.json({ success: true, metrics })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/analytics/profit', (req, res) => {
  try {
    const analysis = analytics.getProfitAnalysis()
    res.json({ success: true, analysis })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/analytics/customers', (req, res) => {
  try {
    const metrics = analytics.getCustomerMetrics()
    res.json({ success: true, metrics })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/analytics/inventory', (req, res) => {
  try {
    const metrics = analytics.getInventoryMetrics()
    res.json({ success: true, metrics })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/analytics/summary', (req, res) => {
  try {
    const summary = analytics.getAnalyticsSummary()
    res.json({ success: true, summary })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ─────────────────────────────────────────────────────────────────────────────
// TASK 890: Pricing & Repricing
// ─────────────────────────────────────────────────────────────────────────────

router.post('/pricing/rules', (req, res) => {
  try {
    const { ruleName, ruleConfig } = req.body
    const result = pricing.createPricingRule(ruleName, ruleConfig)
    res.json(result)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.get('/pricing/rules', (req, res) => {
  try {
    const rules = pricing.getAllPricingRules()
    res.json({ success: true, rules })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.put('/pricing/rules/:ruleId', (req, res) => {
  try {
    const result = pricing.updatePricingRule(req.params.ruleId, req.body)
    res.json(result)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.delete('/pricing/rules/:ruleId', (req, res) => {
  try {
    const result = pricing.deletePricingRule(req.params.ruleId)
    res.json(result)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.post('/pricing/reprice', (req, res) => {
  try {
    const { itemId, currentPrice, marketData } = req.body
    const result = pricing.applyRepricing(itemId, currentPrice, marketData)
    res.json(result)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.get('/pricing/history', (req, res) => {
  try {
    const history = pricing.getRepricingHistory()
    res.json({ success: true, history })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/pricing/performance', (req, res) => {
  try {
    const perf = pricing.getRepricingPerformance()
    res.json({ success: true, performance: perf })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ─────────────────────────────────────────────────────────────────────────────
// TASK 892: Inventory Management
// ─────────────────────────────────────────────────────────────────────────────

router.post('/inventory/warehouse', (req, res) => {
  try {
    const result = inventory.createWarehouse(req.body)
    res.json(result)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.get('/inventory/warehouses', (req, res) => {
  try {
    const warehouses = inventory.getAllWarehouses()
    res.json({ success: true, warehouses })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.put('/inventory/stock-levels/:itemId', (req, res) => {
  try {
    const { warehouseId, quantity } = req.body
    const result = inventory.updateStockLevel(req.params.itemId, warehouseId, quantity)
    res.json(result)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.post('/inventory/reorder-points', (req, res) => {
  try {
    const { itemId, reorderQuantity, leadTime } = req.body
    const result = inventory.setReorderPoint(itemId, reorderQuantity, leadTime)
    res.json(result)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.post('/inventory/forecast', (req, res) => {
  try {
    const { itemId, historicalData } = req.body
    const result = inventory.forecastInventory(itemId, historicalData)
    res.json(result)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.post('/inventory/optimize', (req, res) => {
  try {
    const result = inventory.optimizeInventory(req.body.items || [])
    res.json(result)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

// ─────────────────────────────────────────────────────────────────────────────
// TASK 893: Customer Management
// ─────────────────────────────────────────────────────────────────────────────

router.post('/customers', (req, res) => {
  try {
    const result = customers.createCustomerProfile(req.body)
    res.json(result)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.get('/customers', (req, res) => {
  try {
    const allCustomers = customers.getAllCustomers()
    res.json({ success: true, customers: allCustomers })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/customers/:customerId', (req, res) => {
  try {
    const profile = customers.getCustomerProfile(req.params.customerId)
    res.json({ success: true, profile })
  } catch (err) {
    res.status(404).json({ error: err.message })
  }
})

router.post('/customers/:customerId/purchase', (req, res) => {
  try {
    const result = customers.recordPurchase(req.params.customerId, req.body)
    res.json(result)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.get('/customers/:customerId/history', (req, res) => {
  try {
    const history = customers.getPurchaseHistory(req.params.customerId)
    res.json({ success: true, history })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/customers/:customerId/loyalty', (req, res) => {
  try {
    const loyalty = customers.getLoyaltyPoints(req.params.customerId)
    res.json({ success: true, loyalty })
  } catch (err) {
    res.status(404).json({ error: err.message })
  }
})

router.post('/customers/:customerId/communicate', (req, res) => {
  try {
    const result = customers.sendCommunication(req.params.customerId, req.body)
    res.json(result)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

// ─────────────────────────────────────────────────────────────────────────────
// TASK 894: Performance Optimization
// ─────────────────────────────────────────────────────────────────────────────

router.get('/cache/stats', (req, res) => {
  try {
    const stats = performance.getCacheStatistics()
    res.json({ success: true, stats })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.post('/cache/clear', (req, res) => {
  try {
    const result = performance.clearCache(req.body.pattern)
    res.json(result)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.get('/performance/metrics', (req, res) => {
  try {
    const cache = performance.getCacheStatistics()
    const query = performance.getQueryPerformance()
    const api = performance.getAPIPerformance()
    res.json({ success: true, cache, query, api })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/performance/recommendations', (req, res) => {
  try {
    const recommendations = performance.getOptimizationRecommendations()
    res.json({ success: true, recommendations })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ─────────────────────────────────────────────────────────────────────────────
// TASK 895: Security & Compliance
// ─────────────────────────────────────────────────────────────────────────────

router.post('/security/2fa/enable', (req, res) => {
  try {
    const { userId, method } = req.body
    const result = security.enable2FA(userId, method)
    res.json(result)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.post('/security/2fa/verify', (req, res) => {
  try {
    const { userId, code } = req.body
    const result = security.verify2FA(userId, code)
    res.json(result)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.get('/audit/logs', (req, res) => {
  try {
    const { userId, limit } = req.query
    const logs = security.getAuditLogs(userId, parseInt(limit) || 100)
    res.json({ success: true, logs })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/compliance/status', (req, res) => {
  try {
    const status = security.getComplianceStatus()
    res.json({ success: true, status })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.post('/compliance/check', (req, res) => {
  try {
    const { checkType, status, details } = req.body
    const result = security.recordComplianceCheck(checkType, status, details)
    res.json(result)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

export default router
