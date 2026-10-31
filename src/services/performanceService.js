/**
 * Performance Optimization Service
 * Task 1320: Performance monitoring, caching strategies
 */

class PerformanceService {
  constructor() {
    this.metrics = new Map();
    this.cache = new Map();
    this.cacheConfig = new Map();
    this.performanceObserver = null;
    this.resourceTimings = [];
    this.navigationTiming = null;
  }

  /**
   * Initialize performance monitoring
   */
  initializeMonitoring() {
    if (typeof window === 'undefined') return;

    // Observe performance entries
    if ('PerformanceObserver' in window) {
      try {
        this.performanceObserver = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            this._recordMetric(entry);
          }
        });

        this.performanceObserver.observe({
          entryTypes: ['navigation', 'resource', 'paint', 'largest-contentful-paint', 'first-input', 'layout-shift']
        });
      } catch (e) {
        console.warn('PerformanceObserver not fully supported:', e);
      }
    }

    // Get navigation timing
    if (window.performance && window.performance.timing) {
      this._recordNavigationTiming();
    }
  }

  /**
   * Record performance metric
   */
  _recordMetric(entry) {
    const metric = {
      name: entry.name,
      type: entry.entryType,
      duration: entry.duration,
      startTime: entry.startTime,
      timestamp: new Date().toISOString()
    };

    if (entry.entryType === 'resource') {
      metric.size = entry.transferSize;
      metric.decodedSize = entry.decodedBodySize;
      metric.duration = entry.duration;
      this.resourceTimings.push(metric);
    }

    this.metrics.set(`${entry.entryType}_${entry.name}`, metric);
  }

  /**
   * Record navigation timing
   */
  _recordNavigationTiming() {
    const timing = window.performance.timing;
    const navigation = window.performance.navigation;

    this.navigationTiming = {
      dns: timing.domainLookupEnd - timing.domainLookupStart,
      tcp: timing.connectEnd - timing.connectStart,
      ttfb: timing.responseStart - timing.requestStart,
      download: timing.responseEnd - timing.responseStart,
      domInteractive: timing.domInteractive - timing.navigationStart,
      domComplete: timing.domComplete - timing.navigationStart,
      loadComplete: timing.loadEventEnd - timing.navigationStart,
      redirectTime: timing.redirectEnd - timing.redirectStart,
      type: navigation.type
    };
  }

  /**
   * Get Core Web Vitals
   */
  getCoreWebVitals() {
    const vitals = {
      lcp: null, // Largest Contentful Paint
      fid: null, // First Input Delay
      cls: null  // Cumulative Layout Shift
    };

    if (typeof window === 'undefined') return vitals;

    // LCP
    if ('PerformanceObserver' in window) {
      try {
        const lcpObserver = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const lastEntry = entries[entries.length - 1];
          vitals.lcp = lastEntry.renderTime || lastEntry.loadTime;
        });
        lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });
      } catch (e) {
        console.warn('LCP observer error:', e);
      }
    }

    return vitals;
  }

  /**
   * Set up caching strategy
   */
  setCacheStrategy(key, options = {}) {
    const strategy = {
      ttl: options.ttl || 3600000, // 1 hour default
      maxSize: options.maxSize || 10485760, // 10MB default
      type: options.type || 'memory', // memory, localStorage, sessionStorage
      compress: options.compress || false,
      validate: options.validate || null
    };

    this.cacheConfig.set(key, strategy);
    return strategy;
  }

  /**
   * Cache data with strategy
   */
  cacheData(key, data, options = {}) {
    const strategy = this.cacheConfig.get(key) || this.setCacheStrategy(key, options);

    const cacheEntry = {
      data,
      timestamp: Date.now(),
      ttl: strategy.ttl,
      expiresAt: Date.now() + strategy.ttl,
      size: this._estimateSize(data)
    };

    // Check size limits
    if (cacheEntry.size > strategy.maxSize) {
      console.warn(`Cache entry for ${key} exceeds max size`);
      return false;
    }

    // Store in appropriate storage
    if (strategy.type === 'memory') {
      this.cache.set(key, cacheEntry);
    } else if (strategy.type === 'localStorage' && typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(`cache_${key}`, JSON.stringify(cacheEntry));
      } catch (e) {
        console.warn('localStorage cache failed:', e);
        this.cache.set(key, cacheEntry);
      }
    } else if (strategy.type === 'sessionStorage' && typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(`cache_${key}`, JSON.stringify(cacheEntry));
      } catch (e) {
        console.warn('sessionStorage cache failed:', e);
        this.cache.set(key, cacheEntry);
      }
    }

    return true;
  }

  /**
   * Get cached data
   */
  getCachedData(key) {
    let cacheEntry = this.cache.get(key);

    // Try to get from storage if not in memory
    if (!cacheEntry && typeof window !== 'undefined') {
      const strategy = this.cacheConfig.get(key);
      if (strategy && strategy.type !== 'memory') {
        const storageKey = `cache_${key}`;
        const stored = strategy.type === 'localStorage'
          ? window.localStorage.getItem(storageKey)
          : window.sessionStorage.getItem(storageKey);

        if (stored) {
          try {
            cacheEntry = JSON.parse(stored);
          } catch (e) {
            console.warn('Failed to parse cached data:', e);
          }
        }
      }
    }

    if (!cacheEntry) {
      return null;
    }

    // Check if expired
    if (Date.now() > cacheEntry.expiresAt) {
      this.clearCache(key);
      return null;
    }

    // Validate if validator provided
    const strategy = this.cacheConfig.get(key);
    if (strategy && strategy.validate && !strategy.validate(cacheEntry.data)) {
      this.clearCache(key);
      return null;
    }

    return cacheEntry.data;
  }

  /**
   * Clear cache entry
   */
  clearCache(key) {
    this.cache.delete(key);

    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(`cache_${key}`);
        window.sessionStorage.removeItem(`cache_${key}`);
      } catch (e) {
        console.warn('Failed to clear storage cache:', e);
      }
    }
  }

  /**
   * Clear all cache
   */
  clearAllCache() {
    this.cache.clear();

    if (typeof window !== 'undefined') {
      try {
        const keys = Object.keys(window.localStorage);
        keys.forEach(key => {
          if (key.startsWith('cache_')) {
            window.localStorage.removeItem(key);
          }
        });

        const sessionKeys = Object.keys(window.sessionStorage);
        sessionKeys.forEach(key => {
          if (key.startsWith('cache_')) {
            window.sessionStorage.removeItem(key);
          }
        });
      } catch (e) {
        console.warn('Failed to clear all storage cache:', e);
      }
    }
  }

  /**
   * Estimate data size in bytes
   */
  _estimateSize(data) {
    const json = JSON.stringify(data);
    return new Blob([json]).size;
  }

  /**
   * Get performance report
   */
  getPerformanceReport() {
    const report = {
      navigationTiming: this.navigationTiming,
      resourceTimings: this.resourceTimings,
      coreWebVitals: this.getCoreWebVitals(),
      cacheStats: this._getCacheStats(),
      recommendations: this._generateRecommendations()
    };

    return report;
  }

  /**
   * Get cache statistics
   */
  _getCacheStats() {
    let totalSize = 0;
    let entryCount = 0;
    let expiredCount = 0;

    this.cache.forEach((entry) => {
      totalSize += entry.size;
      entryCount++;
      if (Date.now() > entry.expiresAt) {
        expiredCount++;
      }
    });

    return {
      totalSize,
      entryCount,
      expiredCount,
      hitRate: this._calculateCacheHitRate()
    };
  }

  /**
   * Calculate cache hit rate
   */
  _calculateCacheHitRate() {
    // This would be tracked during actual cache operations
    return 0;
  }

  /**
   * Generate performance recommendations
   */
  _generateRecommendations() {
    const recommendations = [];
    const timing = this.navigationTiming;

    if (!timing) return recommendations;

    if (timing.dns > 100) {
      recommendations.push({
        issue: 'High DNS lookup time',
        suggestion: 'Consider using a faster DNS provider or CDN'
      });
    }

    if (timing.ttfb > 600) {
      recommendations.push({
        issue: 'High Time to First Byte',
        suggestion: 'Optimize server response time or use caching'
      });
    }

    if (timing.download > 1000) {
      recommendations.push({
        issue: 'Slow resource download',
        suggestion: 'Compress resources or use a CDN'
      });
    }

    if (timing.domComplete > 3000) {
      recommendations.push({
        issue: 'Slow DOM processing',
        suggestion: 'Optimize JavaScript and reduce DOM complexity'
      });
    }

    // Check resource timings
    const largeResources = this.resourceTimings.filter(r => r.size > 1000000);
    if (largeResources.length > 0) {
      recommendations.push({
        issue: `${largeResources.length} large resources detected`,
        suggestion: 'Compress or split large resources'
      });
    }

    return recommendations;
  }

  /**
   * Measure function execution time
   */
  measureFunction(fn, label = 'Function') {
    const start = performance.now();
    const result = fn();
    const duration = performance.now() - start;

    this.metrics.set(`function_${label}`, {
      name: label,
      type: 'function',
      duration,
      timestamp: new Date().toISOString()
    });

    return { result, duration };
  }

  /**
   * Measure async function execution time
   */
  async measureAsyncFunction(fn, label = 'Async Function') {
    const start = performance.now();
    const result = await fn();
    const duration = performance.now() - start;

    this.metrics.set(`async_function_${label}`, {
      name: label,
      type: 'async_function',
      duration,
      timestamp: new Date().toISOString()
    });

    return { result, duration };
  }

  /**
   * Get all metrics
   */
  getMetrics() {
    return Array.from(this.metrics.values());
  }

  /**
   * Clear all metrics
   */
  clearMetrics() {
    this.metrics.clear();
    this.resourceTimings = [];
  }

  /**
   * Cleanup
   */
  destroy() {
    if (this.performanceObserver) {
      this.performanceObserver.disconnect();
    }
    this.clearMetrics();
    this.clearAllCache();
  }
}

export default new PerformanceService();
