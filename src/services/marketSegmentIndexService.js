/**
 * Market Segment Index Service
 * Tracks market indexes for different card segments
 * Task 1254
 */

class MarketSegmentIndexService {
  constructor() {
    this.segments = new Map();
    this.historicalData = new Map();
  }

  /**
   * Create a new market segment index
   */
  createSegmentIndex(segmentName, category, subcategory) {
    const index = {
      id: `seg_${segmentName}_${Date.now()}`,
      segmentName,
      category,
      subcategory,
      currentPrice: 0,
      priceChange: 0,
      percentChange: 0,
      volume: 0,
      marketCap: 0,
      trend: 'stable',
      lastUpdated: new Date(),
      createdAt: new Date(),
      cards: [],
      performance: {
        dayChange: 0,
        weekChange: 0,
        monthChange: 0,
        yearChange: 0,
      },
      composition: {
        byGrade: {},
        byYear: {},
        byPlayer: {},
      },
    };

    this.segments.set(index.id, index);
    return index;
  }

  /**
   * Update segment index with card data
   */
  updateSegmentIndex(segmentId, cardData) {
    const segment = this.segments.get(segmentId);
    if (!segment) return null;

    // Add card to segment
    if (!segment.cards.find(c => c.id === cardData.id)) {
      segment.cards.push(cardData);
    }

    // Calculate new average price
    const totalValue = segment.cards.reduce((sum, card) => sum + (card.price || 0), 0);
    const newPrice = totalValue / segment.cards.length;
    const priceChange = newPrice - segment.currentPrice;
    const percentChange = segment.currentPrice > 0 ? (priceChange / segment.currentPrice) * 100 : 0;

    // Update segment
    segment.currentPrice = newPrice;
    segment.priceChange = priceChange;
    segment.percentChange = percentChange;
    segment.volume = segment.cards.length;
    segment.marketCap = totalValue;
    segment.trend = this.calculateTrend(percentChange);
    segment.lastUpdated = new Date();

    // Update composition
    this.updateComposition(segment);

    // Store historical data
    this.recordHistoricalData(segmentId, newPrice);

    return segment;
  }

  /**
   * Update segment composition breakdown
   */
  updateComposition(segment) {
    segment.composition = {
      byGrade: this.groupByGrade(segment.cards),
      byYear: this.groupByYear(segment.cards),
      byPlayer: this.groupByPlayer(segment.cards),
    };
  }

  /**
   * Group cards by grade
   */
  groupByGrade(cards) {
    const grouped = {};
    cards.forEach(card => {
      const grade = card.grade || 'ungraded';
      if (!grouped[grade]) {
        grouped[grade] = { count: 0, totalValue: 0 };
      }
      grouped[grade].count++;
      grouped[grade].totalValue += card.price || 0;
    });
    return grouped;
  }

  /**
   * Group cards by year
   */
  groupByYear(cards) {
    const grouped = {};
    cards.forEach(card => {
      const year = card.year || 'unknown';
      if (!grouped[year]) {
        grouped[year] = { count: 0, totalValue: 0 };
      }
      grouped[year].count++;
      grouped[year].totalValue += card.price || 0;
    });
    return grouped;
  }

  /**
   * Group cards by player
   */
  groupByPlayer(cards) {
    const grouped = {};
    cards.forEach(card => {
      const player = card.player || 'unknown';
      if (!grouped[player]) {
        grouped[player] = { count: 0, totalValue: 0 };
      }
      grouped[player].count++;
      grouped[player].totalValue += card.price || 0;
    });
    return grouped;
  }

  /**
   * Calculate trend based on price change
   */
  calculateTrend(percentChange) {
    if (percentChange > 5) return 'strong_up';
    if (percentChange > 0) return 'up';
    if (percentChange < -5) return 'strong_down';
    if (percentChange < 0) return 'down';
    return 'stable';
  }

  /**
   * Record historical price data
   */
  recordHistoricalData(segmentId, price) {
    if (!this.historicalData.has(segmentId)) {
      this.historicalData.set(segmentId, []);
    }

    const history = this.historicalData.get(segmentId);
    history.push({
      price,
      timestamp: new Date(),
    });

    // Keep only last 365 days
    if (history.length > 365) {
      history.shift();
    }
  }

  /**
   * Get segment index by ID
   */
  getSegmentIndex(segmentId) {
    return this.segments.get(segmentId);
  }

  /**
   * Get all segments by category
   */
  getSegmentsByCategory(category) {
    return Array.from(this.segments.values()).filter(seg => seg.category === category);
  }

