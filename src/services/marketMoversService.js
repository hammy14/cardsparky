/**
 * Market Movers Dashboard Service
 * Tracks and displays top market movers
 * Task 1256
 */

class MarketMoversService {
  constructor() {
    this.movers = new Map();
    this.snapshots = [];
  }

  /**
   * Record market mover
   */
  recordMover(cardId, cardName, currentPrice, previousPrice, volume, sport) {
    const priceChange = currentPrice - previousPrice;
    const percentChange = previousPrice > 0 ? (priceChange / previousPrice) * 100 : 0;

    const mover = {
      id: `mover_${cardId}_${Date.now()}`,
      cardId,
      cardName,
      currentPrice,
      previousPrice,
      priceChange,
      percentChange,
      volume,
      sport,
      trend: this.calculateTrend(percentChange),
      recordedAt: new Date(),
      momentum: this.calculateMomentum(percentChange, volume),
    };

    this.movers.set(mover.id, mover);
    return mover;
  }

  /**
   * Calculate trend
   */
  calculateTrend(percentChange) {
    if (percentChange > 10) return 'strong_up';
    if (percentChange > 0) return 'up';
    if (percentChange < -10) return 'strong_down';
    if (percentChange < 0) return 'down';
    return 'stable';
  }

  /**
   * Calculate momentum score
   */
  calculateMomentum(percentChange, volume) {
    return Math.abs(percentChange) * Math.log(volume + 1);
  }

  /**
   * Get top gainers
   */
  getTopGainers(limit = 10, sport = null) {
    let movers = Array.from(this.movers.values());

    if (sport) {
      movers = movers.filter(m => m.sport === sport);
    }

    return movers
      .filter(m => m.percentChange > 0)
      .sort((a, b) => b.percentChange - a.percentChange)
      .slice(0, limit)
      .map(m => this.formatMover(m));
  }

  /**
   * Get top losers
   */
  getTopLosers(limit = 10, sport = null) {
    let movers = Array.from(this.movers.values());

    if (sport) {
      movers = movers.filter(m => m.sport === sport);
    }

    return movers
      .filter(m => m.percentChange < 0)
      .sort((a, b) => a.percentChange - b.percentChange)
      .slice(0, limit)
      .map(m => this.formatMover(m));
  }

  /**
   * Get most active by volume
   */
  getMostActive(limit = 10, sport = null) {
    let movers = Array.from(this.movers.values());

    if (sport) {
      movers = movers.filter(m => m.sport === sport);
    }

    return movers
      .sort((a, b) => b.volume - a.volume)
      .slice(0, limit)
      .map(m => this.formatMover(m));
  }

  /**
   * Get highest momentum
   */
  getHighestMomentum(limit = 10, sport = null) {
    let movers = Array.from(this.movers.values());

    if (sport) {
      movers = movers.filter(m => m.sport === sport);
    }

    return movers
      .sort((a, b) => b.momentum - a.momentum)
      .slice(0, limit)
      .map(m => this.formatMover(m));
  }

  /**
   * Format mover for display
   */
  formatMover(mover) {
    return {
      id: mover.id,
      cardId: mover.cardId,
      cardName: mover.cardName,
      currentPrice: mover.currentPrice.toFixed(2),
      previousPrice: mover.previousPrice.toFixed(2),
      priceChange: mover.priceChange.toFixed(2),
      percentChange: mover.percentChange.toFixed(2),
      volume: mover.volume,
      sport: mover.sport,
      trend: mover.trend,
      momentum: mover.momentum.toFixed(2),
      recordedAt: mover.recordedAt,
    };
  }

  /**
   * Get market mover by ID
   */
  getMover(moverId) {
    const mover = this.movers.get(moverId);
    return mover ? this.formatMover(mover) : null;
  }

  /**
   * Get movers by sport
   */
  getMoversBySport(sport) {
    return Array.from(this.movers.values())
      .filter(m => m.sport === sport)
      .map(m => this.formatMover(m));
  }

  /**
   * Get movers by trend
   */
  getMoversByTrend(trend) {
    return Array.from(this.movers.values())
      .filter(m => m.trend === trend)
      .map(m => this.formatMover(m));
  }

