/**
 * Player/Character Market Index Service
 * Tracks market indexes for individual players and characters
 * Task 1253
 */

class PlayerMarketIndexService {
  constructor() {
    this.indexes = new Map();
    this.historicalData = new Map();
  }

  /**
   * Create a new player market index
   */
  createPlayerIndex(playerId, playerName, sport, position, team) {
    const index = {
      id: `idx_${playerId}_${Date.now()}`,
      playerId,
      playerName,
      sport,
      position,
      team,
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
    };

    this.indexes.set(index.id, index);
    return index;
  }

  /**
   * Update player index with new card data
   */
  updatePlayerIndex(indexId, cardData) {
    const index = this.indexes.get(indexId);
    if (!index) return null;

    // Add card to index
    if (!index.cards.find(c => c.id === cardData.id)) {
      index.cards.push(cardData);
    }

    // Calculate new average price
    const totalValue = index.cards.reduce((sum, card) => sum + (card.price || 0), 0);
    const newPrice = totalValue / index.cards.length;
    const priceChange = newPrice - index.currentPrice;
    const percentChange = index.currentPrice > 0 ? (priceChange / index.currentPrice) * 100 : 0;

    // Update index
    index.currentPrice = newPrice;
    index.priceChange = priceChange;
    index.percentChange = percentChange;
    index.volume = index.cards.length;
    index.marketCap = totalValue;
    index.trend = this.calculateTrend(percentChange);
    index.lastUpdated = new Date();

    // Store historical data
    this.recordHistoricalData(indexId, newPrice);

    return index;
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
  recordHistoricalData(indexId, price) {
    if (!this.historicalData.has(indexId)) {
      this.historicalData.set(indexId, []);
    }

    const history = this.historicalData.get(indexId);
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
   * Get player index by ID
   */
  getPlayerIndex(indexId) {
    return this.indexes.get(indexId);
  }

  /**
   * Get all indexes for a sport
   */
  getIndexesBySport(sport) {
    return Array.from(this.indexes.values()).filter(idx => idx.sport === sport);
  }

  /**
   * Get top performers
   */
  getTopPerformers(sport, limit = 10) {
    return this.getIndexesBySport(sport)
      .sort((a, b) => b.percentChange - a.percentChange)
      .slice(0, limit);
  }

  /**
   * Get bottom performers
   */
  getBottomPerformers(sport, limit = 10) {
    return this.getIndexesBySport(sport)
      .sort((a, b) => a.percentChange - b.percentChange)
      .slice(0, limit);
  }

  /**
   * Calculate performance metrics
   */
  calculatePerformanceMetrics(indexId, days = 30) {
    const history = this.historicalData.get(indexId) || [];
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
  getPriceHistory(indexId, days = 30) {
    const history = this.historicalData.get(indexId) || [];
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
   * Compare multiple players
   */
  comparePlayerIndexes(indexIds) {
    return indexIds
      .map(id => this.indexes.get(id))
      .filter(idx => idx !== undefined)
      .map(idx => ({
        id: idx.id,
        playerName: idx.playerName,
        currentPrice: idx.currentPrice,
        percentChange: idx.percentChange,
        trend: idx.trend,
        volume: idx.volume,
      }));
  }

  /**
   * Get market statistics
   */
  getMarketStats(sport) {
    const indexes = this.getIndexesBySport(sport);
    if (indexes.length === 0) return null;

    const prices = indexes.map(idx => idx.currentPrice);
    const changes = indexes.map(idx => idx.percentChange);

    return {
      totalIndexes: indexes.length,
      avgPrice: prices.reduce((a, b) => a + b, 0) / prices.length,
      medianPrice: this.getMedian(prices),
      maxPrice: Math.max(...prices),
      minPrice: Math.min(...prices),
      avgChange: changes.reduce((a, b) => a + b, 0) / changes.length,
      gainers: indexes.filter(idx => idx.percentChange > 0).length,
      losers: indexes.filter(idx => idx.percentChange < 0).length,
      totalVolume: indexes.reduce((sum, idx) => sum + idx.volume, 0),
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
   * Export index data
   */
  exportIndexData(indexId) {
    const index = this.indexes.get(indexId);
    if (!index) return null;

    return {
      ...index,
      history: this.getPriceHistory(indexId, 365),
      performance: this.calculatePerformanceMetrics(indexId, 365),
    };
  }
}

export default new PlayerMarketIndexService();
