/**
 * GPA Calculation Service
 * Calculates Grade Point Average for card collections
 * Task 1260
 */

class GPACalculationService {
  constructor() {
    this.gpaCache = new Map();
    this.gradeScales = {
      psa: {
        '10': 10,
        '9': 9,
        '8': 8,
        '7': 7,
        '6': 6,
        '5': 5,
        '4': 4,
        '3': 3,
        '2': 2,
        '1': 1,
      },
      bgs: {
        '10': 10,
        '9.5': 9.5,
        '9': 9,
        '8.5': 8.5,
        '8': 8,
        '7.5': 7.5,
        '7': 7,
        '6.5': 6.5,
        '6': 6,
      },
      sgc: {
        '10': 10,
        '9': 9,
        '8': 8,
        '7': 7,
        '6': 6,
        '5': 5,
        '4': 4,
        '3': 3,
        '2': 2,
        '1': 1,
      },
      cgc: {
        '10': 10,
        '9.5': 9.5,
        '9': 9,
        '8.5': 8.5,
        '8': 8,
        '7.5': 7.5,
        '7': 7,
        '6.5': 6.5,
        '6': 6,
      },
    };
  }

  /**
   * Calculate GPA for a collection
   */
  calculateGPA(cards) {
    if (cards.length === 0) return 0;

    let totalGrade = 0;
    let gradedCards = 0;

    cards.forEach(card => {
      const gradeValue = this.getGradeValue(card.grade, card.grader);
      if (gradeValue !== null) {
        totalGrade += gradeValue;
        gradedCards++;
      }
    });

    return gradedCards > 0 ? totalGrade / gradedCards : 0;
  }

  /**
   * Get grade value based on grader
   */
  getGradeValue(grade, grader = 'psa') {
    const graderLower = grader.toLowerCase();
    const scale = this.gradeScales[graderLower];

    if (!scale) return null;

    // Extract numeric grade
    const gradeStr = String(grade).toLowerCase();
    return scale[gradeStr] || null;
  }

  /**
   * Calculate weighted GPA
   */
  calculateWeightedGPA(cards, weights = {}) {
    if (cards.length === 0) return 0;

    const defaultWeights = {
      rarity: 0.3,
      age: 0.2,
      condition: 0.5,
    };

    const finalWeights = { ...defaultWeights, ...weights };

    let totalWeightedGrade = 0;
    let totalWeight = 0;

    cards.forEach(card => {
      const gradeValue = this.getGradeValue(card.grade, card.grader);
      if (gradeValue !== null) {
        let weight = 1;

        // Apply rarity weight
        if (card.rarity) {
          const rarityMultiplier = this.getRarityMultiplier(card.rarity);
          weight *= (1 + rarityMultiplier * finalWeights.rarity);
        }

        // Apply age weight
        if (card.year) {
          const ageMultiplier = this.getAgeMultiplier(card.year);
          weight *= (1 + ageMultiplier * finalWeights.age);
        }

        totalWeightedGrade += gradeValue * weight;
        totalWeight += weight;
      }
    });

    return totalWeight > 0 ? totalWeightedGrade / totalWeight : 0;
  }

  /**
   * Get rarity multiplier
   */
  getRarityMultiplier(rarity) {
    const rarityMap = {
      'common': 0,
      'uncommon': 0.1,
      'rare': 0.3,
      'very_rare': 0.5,
      'ultra_rare': 0.8,
      '1_of_1': 1.0,
    };

    return rarityMap[rarity.toLowerCase()] || 0;
  }

  /**
   * Get age multiplier
   */
  getAgeMultiplier(year) {
    const currentYear = new Date().getFullYear();
    const age = currentYear - year;

    if (age < 10) return 0;
    if (age < 20) return 0.2;
    if (age < 30) return 0.4;
    if (age < 40) return 0.6;
    if (age < 50) return 0.8;
    return 1.0;
  }

  /**
   * Calculate GPA by grade distribution
   */
  calculateGPAByGrade(cards) {
    const distribution = {};

    cards.forEach(card => {
      const gradeValue = this.getGradeValue(card.grade, card.grader);
      if (gradeValue !== null) {
        if (!distribution[gradeValue]) {
          distribution[gradeValue] = 0;
        }
        distribution[gradeValue]++;
      }
    });

    return distribution;
  }

