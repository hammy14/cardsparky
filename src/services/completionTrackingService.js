/**
 * Completion Percentage Tracking Service
 * Tracks set completion percentages and progress
 * Task 1261
 */

class CompletionTrackingService {
  constructor() {
    this.completionRecords = new Map();
    this.milestones = new Map();
  }

  /**
   * Record completion percentage
   */
  recordCompletion(registryId, cardsOwned, totalCards) {
    const completionPercent = (cardsOwned / totalCards) * 100;

    const record = {
      id: `comp_${registryId}_${Date.now()}`,
      registryId,
      cardsOwned,
      totalCards,
      completionPercent: Math.round(completionPercent * 100) / 100,
      recordedAt: new Date(),
      milestone: this.checkMilestone(completionPercent),
    };

    if (!this.completionRecords.has(registryId)) {
      this.completionRecords.set(registryId, []);
    }

    this.completionRecords.get(registryId).push(record);

    // Keep only last 365 records
    const records = this.completionRecords.get(registryId);
    if (records.length > 365) {
      records.shift();
    }

    return record;
  }

  /**
   * Check if completion reaches a milestone
   */
  checkMilestone(completionPercent) {
    const milestones = [10, 25, 50, 75, 90, 99, 100];

    for (const milestone of milestones) {
      if (completionPercent >= milestone && completionPercent < milestone + 10) {
        return milestone;
      }
    }

    return null;
  }

  /**
   * Get current completion
   */
  getCurrentCompletion(registryId) {
    const records = this.completionRecords.get(registryId);
    if (!records || records.length === 0) return null;

    return records[records.length - 1];
  }

  /**
   * Get completion history
   */
  getCompletionHistory(registryId, days = 30) {
    const records = this.completionRecords.get(registryId) || [];
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    return records
      .filter(r => r.recordedAt >= cutoffDate)
      .map(r => ({
        date: r.recordedAt.toISOString().split('T')[0],
        completionPercent: r.completionPercent,
        cardsOwned: r.cardsOwned,
        totalCards: r.totalCards,
      }));
  }

  /**
   * Calculate completion rate
   */
  calculateCompletionRate(registryId, days = 30) {
    const records = this.completionRecords.get(registryId) || [];
    if (records.length < 2) return null;

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const relevantRecords = records.filter(r => r.recordedAt >= cutoffDate);
    if (relevantRecords.length < 2) return null;

    const startCompletion = relevantRecords[0].completionPercent;
    const endCompletion = relevantRecords[relevantRecords.length - 1].completionPercent;
    const change = endCompletion - startCompletion;

    const daysElapsed = Math.ceil(
      (relevantRecords[relevantRecords.length - 1].recordedAt - relevantRecords[0].recordedAt) /
        (1000 * 60 * 60 * 24)
    );

    const ratePerDay = daysElapsed > 0 ? change / daysElapsed : 0;
    const daysToComplete = ratePerDay > 0 ? (100 - endCompletion) / ratePerDay : Infinity;

    return {
      startCompletion,
      endCompletion,
      change,
      daysElapsed,
      ratePerDay: Math.round(ratePerDay * 100) / 100,
      daysToComplete: daysToComplete === Infinity ? null : Math.ceil(daysToComplete),
      estimatedCompletionDate:
        daysToComplete === Infinity
          ? null
          : new Date(Date.now() + daysToComplete * 24 * 60 * 60 * 1000),
    };
  }

  /**
   * Get completion statistics
   */
  getCompletionStats(registryId) {
    const current = this.getCurrentCompletion(registryId);
    if (!current) return null;

    const records = this.completionRecords.get(registryId) || [];
    const completionPercents = records.map(r => r.completionPercent);

    const minCompletion = Math.min(...completionPercents);
    const maxCompletion = Math.max(...completionPercents);

    return {
      registryId,
      currentCompletion: current.completionPercent,
      cardsOwned: current.cardsOwned,
      totalCards: current.totalCards,
      missingCards: current.totalCards - current.cardsOwned,
      minCompletion,
      maxCompletion,
      completionRange: maxCompletion - minCompletion,
      recordCount: records.length,
      firstRecordedAt: records[0]?.recordedAt,
      lastRecordedAt: current.recordedAt,
    };
  }

  /**
   * Get completion by milestone
   */
  getCompletionByMilestone(registryId) {
    const records = this.completionRecords.get(registryId) || [];
    const milestones = {};

    records.forEach(record => {
      if (record.milestone) {
        if (!milestones[record.milestone]) {
          milestones[record.milestone] = record.recordedAt;
        }
      }
    });

    return milestones;
  }

