/**
 * Performance Monitoring Utility
 * Task 1654: Performance Optimization & Monitoring
 * Tracks and reports performance metrics across the application
 */

class PerformanceMonitor {
  constructor() {
    this.metrics = {};
    this.thresholds = {
      pageLoad: 3000,      // 3 seconds
      apiCall: 1000,       // 1 second
      componentRender: 500, // 500ms
      interaction: 100,    // 100ms
    };
  }

  /**
   * Mark the start of a performance measurement
   */
  mark(name) {
    if (typeof performance !== 'undefined' && performance.mark) {
      performance.mark(`${name}-start`);
    }
  }

  /**
   * Measure performance between two marks
   */
  measure(name, startMark, endMark) {
    if (typeof performance !== 'undefined' && performance.measure) {
      try {
        performance.measure(name, `${startMark}-start`, `${endMark}-end`);
        const measure = performance.getEntriesByName(name)[0];
        
        if (measure) {
          this.recordMetric(name, measure.duration);
          this.checkThreshold(name, measure.duration);
          return measure.duration;
        }
      } catch (e) {
        console.warn('Performance measurement failed:', e);
      }
    }
    return null;
  }

  /**
   * Record a metric value
   */
  recordMetric(name, value) {
    if (!this.metrics[name]) {
      this.metrics[name] = [];
    }
    this.metrics[name].push({
      value,
      timestamp: Date.now(),
    });

    // Keep only last 100 measurements per metric
    if (this.metrics[name].length > 100) {
      this.metrics[name].shift();
    }
  }

  /**
   * Check if metric exceeds threshold
   */
  checkThreshold(name, value) {
    const threshold = this.getThreshold(name);
    if (threshold && value > threshold) {
      console.warn(`⚠️ Performance Warning: ${name} took ${value.toFixed(2)}ms (threshold: ${threshold}ms)`);
      this.reportSlowMetric(name, value, threshold);
    }
  }

  /**
   * Get threshold for a metric
   */
  getThreshold(name) {
    if (name.includes('pageLoad')) return this.thresholds.pageLoad;
    if (name.includes('api')) return this.thresholds.apiCall;
    if (name.includes('render')) return this.thresholds.componentRender;
    if (name.includes('click') || name.includes('interaction')) return this.thresholds.interaction;
    return null;
  }

  /**
   * Report slow metric
   */
  reportSlowMetric(name, value, threshold) {
    if (typeof window !== 'undefined' && window.console) {
      console.table({
        metric: name,
        duration: `${value.toFixed(2)}ms`,
        threshold: `${threshold}ms`,
        status: value > threshold ? '❌ SLOW' : '✅ OK',
      });
    }
  }

  /**
   * Get average metric value
   */
  getAverageMetric(name) {
    if (!this.metrics[name] || this.metrics[name].length === 0) {
      return null;
    }
    const sum = this.metrics[name].reduce((acc, m) => acc + m.value, 0);
    return sum / this.metrics[name].length;
  }

  /**
   * Get all metrics summary
   */
  getSummary() {
    const summary = {};
    for (const [name, values] of Object.entries(this.metrics)) {
      if (values.length > 0) {
        const avg = values.reduce((acc, m) => acc + m.value, 0) / values.length;
        const max = Math.max(...values.map(m => m.value));
        const min = Math.min(...values.map(m => m.value));
        summary[name] = {
          count: values.length,
          average: avg.toFixed(2),
          max: max.toFixed(2),
          min: min.toFixed(2),
        };
      }
    }
    return summary;
  }

  /**
   * Log performance summary
   */
  logSummary() {
    const summary = this.getSummary();
    console.group('📊 Performance Summary');
    console.table(summary);
    console.groupEnd();
  }

  /**
   * Clear all metrics
   */
  clear() {
    this.metrics = {};
  }

  /**
   * Track API call performance
   */
  trackApiCall(endpoint, duration) {
    this.recordMetric(`api-${endpoint}`, duration);
  }

  /**
   * Track component render performance
   */
  trackComponentRender(componentName, duration) {
    this.recordMetric(`render-${componentName}`, duration);
  }

  /**
   * Track page load performance
   */
  trackPageLoad(pageName, duration) {
    this.recordMetric(`pageLoad-${pageName}`, duration);
  }
}

// Export singleton instance
export const performanceMonitor = new PerformanceMonitor();

// Auto-log summary on page unload
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    performanceMonitor.logSummary();
  });
}

export default performanceMonitor;
