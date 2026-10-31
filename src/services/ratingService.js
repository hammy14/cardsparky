/**
 * Enhanced Rating System Service
 * Task 1331: Enhanced rating system
 */

class RatingService {
  constructor() {
    this.ratings = new Map();
    this.reviews = new Map();
    this.ratingCriteria = new Map();
    this.userRatings = new Map();
    this.helpfulVotes = new Map();
  }

  /**
   * Initialize rating service
   */
  initialize() {
    this._initializeRatingCriteria();
  }

  /**
   * Initialize rating criteria
   */
  _initializeRatingCriteria() {
    const criteria = [
      { id: 'quality', name: 'Quality', weight: 0.3 },
      { id: 'accuracy', name: 'Accuracy', weight: 0.25 },
      { id: 'shipping', name: 'Shipping', weight: 0.2 },
      { id: 'communication', name: 'Communication', weight: 0.15 },
      { id: 'value', name: 'Value for Money', weight: 0.1 }
    ];

    criteria.forEach(c => {
      this.ratingCriteria.set(c.id, c);
    });
  }

  /**
   * Submit rating
   */
  submitRating(itemId, userId, ratingData) {
    const {
      overallRating,
      criteriaRatings = {},
      reviewText = '',
      title = '',
      verified = false,
      images = []
    } = ratingData;

    if (overallRating < 1 || overallRating > 5) {
      throw new Error('Rating must be between 1 and 5');
    }

    const ratingId = this._generateRatingId();
    const rating = {
      id: ratingId,
      itemId,
      userId,
      overallRating,
      criteriaRatings,
      reviewText,
      title,
      verified,
      images,
      helpful: 0,
      unhelpful: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: 'published'
    };

    this.ratings.set(ratingId, rating);
    this.reviews.set(ratingId, rating);

    // Track user rating
    const userKey = `${userId}_${itemId}`;
    this.userRatings.set(userKey, ratingId);

    return rating;
  }

  /**
   * Get rating
   */
  getRating(ratingId) {
    return this.ratings.get(ratingId);
  }

