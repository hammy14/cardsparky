/**
 * eBay API Rate Limiter & Monitoring Service
 * Implements rate limiting, circuit breaker pattern, and usage tracking
 */

import { EBAY_CONFIG } from '../config/ebay.js'

class CircuitBreaker {
  constructor(options = {}) {
    this.failureThreshold = options.failureThreshold || EBAY_CONFIG.CIRCUIT_BREAKER.FAILURE_THRESHOLD
    this.successThreshold = options.successThreshold || EBAY_CONFIG.CIRCUIT_BREAKER.SUCCESS_THRESHOLD
    this.timeout = options.timeout || EBAY_CONFIG.CIRCUIT_BREAKER.TIMEOUT

    this.state = 'CLOSED' // CLOSED, OPEN, HALF_OPEN
    this.failureCount = 0
    this.successCount = 0
    this.lastFailureTime = null
    this.nextAttemptTime = null
  }

  /**
   * Record successful request
   */
  recordSuccess() {
    this.failureCount = 0

    if (this.state === 'HALF_OPEN') {
      this.successCount++
      if (this.successCount >= this.successThreshold) {
        this.close()
      }
    }
  }

  /**
   * Record failed request
   */
  recordFailure() {
    this.failureCount++
    this.lastFailureTime = Date.now()

    if (this.failureCount >= this.failureThreshold) {
      this.open()
    }
  }

  /**
   * Open circuit (reject requests)
   */
  open() {
    this.state = 'OPEN'
    this.nextAttemptTime = Date.now() + this.timeout
    console.warn('[eBay Circuit Breaker] Circuit opened - rejecting requests')
  }

  /**
   * Close circuit (accept requests)
   */
  close() {
    this.state = 'CLOSED'
    this.failureCount = 0
    this.successCount = 0
    this.nextAttemptTime = null
    console.info('[eBay Circuit Breaker] Circuit closed - accepting requests')
  }

  /**
   * Half-open circuit (allow test request)
   */
  halfOpen() {
    this.state = 'HALF_OPEN'
    this.successCount = 0
    console.info('[eBay Circuit Breaker] Circuit half-open - allowing test request')
  }

  /**
   * Check if request should be allowed
   */
  canAttempt() {
    if (this.state === 'CLOSED') return true

    if (this.state === 'OPEN') {
      if (Date.now() >= this.nextAttemptTime) {
        this.halfOpen()
        return true
      }
      return false
    }

    if (this.state === 'HALF_OPEN') return true

    return false
  }

  /**
   * Get circuit status
   */
  getStatus() {
    return {
      state: this.state,
      failureCount: this.failureCount,
      successCount: this.successCount,
      lastFailureTime: this.lastFailureTime ? new Date(this.lastFailureTime).toISOString() : null,
      nextAttemptTime: this.nextAttemptTime ? new Date(this.nextAttemptTime).toISOString() : null,
    }
  }
}

class RateLimiter {
  constructor(options = {}) {
    this.maxRequests = options.maxRequests || EBAY_CONFIG.RATE_LIMITS.DEFAULT
    this.windowMs = options.windowMs || 60000 // 1 minute
    this.requests = []
    this.alerts = []
  }

  /**
   * Check if request is allowed
   */
  isAllowed() {
    const now = Date.now()
    const windowStart = now - this.windowMs

    // Remove old requests outside the window
    this.requests = this.requests.filter(time => time > windowStart)

    if (this.requests.length < this.maxRequests) {
      this.requests.push(now)
      return true
    }

    return false
  }

  /**
   * Get current usage
   */
  getUsage() {
    const now = Date.now()
    const windowStart = now - this.windowMs
    this.requests = this.requests.filter(time => time > windowStart)

    return {
      used: this.requests.length,
      limit: this.maxRequests,
      remaining: Math.max(0, this.maxRequests - this.requests.length),
      resetTime: new Date(this.requests[0] + this.windowMs).toISOString(),
      percentUsed: ((this.requests.length / this.maxRequests) * 100).toFixed(2) + '%',
    }
  }

  /**
   * Reset counter
   */
  reset() {
    this.requests = []
  }
}

class EbayRateLimiterService {
  constructor() {
    this.limiters = new Map() // Per-endpoint limiters
    this.circuitBreaker = new CircuitBreaker()
    this.usageStats = new Map() // Track usage per endpoint
    this.alerts = []
    this.alertThreshold = 0.8 // Alert at 80% usage
  }

  /**
   * Get or create rate limiter for endpoint
   */
  getLimiter(endpoint) {
    if (!this.limiters.has(endpoint)) {
      const limit = this._getEndpointLimit(endpoint)
      this.limiters.set(endpoint, new RateLimiter({ maxRequests: limit }))
    }
    return this.limiters.get(endpoint)
  }