  /**
   * Get GPA statistics
   */
  getGPAStats(cards) {
    if (cards.length === 0) return null;

    const gpa = this.calculateGPA(cards);
    const weightedGPA = this.calculateWeightedGPA(cards);
    const distribution = this.calculateGPAByGrade(cards);

    const grades = Object.keys(distribution).map(Number).sort((a, b) => b - a);
    const highestGrade = grades[0];
    const lowestGrade = grades[grades.length - 1];

    const gradedCards = Object.values(distribution).reduce((a, b) => a + b, 0);
    const ungradedCards = cards.length - gradedCards;

    return {
      gpa: Math.round(gpa * 100) / 100,
      weightedGPA: Math.round(weightedGPA * 100) / 100,
      totalCards: cards.length,
      gradedCards,
      ungradedCards,
      highestGrade,
      lowestGrade,
      distribution,
      gradingPercentage: (gradedCards / cards.length) * 100,
    };
  }

  /**
   * Compare GPAs
   */
  compareGPAs(cardCollections) {
    return cardCollections.map(collection => ({
      name: collection.name,
      stats: this.getGPAStats(collection.cards),
    }));
  }

  /**
   * Get GPA percentile
   */
  getGPAPercentile(gpa, allGPAs) {
    if (allGPAs.length === 0) return 0;

    const sortedGPAs = [...allGPAs].sort((a, b) => a - b);
    const position = sortedGPAs.findIndex(g => g >= gpa);

    return position === -1 ? 100 : (position / sortedGPAs.length) * 100;
  }

  /**
   * Calculate GPA trend
   */
  calculateGPATrend(historicalGPAs) {
    if (historicalGPAs.length < 2) return null;

    const recent = historicalGPAs.slice(-5);
    const older = historicalGPAs.slice(-10, -5);

    const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
    const olderAvg = older.length > 0 ? older.reduce((a, b) => a + b, 0) / older.length : recentAvg;

    const change = recentAvg - olderAvg;
    const percentChange = olderAvg > 0 ? (change / olderAvg) * 100 : 0;

    return {
      currentGPA: recentAvg,
      previousGPA: olderAvg,
      change: Math.round(change * 100) / 100,
      percentChange: Math.round(percentChange * 100) / 100,
      trend: change > 0 ? 'improving' : change < 0 ? 'declining' : 'stable',
    };
  }

  /**
   * Get GPA rating
   */
  getGPARating(gpa) {
    if (gpa >= 9.5) return 'Exceptional';
    if (gpa >= 9) return 'Excellent';
    if (gpa >= 8.5) return 'Very Good';
    if (gpa >= 8) return 'Good';
    if (gpa >= 7.5) return 'Above Average';
    if (gpa >= 7) return 'Average';
    if (gpa >= 6.5) return 'Below Average';
    if (gpa >= 6) return 'Fair';
    return 'Poor';
  }

  /**
   * Calculate GPA improvement needed
   */
  calculateGPAImprovementNeeded(currentGPA, targetGPA, totalCards) {
    if (currentGPA >= targetGPA) return 0;

    const currentTotal = currentGPA * totalCards;
    const targetTotal = targetGPA * totalCards;
    const improvementNeeded = targetTotal - currentTotal;

    return Math.ceil(improvementNeeded);
  }

  /**
   * Get GPA by grader
   */
  getGPAByGrader(cards) {
    const byGrader = {};

    cards.forEach(card => {
      const grader = (card.grader || 'unknown').toLowerCase();
      if (!byGrader[grader]) {
        byGrader[grader] = [];
      }
      byGrader[grader].push(card);
    });

    const result = {};
    Object.entries(byGrader).forEach(([grader, graderCards]) => {
      result[grader] = this.getGPAStats(graderCards);
    });

    return result;
  }

  /**
   * Get GPA by year
   */
  getGPAByYear(cards) {
    const byYear = {};

    cards.forEach(card => {
      const year = card.year || 'unknown';
      if (!byYear[year]) {
        byYear[year] = [];
      }
      byYear[year].push(card);
    });

    const result = {};
    Object.entries(byYear).forEach(([year, yearCards]) => {
      result[year] = this.getGPAStats(yearCards);
    });

    return result;
  }

  /**
   * Export GPA data
   */
  exportGPAData(cards) {
    return {
      exportedAt: new Date(),
      overall: this.getGPAStats(cards),
      byGrader: this.getGPAByGrader(cards),
      byYear: this.getGPAByYear(cards),
    };
  }

  /**
   * Cache GPA calculation
   */
  cacheGPA(collectionId, gpaStats) {
    this.gpaCache.set(collectionId, {
      stats: gpaStats,
      cachedAt: new Date(),
    });
  }

  /**
   * Get cached GPA
   */
  getCachedGPA(collectionId) {
    return this.gpaCache.get(collectionId);
  }

  /**
   * Clear GPA cache
   */
  clearGPACache(collectionId) {
    return this.gpaCache.delete(collectionId);
  }
}

export default new GPACalculationService();