  /**
   * Get item ratings
   */
  getItemRatings(itemId, options = {}) {
    const {
      sortBy = 'recent',
      limit = 10,
      offset = 0,
      minRating = 0,
      maxRating = 5
    } = options;

    let ratings = [];

    this.ratings.forEach(rating => {
      if (
        rating.itemId === itemId &&
        rating.status === 'published' &&
        rating.overallRating >= minRating &&
        rating.overallRating <= maxRating
      ) {
        ratings.push(rating);
      }
    });

    // Sort
    if (sortBy === 'recent') {
      ratings.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else if (sortBy === 'helpful') {
      ratings.sort((a, b) => (b.helpful - b.unhelpful) - (a.helpful - a.unhelpful));
    } else if (sortBy === 'rating_high') {
      ratings.sort((a, b) => b.overallRating - a.overallRating);
    } else if (sortBy === 'rating_low') {
      ratings.sort((a, b) => a.overallRating - b.overallRating);
    }

    // Paginate
    return ratings.slice(offset, offset + limit);
  }

  /**
   * Get item rating summary
   */
  getItemRatingSummary(itemId) {
    const itemRatings = [];
    let totalRating = 0;
    let ratingCount = 0;
    const ratingDistribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    const criteriaAverages = {};

    this.ratings.forEach(rating => {
      if (rating.itemId === itemId && rating.status === 'published') {
        itemRatings.push(rating);
        totalRating += rating.overallRating;
        ratingCount++;
        ratingDistribution[rating.overallRating]++;

        // Accumulate criteria ratings
        Object.entries(rating.criteriaRatings).forEach(([criteria, value]) => {
          if (!criteriaAverages[criteria]) {
            criteriaAverages[criteria] = { sum: 0, count: 0 };
          }
          criteriaAverages[criteria].sum += value;
          criteriaAverages[criteria].count++;
        });
      }
    });

    // Calculate averages
    const averageRating = ratingCount > 0 ? (totalRating / ratingCount).toFixed(2) : 0;

    // Calculate criteria averages
    const criteriaAveragesCalculated = {};
    Object.entries(criteriaAverages).forEach(([criteria, data]) => {
      criteriaAveragesCalculated[criteria] = (data.sum / data.count).toFixed(2);
    });

    return {
      itemId,
      averageRating: parseFloat(averageRating),
      totalRatings: ratingCount,
      ratingDistribution,
      criteriaAverages: criteriaAveragesCalculated,
      recommendationPercentage: this._calculateRecommendationPercentage(itemRatings)
    };
  }

  /**
   * Calculate recommendation percentage
   */
  _calculateRecommendationPercentage(ratings) {
    if (ratings.length === 0) return 0;

    const recommended = ratings.filter(r => r.overallRating >= 4).length;
    return Math.round((recommended / ratings.length) * 100);
  }

  /**
   * Mark rating as helpful
   */
  markHelpful(ratingId) {
    const rating = this.ratings.get(ratingId);
    if (!rating) {
      throw new Error('Rating not found');
    }

    rating.helpful++;
    rating.updatedAt = new Date().toISOString();
    this.ratings.set(ratingId, rating);

    return rating;
  }

  /**
   * Mark rating as unhelpful
   */
  markUnhelpful(ratingId) {
    const rating = this.ratings.get(ratingId);
    if (!rating) {
      throw new Error('Rating not found');
    }

    rating.unhelpful++;
    rating.updatedAt = new Date().toISOString();
    this.ratings.set(ratingId, rating);

    return rating;
  }

  /**
   * Report rating
   */
  reportRating(ratingId, reason) {
    const rating = this.ratings.get(ratingId);
    if (!rating) {
      throw new Error('Rating not found');
    }

    rating.reported = true;
    rating.reportReason = reason;
    rating.reportedAt = new Date().toISOString();
    rating.status = 'under_review';
    this.ratings.set(ratingId, rating);

    return rating;
  }

  /**
   * Update rating
   */
  updateRating(ratingId, updates) {
    const rating = this.ratings.get(ratingId);
    if (!rating) {
      throw new Error('Rating not found');
    }

    const updatedRating = {
      ...rating,
      ...updates,
      updatedAt: new Date().toISOString()
    };

    this.ratings.set(ratingId, updatedRating);
    this.reviews.set(ratingId, updatedRating);

    return updatedRating;
  }

  /**
   * Delete rating
   */
  deleteRating(ratingId) {
    const rating = this.ratings.get(ratingId);
    if (!rating) {
      throw new Error('Rating not found');
    }

    this.ratings.delete(ratingId);
    this.reviews.delete(ratingId);

    return true;
  }

  /**
   * Get user rating for item
   */
  getUserRatingForItem(userId, itemId) {
    const userKey = `${userId}_${itemId}`;
    const ratingId = this.userRatings.get(userKey);

    if (!ratingId) {
      return null;
    }

    return this.ratings.get(ratingId);
  }

  /**
   * Get user ratings
   */
  getUserRatings(userId, limit = 10) {
    const userRatings = [];

    this.ratings.forEach(rating => {
      if (rating.userId === userId) {
        userRatings.push(rating);
      }
    });

    return userRatings.slice(-limit);
  }

  /**
   * Get verified ratings
   */
  getVerifiedRatings(itemId, limit = 10) {
    const verifiedRatings = [];

    this.ratings.forEach(rating => {
      if (rating.itemId === itemId && rating.verified && rating.status === 'published') {
        verifiedRatings.push(rating);
      }
    });

    return verifiedRatings.slice(-limit);
  }

  /**
   * Get top rated items
   */
  getTopRatedItems(limit = 10) {
    const itemRatings = new Map();

    this.ratings.forEach(rating => {
      if (rating.status === 'published') {
        if (!itemRatings.has(rating.itemId)) {
          itemRatings.set(rating.itemId, []);
        }
        itemRatings.get(rating.itemId).push(rating);
      }
    });

    const topItems = [];

    itemRatings.forEach((ratings, itemId) => {
      const avgRating = ratings.reduce((sum, r) => sum + r.overallRating, 0) / ratings.length;
      topItems.push({
        itemId,
        averageRating: avgRating.toFixed(2),
        totalRatings: ratings.length
      });
    });

    topItems.sort((a, b) => b.averageRating - a.averageRating);

    return topItems.slice(0, limit);
  }

  /**
   * Get rating criteria
   */
  getRatingCriteria() {
    return Array.from(this.ratingCriteria.values());
  }

  /**
   * Get rating criteria by ID
   */
  getRatingCriteriaById(criteriaId) {
    return this.ratingCriteria.get(criteriaId);
  }

  /**
   * Generate rating ID
   */
  _generateRatingId() {
    return `rating_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get rating statistics
   */
  getRatingStatistics() {
    let totalRatings = 0;
    let totalScore = 0;
    const ratingsByItem = new Map();

    this.ratings.forEach(rating => {
      if (rating.status === 'published') {
        totalRatings++;
        totalScore += rating.overallRating;

        if (!ratingsByItem.has(rating.itemId)) {
          ratingsByItem.set(rating.itemId, []);
        }
        ratingsByItem.get(rating.itemId).push(rating);
      }
    });

    return {
      totalRatings,
      averageRating: totalRatings > 0 ? (totalScore / totalRatings).toFixed(2) : 0,
      itemsWithRatings: ratingsByItem.size,
      verifiedRatings: Array.from(this.ratings.values()).filter(r => r.verified && r.status === 'published').length
    };
  }

  /**
   * Get ratings needing moderation
   */
  getRatingsNeedingModeration() {
    const ratingsToModerate = [];

    this.ratings.forEach(rating => {
      if (rating.status === 'under_review' || rating.reported) {
        ratingsToModerate.push(rating);
      }
    });

    return ratingsToModerate;
  }

  /**
   * Approve rating
   */
  approveRating(ratingId) {
    const rating = this.ratings.get(ratingId);
    if (!rating) {
      throw new Error('Rating not found');
    }

    rating.status = 'published';
    rating.approvedAt = new Date().toISOString();
    this.ratings.set(ratingId, rating);

    return rating;
  }

  /**
   * Reject rating
   */
  rejectRating(ratingId, reason) {
    const rating = this.ratings.get(ratingId);
    if (!rating) {
      throw new Error('Rating not found');
    }

    rating.status = 'rejected';
    rating.rejectionReason = reason;
    rating.rejectedAt = new Date().toISOString();
    this.ratings.set(ratingId, rating);

    return rating;
  }
}

export default new RatingService();
