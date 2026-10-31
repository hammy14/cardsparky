/**
 * Performance Optimizer Service (Task 894)
 * Manages caching, query optimization, and performance monitoring
 */

class PerformanceOptimizer {
  constructor() {
    this.cache = new Map()
    this.cacheMetrics = []
    this.queryMetrics = []
    this.apiMetrics = []
  }

  /**
   * Set cache
   */
  setCache(key, value, ttl = 3600) {
    try {
      const cacheEntry = {
        key,
        value,
        createdAt: Date.now(),
        ttl: ttl * 1000,
        hits: 0
      }

      this.cache.set(key, cacheEntry)
      return { success: true, cached: true }
    } catch (err) {
      console.error('[Performance] Cache set error:', err)
      throw err
    }
  }

  /**
   * Get cache
   */
  getCache(key) {
    const entry = this.cache.get(key)
    if (!entry) return null

    // Check if expired
    if (Date.now() - entry.createdAt > entry.ttl) {
      this.cache.delete(key)
      return null
    }

    entry.hits++
    return entry.value
  }

  /**
   * Clear cache
   */
  clearCache(pattern = null) {
    if (!pattern) {
      this.cache.clear()
      return { success: true, cleared: true }
    }

    let cleared = 0
    this.cache.forEach((value, key) => {
      if (key.includes(pattern)) {
        this.cache.delete(key)
        cleared++
      }
    })

    return { success: true, cleared }
  }

  /**
   * Record query metric
   */
  recordQueryMetric(query, executionTime, rowsAffected = 0) {
    try {
      const metric = {
        query: query.substring(0, 100),
        executionTime,
        rowsAffected,
        recordedAt: new Date().toISOString()
      }

      this.queryMetrics.push(metric)
      if (this.queryMetrics.length > 1000) {
        this.queryMetrics.shift()
      }

      return { success: true, metric }
    } catch (err) {
      console.error('[Performance] Query metric error:', err)
      throw err
    }
  }

  /**
   * Record API metric
   */
  recordAPIMetric(endpoint, method, responseTime, statusCode) {
    try {
      const metric = {
        endpoint,
        method,
        responseTime,
        statusCode,
        recordedAt: new Date().toISOString()
      }

      this.apiMetrics.push(metric)
      if (this.apiMetrics.length > 1000) {
        this.apiMetrics.shift()
      }

      return { success: true, metric }
    } catch (err) {
      console.error('[Performance] API metric error:', err)
      throw err
    }
  }

  /**
   * Get cache statistics
   */
  getCacheStatistics() {
    let totalHits = 0
    let totalEntries = this.cache.size

    this.cache.forEach(entry => {
      totalHits += entry.hits
    })

    const hitRate = totalEntries > 0 ? ((totalHits / (totalHits + totalEntries)) * 100).toFixed(2) : 0

    return {
      totalEntries,
      totalHits,
      hitRate: `${hitRate}%`,
      memoryUsage: `${(totalEntries * 1024).toLocaleString()} bytes`
    }
  }

  /**
   * Get query performance
   */
  getQueryPerformance(limit = 50) {
    const metrics = this.queryMetrics.slice(-limit)
    const avgExecutionTime = metrics.length > 0
      ? metrics.reduce((sum, m) => sum + m.executionTime, 0) / metrics.length
      : 0

    const slowQueries = metrics.filter(m => m.executionTime > 1000)

    return {
      totalQueries: metrics.length,
      averageExecutionTime: Math.round(avgExecutionTime),
      slowQueries: slowQueries.length,
      metrics: metrics.slice(-10)
    }
  }

  /**
   * Get API performance
   */
  getAPIPerformance(limit = 50) {
    const metrics = this.apiMetrics.slice(-limit)
    const avgResponseTime = metrics.length > 0
      ? metrics.reduce((sum, m) => sum + m.responseTime, 0) / metrics.length
      : 0

    const errorCount = metrics.filter(m => m.statusCode >= 400).length

    return {
      totalRequests: metrics.length,
      averageResponseTime: Math.round(avgResponseTime),
      errorCount,
      errorRate: metrics.length > 0 ? ((errorCount / metrics.length) * 100).toFixed(2) : 0,
      metrics: metrics.slice(-10)
    }
  }

  /**
   * Get optimization recommendations
   */
  getOptimizationRecommendations() {
    const recommendations = []

    const cacheStats = this.getCacheStatistics()
    if (parseFloat(cacheStats.hitRate) < 50) {
      recommendations.push({
        type: 'CACHE',
        message: 'Cache hit rate is low. Consider caching more frequently accessed data.',
        priority: 'high'
      })
    }

    const queryPerf = this.getQueryPerformance()
    if (queryPerf.slowQueries > 5) {
      recommendations.push({
        type: 'QUERY',
        message: 'Multiple slow queries detected. Consider adding indexes or optimizing queries.',
        priority: 'high'
      })
    }

    const apiPerf = this.getAPIPerformance()
    if (parseFloat(apiPerf.errorRate) > 5) {
      recommendations.push({
        type: 'API',
        message: 'High error rate detected. Review error logs and fix issues.',
        priority: 'high'
      })
    }

    return recommendations
  }

  /**
   * Clear metrics
   */
  clearMetrics() {
    this.queryMetrics = []
    this.apiMetrics = []
  }
}

export default PerformanceOptimizer