  /**
   * Get time to milestone
   */
  getTimeToMilestone(registryId, milestone) {
    const records = this.completionRecords.get(registryId) || [];
    if (records.length === 0) return null;

    const firstRecord = records[0];
    const milestoneRecord = records.find(r => r.milestone === milestone);

    if (!milestoneRecord) return null;

    const timeMs = milestoneRecord.recordedAt - firstRecord.recordedAt;
    const days = Math.ceil(timeMs / (1000 * 60 * 60 * 24));

    return {
      milestone,
      daysToReach: days,
      reachedAt: milestoneRecord.recordedAt,
    };
  }

  /**
   * Compare completion progress
   */
  compareCompletionProgress(registryIds) {
    return registryIds
      .map(id => this.getCurrentCompletion(id))
      .filter(comp => comp !== null)
      .sort((a, b) => b.completionPercent - a.completionPercent);
  }

  /**
   * Get completion forecast
   */
  getCompletionForecast(registryId, daysAhead = 30) {
    const rate = this.calculateCompletionRate(registryId, 30);
    if (!rate || rate.ratePerDay === 0) return null;

    const current = this.getCurrentCompletion(registryId);
    if (!current) return null;

    const projectedCompletion = Math.min(100, current.completionPercent + rate.ratePerDay * daysAhead);
    const projectedCardsOwned = Math.ceil((projectedCompletion / 100) * current.totalCards);

    return {
      registryId,
      daysAhead,
      currentCompletion: current.completionPercent,
      projectedCompletion: Math.round(projectedCompletion * 100) / 100,
      currentCardsOwned: current.cardsOwned,
      projectedCardsOwned,
      additionalCardsNeeded: projectedCardsOwned - current.cardsOwned,
      forecastDate: new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000),
    };
  }

  /**
   * Get completion velocity
   */
  getCompletionVelocity(registryId) {
    const records = this.completionRecords.get(registryId) || [];
    if (records.length < 7) return null;

    const recentRecords = records.slice(-7);
    const velocities = [];

    for (let i = 1; i < recentRecords.length; i++) {
      const daysDiff = Math.ceil(
        (recentRecords[i].recordedAt - recentRecords[i - 1].recordedAt) / (1000 * 60 * 60 * 24)
      );
      const completionDiff = recentRecords[i].completionPercent - recentRecords[i - 1].completionPercent;

      if (daysDiff > 0) {
        velocities.push(completionDiff / daysDiff);
      }
    }

    const avgVelocity = velocities.reduce((a, b) => a + b, 0) / velocities.length;

    return {
      registryId,
      avgVelocity: Math.round(avgVelocity * 100) / 100,
      velocities,
      trend: avgVelocity > 0 ? 'accelerating' : avgVelocity < 0 ? 'decelerating' : 'stable',
    };
  }

  /**
   * Get completion insights
   */
  getCompletionInsights(registryId) {
    const stats = this.getCompletionStats(registryId);
    const rate = this.calculateCompletionRate(registryId, 30);
    const velocity = this.getCompletionVelocity(registryId);
    const forecast = this.getCompletionForecast(registryId, 90);

    return {
      stats,
      rate,
      velocity,
      forecast,
      insights: this.generateInsights(stats, rate, velocity),
    };
  }

  /**
   * Generate insights
   */
  generateInsights(stats, rate, velocity) {
    const insights = [];

    if (stats.currentCompletion === 100) {
      insights.push('Set is complete!');
    } else if (stats.currentCompletion >= 90) {
      insights.push('Almost complete! Just a few cards away.');
    } else if (stats.currentCompletion >= 50) {
      insights.push('Halfway there! Keep collecting.');
    }

    if (rate && rate.ratePerDay > 0) {
      insights.push(`Adding ${Math.round(rate.ratePerDay * 10) / 10} cards per day on average.`);
    } else if (rate && rate.ratePerDay < 0) {
      insights.push('Collection size has decreased recently.');
    }

    if (velocity && velocity.trend === 'accelerating') {
      insights.push('Completion rate is accelerating!');
    } else if (velocity && velocity.trend === 'decelerating') {
      insights.push('Completion rate is slowing down.');
    }

    return insights;
  }

  /**
   * Export completion data
   */
  exportCompletionData(registryId) {
    return {
      exportedAt: new Date(),
      stats: this.getCompletionStats(registryId),
      history: this.getCompletionHistory(registryId, 365),
      rate: this.calculateCompletionRate(registryId, 30),
      velocity: this.getCompletionVelocity(registryId),
      forecast: this.getCompletionForecast(registryId, 90),
      insights: this.getCompletionInsights(registryId),
    };
  }

  /**
   * Clear old records
   */
  clearOldRecords(registryId, daysOld = 365) {
    const records = this.completionRecords.get(registryId);
    if (!records) return 0;

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const initialLength = records.length;
    const filtered = records.filter(r => r.recordedAt >= cutoffDate);

    this.completionRecords.set(registryId, filtered);
    return initialLength - filtered.length;
  }
}

export default new CompletionTrackingService();