  /**
   * Get top performing segments
   */
  getTopSegments(limit = 10) {
    return Array.from(this.segments.values())
      .sort((a, b) => b.percentChange - a.percentChange)
      .slice(0, limit);
  }

  /**
   * Get bottom performing segments
   */
  getBottomSegments(limit = 10) {
    return Array.from(this.segments.values())
      .sort((a, b) => a.percentChange - b.percentChange)
      .slice(0, limit);
  }

  /**
   * Calculate segment performance metrics
   */
  calculatePerformanceMetrics(segmentId, days = 30) {
    const history = this.historicalData.get(segmentId) || [];
    if (history.length === 0) return null;

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const relevantData = history.filter(h => h.timestamp >= cutoffDate);
    if (relevantData.length === 0) return null;

    const startPrice = relevantData[0].price;
    const endPrice = relevantData[relevantData.length - 1].price;
    const change = endPrice - startPrice;
    const percentChange = (change / startPrice) * 100;

    const prices = relevantData.map(h => h.price);
    const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length;
    const maxPrice = Math.max(...prices);
    const minPrice = Math.min(...prices);

    return {
      startPrice,
      endPrice,
      change,
      percentChange,
      avgPrice,
      maxPrice,
      minPrice,
      volatility: this.calculateVolatility(prices),
    };
  }

  /**
   * Calculate price volatility
   */
  calculateVolatility(prices) {
    if (prices.length < 2) return 0;

    const mean = prices.reduce((a, b) => a + b, 0) / prices.length;
    const variance = prices.reduce((sum, price) => sum + Math.pow(price - mean, 2), 0) / prices.length;
    return Math.sqrt(variance);
  }

  /**
   * Get price history for chart
   */
  getPriceHistory(segmentId, days = 30) {
    const history = this.historicalData.get(segmentId) || [];
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    return history
      .filter(h => h.timestamp >= cutoffDate)
      .map(h => ({
        date: h.timestamp.toISOString().split('T')[0],
        price: h.price,
      }));
  }

  /**
   * Compare multiple segments
   */
  compareSegments(segmentIds) {
    return segmentIds
      .map(id => this.segments.get(id))
      .filter(seg => seg !== undefined)
      .map(seg => ({
        id: seg.id,
        segmentName: seg.segmentName,
        currentPrice: seg.currentPrice,
        percentChange: seg.percentChange,
        trend: seg.trend,
        volume: seg.volume,
      }));
  }

  /**
   * Get market statistics by category
   */
  getMarketStatsByCategory(category) {
    const segments = this.getSegmentsByCategory(category);
    if (segments.length === 0) return null;

    const prices = segments.map(seg => seg.currentPrice);
    const changes = segments.map(seg => seg.percentChange);

    return {
      totalSegments: segments.length,
      avgPrice: prices.reduce((a, b) => a + b, 0) / prices.length,
      medianPrice: this.getMedian(prices),
      maxPrice: Math.max(...prices),
      minPrice: Math.min(...prices),
      avgChange: changes.reduce((a, b) => a + b, 0) / changes.length,
      gainers: segments.filter(seg => seg.percentChange > 0).length,
      losers: segments.filter(seg => seg.percentChange < 0).length,
      totalVolume: segments.reduce((sum, seg) => sum + seg.volume, 0),
    };
  }

  /**
   * Get median value
   */
  getMedian(values) {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  }

  /**
   * Export segment data
   */
  exportSegmentData(segmentId) {
    const segment = this.segments.get(segmentId);
    if (!segment) return null;

    return {
      ...segment,
      history: this.getPriceHistory(segmentId, 365),
      performance: this.calculatePerformanceMetrics(segmentId, 365),
    };
  }

  /**
   * Get segment composition analysis
   */
  getCompositionAnalysis(segmentId) {
    const segment = this.segments.get(segmentId);
    if (!segment) return null;

    return {
      segmentName: segment.segmentName,
      totalCards: segment.cards.length,
      totalValue: segment.marketCap,
      byGrade: this.analyzeComposition(segment.composition.byGrade),
      byYear: this.analyzeComposition(segment.composition.byYear),
      byPlayer: this.analyzeComposition(segment.composition.byPlayer),
    };
  }

  /**
   * Analyze composition breakdown
   */
  analyzeComposition(composition) {
    return Object.entries(composition).map(([key, value]) => ({
      name: key,
      count: value.count,
      totalValue: value.totalValue,
      avgValue: value.totalValue / value.count,
      percentage: 0, // Will be calculated by caller
    }));
  }
}

export default new MarketSegmentIndexService();
