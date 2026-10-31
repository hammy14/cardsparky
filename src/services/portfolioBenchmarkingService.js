/**
 * Portfolio Performance Benchmarking Service
 * Compares portfolio performance against market benchmarks
 * Task 1257
 */

class PortfolioBenchmarkingService {
  constructor() {
    this.benchmarks = new Map();
    this.portfolioPerformance = new Map();
  }

  /**
   * Create market benchmark
   */
  createBenchmark(benchmarkName, sport, category) {
    const benchmark = {
      id: `bench_${benchmarkName}_${Date.now()}`,
      benchmarkName,
      sport,
      category,
      startValue: 0,
      currentValue: 0,
      totalReturn: 0,
      percentReturn: 0,
      annualizedReturn: 0,
      volatility: 0,
      sharpeRatio: 0,
      maxDrawdown: 0,
      createdAt: new Date(),
      lastUpdated: new Date(),
      priceHistory: [],
    };

    this.benchmarks.set(benchmark.id, benchmark);
    return benchmark;
  }

  /**
   * Update benchmark value
   */
  updateBenchmark(benchmarkId, newValue) {
    const benchmark = this.benchmarks.get(benchmarkId);
    if (!benchmark) return null;

    if (benchmark.startValue === 0) {
      benchmark.startValue = newValue;
    }

    benchmark.currentValue = newValue;
    benchmark.totalReturn = newValue - benchmark.startValue;
    benchmark.percentReturn = (benchmark.totalReturn / benchmark.startValue) * 100;
    benchmark.lastUpdated = new Date();

    // Record price history
    benchmark.priceHistory.push({
      value: newValue,
      timestamp: new Date(),
    });

    // Keep only last 365 days
    if (benchmark.priceHistory.length > 365) {
      benchmark.priceHistory.shift();
    }

    // Calculate metrics
    this.calculateBenchmarkMetrics(benchmark);

    return benchmark;
  }

  /**
   * Calculate benchmark metrics
   */
  calculateBenchmarkMetrics(benchmark) {
    if (benchmark.priceHistory.length < 2) return;

    const values = benchmark.priceHistory.map(h => h.value);
    const returns = [];

    for (let i = 1; i < values.length; i++) {
      returns.push((values[i] - values[i - 1]) / values[i - 1]);
    }

    // Calculate volatility
    const avgReturn = returns.reduce((a, b) => a + b, 0) / returns.length;
    const variance = returns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) / returns.length;
    benchmark.volatility = Math.sqrt(variance);

    // Calculate annualized return
    const daysHeld = benchmark.priceHistory.length;
    benchmark.annualizedReturn = Math.pow(1 + benchmark.percentReturn / 100, 365 / daysHeld) - 1;

    // Calculate Sharpe Ratio (assuming 2% risk-free rate)
    const riskFreeRate = 0.02;
    benchmark.sharpeRatio = (benchmark.annualizedReturn - riskFreeRate) / benchmark.volatility;