  /**
   * Create market snapshot
   */
  createSnapshot() {
    const snapshot = {
      id: `snap_${Date.now()}`,
      timestamp: new Date(),
      gainers: this.getTopGainers(10),
      losers: this.getTopLosers(10),
      mostActive: this.getMostActive(10),
      highestMomentum: this.getHighestMomentum(10),
      stats: this.getMarketStats(),
    };

    this.snapshots.push(snapshot);

    // Keep only last 100 snapshots
    if (this.snapshots.length > 100) {
      this.snapshots.shift();
    }

    return snapshot;
  }

  /**
   * Get latest snapshot
   */
  getLatestSnapshot() {
    return this.snapshots.length > 0 ? this.snapshots[this.snapshots.length - 1] : null;
  }

  /**
   * Get snapshot by ID
   */
  getSnapshot(snapshotId) {
    return this.snapshots.find(s => s.id === snapshotId);
  }

  /**
   * Get market statistics
   */
  getMarketStats() {
    const movers = Array.from(this.movers.values());
    if (movers.length === 0) return null;

    const gainers = movers.filter(m => m.percentChange > 0);
    const losers = movers.filter(m => m.percentChange < 0);
    const percentChanges = movers.map(m => m.percentChange);

    return {
      totalMovers: movers.length,
      gainers: gainers.length,
      losers: losers.length,
      avgChange: percentChanges.reduce((a, b) => a + b, 0) / movers.length,
      maxGain: Math.max(...gainers.map(m => m.percentChange), 0),
      maxLoss: Math.min(...losers.map(m => m.percentChange), 0),
      totalVolume: movers.reduce((sum, m) => sum + m.volume, 0),
      avgVolume: movers.reduce((sum, m) => sum + m.volume, 0) / movers.length,
    };
  }

  /**
   * Get market movers dashboard
   */
  getDashboard(sport = null) {
    return {
      timestamp: new Date(),
      topGainers: this.getTopGainers(5, sport),
      topLosers: this.getTopLosers(5, sport),
      mostActive: this.getMostActive(5, sport),
      highestMomentum: this.getHighestMomentum(5, sport),
      stats: this.getMarketStats(),
      sport: sport || 'all',
    };
  }

  /**
   * Get movers for time period
   */
  getMoversForPeriod(startDate, endDate, sport = null) {
    let movers = Array.from(this.movers.values()).filter(
      m => m.recordedAt >= startDate && m.recordedAt <= endDate
    );

    if (sport) {
      movers = movers.filter(m => m.sport === sport);
    }

    return movers.map(m => this.formatMover(m));
  }

  /**
   * Get mover history for card
   */
  getMoverHistory(cardId, limit = 30) {
    return Array.from(this.movers.values())
      .filter(m => m.cardId === cardId)
      .sort((a, b) => b.recordedAt - a.recordedAt)
      .slice(0, limit)
      .map(m => this.formatMover(m));
  }

  /**
   * Compare movers
   */
  compareMovers(cardIds) {
    return cardIds
      .map(id => {
        const mover = Array.from(this.movers.values()).find(m => m.cardId === id);
        return mover ? this.formatMover(mover) : null;
      })
      .filter(m => m !== null);
  }

  /**
   * Get market trends
   */
  getMarketTrends() {
    const movers = Array.from(this.movers.values());
    const trends = {};

    movers.forEach(m => {
      if (!trends[m.trend]) {
        trends[m.trend] = 0;
      }
      trends[m.trend]++;
    });

    return trends;
  }

  /**
   * Export dashboard data
   */
  exportDashboardData(sport = null) {
    return {
      exportedAt: new Date(),
      dashboard: this.getDashboard(sport),
      snapshot: this.getLatestSnapshot(),
      trends: this.getMarketTrends(),
    };
  }

  /**
   * Clear old movers
   */
  clearOldMovers(daysOld = 30) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const keysToDelete = [];
    this.movers.forEach((mover, key) => {
      if (mover.recordedAt < cutoffDate) {
        keysToDelete.push(key);
      }
    });

    keysToDelete.forEach(key => this.movers.delete(key));
    return keysToDelete.length;
  }
}

export default new MarketMoversService();
