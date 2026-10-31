/**
 * Rankings & Leaderboards Service
 * Manages leaderboards for collections, GPA, completion, and more
 * Task 1262
 */

class LeaderboardService {
  constructor() {
    this.leaderboards = new Map();
    this.userRankings = new Map();
  }

  /**
   * Create a new leaderboard
   */
  createLeaderboard(leaderboardName, leaderboardType, sport = null, category = null) {
    const leaderboard = {
      id: `lb_${leaderboardName}_${Date.now()}`,
      leaderboardName,
      leaderboardType, // 'gpa', 'completion', 'portfolio_value', 'collection_size', 'most_active'
      sport,
      category,
      entries: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.leaderboards.set(leaderboard.id, leaderboard);
    return leaderboard;
  }

  /**
   * Add entry to leaderboard
   */
  addLeaderboardEntry(leaderboardId, userId, userName, value, metadata = {}) {
    const leaderboard = this.leaderboards.get(leaderboardId);
    if (!leaderboard) return null;

    const entry = {
      userId,
      userName,
      value,
      metadata,
      addedAt: new Date(),
      rank: 0,
    };

    leaderboard.entries.push(entry);
    this.updateLeaderboardRanks(leaderboardId);
    leaderboard.updatedAt = new Date();

    return entry;
  }

  /**
   * Update leaderboard entry
   */
  updateLeaderboardEntry(leaderboardId, userId, newValue, metadata = {}) {
    const leaderboard = this.leaderboards.get(leaderboardId);
    if (!leaderboard) return null;

    const entry = leaderboard.entries.find(e => e.userId === userId);
    if (!entry) return null;

    entry.value = newValue;
    entry.metadata = { ...entry.metadata, ...metadata };
    entry.addedAt = new Date();

    this.updateLeaderboardRanks(leaderboardId);
    leaderboard.updatedAt = new Date();

    return entry;
  }

  /**
   * Update leaderboard ranks
   */
  updateLeaderboardRanks(leaderboardId) {
    const leaderboard = this.leaderboards.get(leaderboardId);
    if (!leaderboard) return;

    // Sort entries by value (descending)
    leaderboard.entries.sort((a, b) => b.value - a.value);

    // Assign ranks
    leaderboard.entries.forEach((entry, index) => {
      entry.rank = index + 1;
    });
  }

  /**
   * Get leaderboard
   */
  getLeaderboard(leaderboardId, limit = 100) {
    const leaderboard = this.leaderboards.get(leaderboardId);
    if (!leaderboard) return null;

    return {
      ...leaderboard,
      entries: leaderboard.entries.slice(0, limit).map(e => ({
        rank: e.rank,
        userId: e.userId,
        userName: e.userName,
        value: e.value,
        metadata: e.metadata,
      })),
    };
  }

  /**
   * Get user rank
   */
  getUserRank(leaderboardId, userId) {
    const leaderboard = this.leaderboards.get(leaderboardId);
    if (!leaderboard) return null;

    const entry = leaderboard.entries.find(e => e.userId === userId);
    if (!entry) return null;

    return {
      userId,
      rank: entry.rank,
      value: entry.value,
      totalEntries: leaderboard.entries.length,
      percentile: ((leaderboard.entries.length - entry.rank + 1) / leaderboard.entries.length) * 100,
    };
  }

  /**
   * Get top entries
   */
  getTopEntries(leaderboardId, limit = 10) {
    const leaderboard = this.leaderboards.get(leaderboardId);
    if (!leaderboard) return null;

    return leaderboard.entries.slice(0, limit).map(e => ({
      rank: e.rank,
      userId: e.userId,
      userName: e.userName,
      value: e.value,
      metadata: e.metadata,
    }));
  }

  /**
   * Get bottom entries
   */
  getBottomEntries(leaderboardId, limit = 10) {
    const leaderboard = this.leaderboards.get(leaderboardId);
    if (!leaderboard) return null;

    const start = Math.max(0, leaderboard.entries.length - limit);
    return leaderboard.entries.slice(start).map(e => ({
      rank: e.rank,
      userId: e.userId,
      userName: e.userName,
      value: e.value,
      metadata: e.metadata,
    }));
  }

  /**
   * Get entries around user
   */
  getEntriesAroundUser(leaderboardId, userId, range = 5) {
    const leaderboard = this.leaderboards.get(leaderboardId);
    if (!leaderboard) return null;

    const userEntry = leaderboard.entries.find(e => e.userId === userId);
    if (!userEntry) return null;

    const startIndex = Math.max(0, userEntry.rank - range - 1);
    const endIndex = Math.min(leaderboard.entries.length, userEntry.rank + range);

    return leaderboard.entries.slice(startIndex, endIndex).map(e => ({
      rank: e.rank,
      userId: e.userId,
      userName: e.userName,
      value: e.value,
      metadata: e.metadata,
      isCurrentUser: e.userId === userId,
    }));
  }

  /**
   * Get leaderboards by type
   */
  getLeaderboardsByType(leaderboardType) {
    return Array.from(this.leaderboards.values()).filter(lb => lb.leaderboardType === leaderboardType);
  }

  /**
   * Get leaderboards by sport
   */
  getLeaderboardsBySport(sport) {
    return Array.from(this.leaderboards.values()).filter(lb => lb.sport === sport);
  }

  /**
   * Get all leaderboards
   */
  getAllLeaderboards() {
    return Array.from(this.leaderboards.values());
  }

  /**
   * Get leaderboard statistics
   */
  getLeaderboardStats(leaderboardId) {
    const leaderboard = this.leaderboards.get(leaderboardId);
    if (!leaderboard || leaderboard.entries.length === 0) return null;

    const values = leaderboard.entries.map(e => e.value);
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
    const stdDev = Math.sqrt(variance);

    const sorted = [...values].sort((a, b) => a - b);
    const median = sorted.length % 2 === 0
      ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
      : sorted[Math.floor(sorted.length / 2)];

    return {
      leaderboardId,
      totalEntries: leaderboard.entries.length,
      topValue: values[0],
      bottomValue: values[values.length - 1],
      mean: Math.round(mean * 100) / 100,
      median: Math.round(median * 100) / 100,
      stdDev: Math.round(stdDev * 100) / 100,
      range: values[0] - values[values.length - 1],
    };
  }

  /**
   * Get user statistics across leaderboards
   */
  getUserStats(userId) {
    const stats = {};

    this.leaderboards.forEach((leaderboard, leaderboardId) => {
      const entry = leaderboard.entries.find(e => e.userId === userId);
      if (entry) {
        stats[leaderboard.leaderboardType] = {
          rank: entry.rank,
          value: entry.value,
          totalEntries: leaderboard.entries.length,
          percentile: ((leaderboard.entries.length - entry.rank + 1) / leaderboard.entries.length) * 100,
        };
      }
    });

    return stats;
  }

  /**
   * Get leaderboard history
   */
  getLeaderboardHistory(leaderboardId, userId, limit = 10) {
    const leaderboard = this.leaderboards.get(leaderboardId);
    if (!leaderboard) return null;

    const entry = leaderboard.entries.find(e => e.userId === userId);
    if (!entry) return null;

    return {
      userId,
      currentRank: entry.rank,
      currentValue: entry.value,
      leaderboardType: leaderboard.leaderboardType,
      // Note: Full history would require storing historical snapshots
    };
  }

  /**
   * Compare users
   */
  compareUsers(leaderboardId, userIds) {
    const leaderboard = this.leaderboards.get(leaderboardId);
    if (!leaderboard) return null;

    return userIds
      .map(userId => {
        const entry = leaderboard.entries.find(e => e.userId === userId);
        return entry
          ? {
              userId,
              rank: entry.rank,
              value: entry.value,
              userName: entry.userName,
            }
          : null;
      })
      .filter(e => e !== null)
      .sort((a, b) => a.rank - b.rank);
  }

  /**
   * Get leaderboard by category
   */
  getLeaderboardByCategory(leaderboardType, category) {
    return Array.from(this.leaderboards.values()).find(
      lb => lb.leaderboardType === leaderboardType && lb.category === category
    );
  }

  /**
   * Remove entry from leaderboard
   */
  removeLeaderboardEntry(leaderboardId, userId) {
    const leaderboard = this.leaderboards.get(leaderboardId);
    if (!leaderboard) return false;

    const index = leaderboard.entries.findIndex(e => e.userId === userId);
    if (index === -1) return false;

    leaderboard.entries.splice(index, 1);
    this.updateLeaderboardRanks(leaderboardId);
    leaderboard.updatedAt = new Date();

    return true;
  }

  /**
   * Clear leaderboard
   */
  clearLeaderboard(leaderboardId) {
    const leaderboard = this.leaderboards.get(leaderboardId);
    if (!leaderboard) return false;

    leaderboard.entries = [];
    leaderboard.updatedAt = new Date();

    return true;
  }

  /**
   * Delete leaderboard
   */
  deleteLeaderboard(leaderboardId) {
    return this.leaderboards.delete(leaderboardId);
  }

  /**
   * Export leaderboard data
   */
  exportLeaderboardData(leaderboardId) {
    const leaderboard = this.getLeaderboard(leaderboardId, 1000);
    const stats = this.getLeaderboardStats(leaderboardId);

    return {
      exportedAt: new Date(),
      leaderboard,
      stats,
    };
  }

  /**
   * Get trending users
   */
  getTrendingUsers(leaderboardId, limit = 10) {
    const leaderboard = this.leaderboards.get(leaderboardId);
    if (!leaderboard) return null;

    // Sort by recent activity (would need historical data for true trending)
    return leaderboard.entries
      .sort((a, b) => b.addedAt - a.addedAt)
      .slice(0, limit)
      .map(e => ({
        rank: e.rank,
        userId: e.userId,
        userName: e.userName,
        value: e.value,
        lastUpdated: e.addedAt,
      }));
  }
}

export default new LeaderboardService();