    // Calculate max drawdown
    benchmark.maxDrawdown = this.calculateMaxDrawdown(values);
  }

  /**
   * Calculate maximum drawdown
   */
  calculateMaxDrawdown(values) {
    let maxDrawdown = 0;
    let peak = values[0];

    for (let i = 1; i < values.length; i++) {
      if (values[i] > peak) {
        peak = values[i];
      }
      const drawdown = (peak - values[i]) / peak;
      if (drawdown > maxDrawdown) {
        maxDrawdown = drawdown;
      }
    }

    return maxDrawdown;
  }

  /**
   * Record portfolio performance
   */
  recordPortfolioPerformance(portfolioId, portfolioValue, benchmarkId) {
    const benchmark = this.benchmarks.get(benchmarkId);
    if (!benchmark) return null;

    const performance = {
      id: `perf_${portfolioId}_${Date.now()}`,
      portfolioId,
      portfolioValue,
      benchmarkId,
      benchmarkValue: benchmark.currentValue,
      outperformance: portfolioValue - benchmark.currentValue,
      outperformancePercent: ((portfolioValue - benchmark.currentValue) / benchmark.currentValue) * 100,
      recordedAt: new Date(),
    };

    if (!this.portfolioPerformance.has(portfolioId)) {
      this.portfolioPerformance.set(portfolioId, []);
    }

    this.portfolioPerformance.get(portfolioId).push(performance);

    // Keep only last 365 records
    const records = this.portfolioPerformance.get(portfolioId);
    if (records.length > 365) {
      records.shift();
    }

    return performance;
  }

  /**
   * Get benchmark by ID
   */
  getBenchmark(benchmarkId) {
    return this.benchmarks.get(benchmarkId);
  }

  /**
   * Get all benchmarks
   */
  getAllBenchmarks() {
    return Array.from(this.benchmarks.values());
  }

  /**
   * Get benchmarks by sport
   */
  getBenchmarksBySport(sport) {
    return Array.from(this.benchmarks.values()).filter(b => b.sport === sport);
  }

  /**
   * Compare portfolio to benchmark
   */
  comparePortfolioToBenchmark(portfolioId, benchmarkId) {
    const benchmark = this.benchmarks.get(benchmarkId);
    const performances = this.portfolioPerformance.get(portfolioId) || [];

    if (performances.length === 0 || !benchmark) return null;

    const latestPerformance = performances[performances.length - 1];

    return {
      portfolioId,
      benchmarkId,
      benchmarkName: benchmark.benchmarkName,
      portfolioValue: latestPerformance.portfolioValue,
      benchmarkValue: latestPerformance.benchmarkValue,
      outperformance: latestPerformance.outperformance,
      outperformancePercent: latestPerformance.outperformancePercent,
      benchmarkReturn: benchmark.percentReturn,
      benchmarkVolatility: benchmark.volatility,
      benchmarkSharpeRatio: benchmark.sharpeRatio,
      comparisonDate: latestPerformance.recordedAt,
    };
  }

  /**
   * Get portfolio performance history
   */
  getPortfolioPerformanceHistory(portfolioId, days = 30) {
    const performances = this.portfolioPerformance.get(portfolioId) || [];
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    return performances
      .filter(p => p.recordedAt >= cutoffDate)
      .map(p => ({
        date: p.recordedAt.toISOString().split('T')[0],
        portfolioValue: p.portfolioValue,
        benchmarkValue: p.benchmarkValue,
        outperformance: p.outperformance,
        outperformancePercent: p.outperformancePercent,
      }));
  }

  /**
   * Calculate portfolio metrics
   */
  calculatePortfolioMetrics(portfolioId) {
    const performances = this.portfolioPerformance.get(portfolioId) || [];
    if (performances.length < 2) return null;

    const values = performances.map(p => p.portfolioValue);
    const returns = [];

    for (let i = 1; i < values.length; i++) {
      returns.push((values[i] - values[i - 1]) / values[i - 1]);
    }

    const avgReturn = returns.reduce((a, b) => a + b, 0) / returns.length;
    const variance = returns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) / returns.length;
    const volatility = Math.sqrt(variance);

    const startValue = values[0];
    const endValue = values[values.length - 1];
    const totalReturn = ((endValue - startValue) / startValue) * 100;

    const daysHeld = performances.length;
    const annualizedReturn = Math.pow(1 + totalReturn / 100, 365 / daysHeld) - 1;

    const riskFreeRate = 0.02;
    const sharpeRatio = (annualizedReturn - riskFreeRate) / volatility;

    const maxDrawdown = this.calculateMaxDrawdown(values);

    return {
      portfolioId,
      startValue,
      endValue,
      totalReturn,
      annualizedReturn: annualizedReturn * 100,
      volatility: volatility * 100,
      sharpeRatio,
      maxDrawdown: maxDrawdown * 100,
      daysHeld,
    };
  }

  /**
   * Compare multiple portfolios
   */
  comparePortfolios(portfolioIds, benchmarkId) {
    return portfolioIds
      .map(id => this.comparePortfolioToBenchmark(id, benchmarkId))
      .filter(comp => comp !== null);
  }

  /**
   * Get benchmark statistics
   */
  getBenchmarkStats(benchmarkId) {
    const benchmark = this.benchmarks.get(benchmarkId);
    if (!benchmark) return null;

    return {
      benchmarkId,
      benchmarkName: benchmark.benchmarkName,
      sport: benchmark.sport,
      category: benchmark.category,
      startValue: benchmark.startValue,
      currentValue: benchmark.currentValue,
      totalReturn: benchmark.totalReturn,
      percentReturn: benchmark.percentReturn,
      annualizedReturn: benchmark.annualizedReturn * 100,
      volatility: benchmark.volatility * 100,
      sharpeRatio: benchmark.sharpeRatio,
      maxDrawdown: benchmark.maxDrawdown * 100,
      lastUpdated: benchmark.lastUpdated,
    };
  }

  /**
   * Get benchmark comparison
   */
  getBenchmarkComparison(benchmarkIds) {
    return benchmarkIds
      .map(id => this.getBenchmarkStats(id))
      .filter(stats => stats !== null);
  }

  /**
   * Export benchmarking data
   */
  exportBenchmarkingData(portfolioId, benchmarkId) {
    return {
      exportedAt: new Date(),
      comparison: this.comparePortfolioToBenchmark(portfolioId, benchmarkId),
      portfolioMetrics: this.calculatePortfolioMetrics(portfolioId),
      benchmarkStats: this.getBenchmarkStats(benchmarkId),
      performanceHistory: this.getPortfolioPerformanceHistory(portfolioId, 365),
    };
  }

  /**
   * Get performance ranking
   */
  getPerformanceRanking(benchmarkId, limit = 10) {
    const performances = Array.from(this.portfolioPerformance.values()).flat();
    const filtered = performances.filter(p => p.benchmarkId === benchmarkId);

    const grouped = {};
    filtered.forEach(p => {
      if (!grouped[p.portfolioId]) {
        grouped[p.portfolioId] = [];
      }
      grouped[p.portfolioId].push(p);
    });

    return Object.entries(grouped)
      .map(([portfolioId, perfs]) => {
        const latest = perfs[perfs.length - 1];
        return {
          portfolioId,
          outperformancePercent: latest.outperformancePercent,
          portfolioValue: latest.portfolioValue,
          benchmarkValue: latest.benchmarkValue,
        };
      })
      .sort((a, b) => b.outperformancePercent - a.outperformancePercent)
      .slice(0, limit);
  }
}

export default new PortfolioBenchmarkingService();