  /**
   * Get rate limit for specific endpoint
   */
  _getEndpointLimit(endpoint) {
    if (endpoint.includes('/buy/browse/')) return EBAY_CONFIG.RATE_LIMITS.BROWSE
    if (endpoint.includes('/sell/inventory/')) return EBAY_CONFIG.RATE_LIMITS.INVENTORY
    if (endpoint.includes('/sell/listing/')) return EBAY_CONFIG.RATE_LIMITS.LISTING
    if (endpoint.includes('/sell/fulfillment/')) return EBAY_CONFIG.RATE_LIMITS.ORDER
    if (endpoint.includes('/sell/analytics/')) return EBAY_CONFIG.RATE_LIMITS.ANALYTICS
    return EBAY_CONFIG.RATE_LIMITS.DEFAULT
  }

  /**
   * Check if request is allowed
   */
  canMakeRequest(endpoint) {
    // Check circuit breaker first
    if (!this.circuitBreaker.canAttempt()) {
      console.warn('[eBay Rate Limiter] Circuit breaker is open - request rejected')
      return false
    }

    // Check rate limit
    const limiter = this.getLimiter(endpoint)
    const allowed = limiter.isAllowed()

    if (!allowed) {
      console.warn(`[eBay Rate Limiter] Rate limit exceeded for ${endpoint}`)
      this._createAlert('RATE_LIMIT_EXCEEDED', endpoint)
    }

    return allowed
  }

  /**
   * Record successful request
   */
  recordSuccess(endpoint) {
    this.circuitBreaker.recordSuccess()
    this._updateUsageStats(endpoint, 'success')
  }

  /**
   * Record failed request
   */
  recordFailure(endpoint, error) {
    this.circuitBreaker.recordFailure()
    this._updateUsageStats(endpoint, 'failure')

    if (error?.status >= 500) {
      this._createAlert('API_ERROR', endpoint, error.message)
    }
  }

  /**
   * Update usage statistics
   */
  _updateUsageStats(endpoint, status) {
    if (!this.usageStats.has(endpoint)) {
      this.usageStats.set(endpoint, { success: 0, failure: 0 })
    }

    const stats = this.usageStats.get(endpoint)
    if (status === 'success') {
      stats.success++
    } else {
      stats.failure++
    }

    // Check if usage is high
    const limiter = this.getLimiter(endpoint)
    const usage = limiter.getUsage()
    const percentUsed = parseFloat(usage.percentUsed) / 100

    if (percentUsed >= this.alertThreshold) {
      this._createAlert('HIGH_USAGE', endpoint, `${usage.percentUsed} of quota used`)
    }
  }

  /**
   * Create alert
   */
  _createAlert(type, endpoint, message = '') {
    const alert = {
      type,
      endpoint,
      message,
      timestamp: new Date().toISOString(),
    }

    this.alerts.push(alert)

    // Keep only last 100 alerts
    if (this.alerts.length > 100) {
      this.alerts.shift()
    }

    console.warn(`[eBay Alert] ${type}: ${endpoint} - ${message}`)

    // Trigger external alert if configured
    this._sendExternalAlert(alert)
  }

  /**
   * Send external alert (email, Slack, etc.)
   */
  async _sendExternalAlert(alert) {
    // This would integrate with email/Slack/monitoring service
    // For now, just log it
    console.log('[eBay Alert Service] Would send alert:', alert)
  }

  /**
   * Get rate limit status for endpoint
   */
  getStatus(endpoint) {
    const limiter = this.getLimiter(endpoint)
    return {
      endpoint,
      usage: limiter.getUsage(),
      circuitBreaker: this.circuitBreaker.getStatus(),
      stats: this.usageStats.get(endpoint) || { success: 0, failure: 0 },
    }
  }

  /**
   * Get all status
   */
  getAllStatus() {
    const status = {
      circuitBreaker: this.circuitBreaker.getStatus(),
      endpoints: {},
      recentAlerts: this.alerts.slice(-10),
    }

    for (const [endpoint, limiter] of this.limiters) {
      status.endpoints[endpoint] = {
        usage: limiter.getUsage(),
        stats: this.usageStats.get(endpoint) || { success: 0, failure: 0 },
      }
    }

    return status
  }

  /**
   * Reset all limits
   */
  resetAll() {
    for (const limiter of this.limiters.values()) {
      limiter.reset()
    }
    this.usageStats.clear()
    this.alerts = []
    console.info('[eBay Rate Limiter] All limits reset')
  }

  /**
   * Get recent alerts
   */
  getAlerts(limit = 10) {
    return this.alerts.slice(-limit)
  }

  /**
   * Clear alerts
   */
  clearAlerts() {
    this.alerts = []
  }
}

// Export singleton instance
export const ebayRateLimiter = new EbayRateLimiterService()

export { CircuitBreaker, RateLimiter }
export default EbayRateLimiterService
