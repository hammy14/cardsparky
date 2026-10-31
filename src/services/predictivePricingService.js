/**
 * Predictive Pricing Algorithm Service
 * Uses machine learning to predict future card prices
 * Task 1255
 */

class PredictivePricingService {
  constructor() {
    this.predictions = new Map();
    this.trainingData = [];
    this.models = new Map();
  }

  /**
   * Train pricing model with historical data
   */
  trainModel(cardId, historicalPrices) {
    if (historicalPrices.length < 10) {
      return null; // Need minimum data points
    }

    const features = this.extractFeatures(historicalPrices);
    const model = {
      cardId,
      trainedAt: new Date(),
      features,
      accuracy: this.calculateAccuracy(historicalPrices),
      trend: this.calculateTrend(historicalPrices),
    };

    this.models.set(cardId, model);
    return model;
  }

  /**
   * Extract features from historical prices
   */
  extractFeatures(prices) {
    const n = prices.length;
    const mean = prices.reduce((a, b) => a + b, 0) / n;
    const variance = prices.reduce((sum, p) => sum + Math.pow(p - mean, 2), 0) / n;
    const stdDev = Math.sqrt(variance);

    // Calculate moving averages
    const ma7 = this.calculateMovingAverage(prices, 7);
    const ma30 = this.calculateMovingAverage(prices, 30);

    // Calculate momentum
    const momentum = prices[n - 1] - prices[0];
    const momentumPercent = (momentum / prices[0]) * 100;

    // Calculate volatility
    const volatility = stdDev / mean;

    // Calculate trend strength
    const trendStrength = this.calculateTrendStrength(prices);

    return {
      mean,
      stdDev,
      variance,
      ma7,
      ma30,
      momentum,
      momentumPercent,
      volatility,
      trendStrength,
      minPrice: Math.min(...prices),
      maxPrice: Math.max(...prices),
      priceRange: Math.max(...prices) - Math.min(...prices),
    };
  }

  /**
   * Calculate moving average
   */
  calculateMovingAverage(prices, period) {
    if (prices.length < period) return prices[prices.length - 1];
    const recentPrices = prices.slice(-period);
    return recentPrices.reduce((a, b) => a + b, 0) / period;
  }

  /**
   * Calculate trend strength using linear regression
   */
  calculateTrendStrength(prices) {
    const n = prices.length;
    const x = Array.from({ length: n }, (_, i) => i);
    const y = prices;

    const xMean = x.reduce((a, b) => a + b, 0) / n;
    const yMean = y.reduce((a, b) => a + b, 0) / n;

    const numerator = x.reduce((sum, xi, i) => sum + (xi - xMean) * (y[i] - yMean), 0);
    const denominator = x.reduce((sum, xi) => sum + Math.pow(xi - xMean, 2), 0);

    return denominator === 0 ? 0 : numerator / denominator;
  }

  /**
   * Calculate model accuracy
   */
  calculateAccuracy(prices) {
    if (prices.length < 2) return 0;

    // Use simple accuracy metric based on trend prediction
    let correct = 0;
    for (let i = 1; i < prices.length - 1; i++) {
      const actual = prices[i + 1] > prices[i] ? 1 : -1;
      const predicted = prices[i] > prices[i - 1] ? 1 : -1;
      if (actual === predicted) correct++;
    }

    return (correct / (prices.length - 2)) * 100;
  }

  /**
   * Calculate trend direction
   */
  calculateTrend(prices) {
    const recent = prices.slice(-7);
    const older = prices.slice(-14, -7);

    const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
    const olderAvg = older.reduce((a, b) => a + b, 0) / older.length;

    if (recentAvg > olderAvg * 1.05) return 'strong_up';
    if (recentAvg > olderAvg) return 'up';
    if (recentAvg < olderAvg * 0.95) return 'strong_down';
    if (recentAvg < olderAvg) return 'down';
    return 'stable';
  }

  /**
   * Predict future price
   */
  predictPrice(cardId, daysAhead = 30, currentPrice = null) {
    const model = this.models.get(cardId);
    if (!model) return null;

    const features = model.features;
    const trend = features.momentum > 0 ? 1 : -1;

    // Calculate predicted price using multiple factors
    const trendComponent = features.momentum * (daysAhead / 365);
    const volatilityComponent = features.stdDev * Math.sqrt(daysAhead / 365);
    const momentumComponent = features.momentumPercent * (daysAhead / 365);

    const basePrice = currentPrice || features.mean;
    const predictedPrice = basePrice + trendComponent + (volatilityComponent * trend * 0.5);

    // Calculate confidence interval
    const confidence = Math.min(model.accuracy, 95);
    const margin = (predictedPrice * (100 - confidence)) / 100;

    const prediction = {
      cardId,
      predictedPrice: Math.max(0, predictedPrice),
      confidence,
      upperBound: predictedPrice + margin,
      lowerBound: Math.max(0, predictedPrice - margin),
      daysAhead,
      trend: this.calculateTrendFromComponents(trendComponent, volatilityComponent),
      predictedAt: new Date(),
      components: {
        trendComponent,
        volatilityComponent,
        momentumComponent,
      },
    };

    this.predictions.set(`${cardId}_${daysAhead}`, prediction);
    return prediction;
  }

  /**
   * Calculate trend from components
   */
  calculateTrendFromComponents(trend, volatility) {
    if (trend > volatility * 0.5) return 'strong_up';
    if (trend > 0) return 'up';
    if (trend < -volatility * 0.5) return 'strong_down';
    if (trend < 0) return 'down';
    return 'stable';
  }

  /**
   * Get price prediction
   */
  getPrediction(cardId, daysAhead = 30) {
    return this.predictions.get(`${cardId}_${daysAhead}`);
  }

  /**
   * Get multiple price predictions
   */
  getMultiplePredictions(cardId) {
    const predictions = [];
    for (let days of [7, 14, 30, 60, 90, 180, 365]) {
      const pred = this.getPrediction(cardId, days);
      if (pred) predictions.push(pred);
    }
    return predictions;
  }

  /**
   * Predict price range
   */
  predictPriceRange(cardId, daysAhead = 30) {
    const prediction = this.getPrediction(cardId, daysAhead);
    if (!prediction) return null;

    return {
      cardId,
      daysAhead,
      bestCase: prediction.upperBound,
      baseCase: prediction.predictedPrice,
      worstCase: prediction.lowerBound,
      confidence: prediction.confidence,
    };
  }

  /**
   * Compare predicted vs actual price
   */
  compareWithActual(cardId, actualPrice, daysAhead = 30) {
    const prediction = this.getPrediction(cardId, daysAhead);
    if (!prediction) return null;

    const error = actualPrice - prediction.predictedPrice;
    const percentError = (error / prediction.predictedPrice) * 100;
    const withinBounds = actualPrice >= prediction.lowerBound && actualPrice <= prediction.upperBound;

    return {
      cardId,
      predictedPrice: prediction.predictedPrice,
      actualPrice,
      error,
      percentError,
      withinBounds,
      accuracy: withinBounds ? 100 : Math.max(0, 100 - Math.abs(percentError)),
    };
  }

  /**
   * Get model performance
   */
  getModelPerformance(cardId) {
    const model = this.models.get(cardId);
    if (!model) return null;

    return {
      cardId,
      trainedAt: model.trainedAt,
      accuracy: model.accuracy,
      trend: model.trend,
      features: model.features,
    };
  }

  /**
   * Update model with new data
   */
  updateModel(cardId, newPrice) {
    const model = this.models.get(cardId);
    if (!model) return null;

    // Add to training data
    this.trainingData.push({
      cardId,
      price: newPrice,
      timestamp: new Date(),
    });

    // Retrain model periodically (every 30 data points)
    if (this.trainingData.filter(d => d.cardId === cardId).length % 30 === 0) {
      const cardData = this.trainingData.filter(d => d.cardId === cardId);
      const prices = cardData.map(d => d.price);
      return this.trainModel(cardId, prices);
    }

    return model;
  }

  /**
   * Get prediction accuracy statistics
   */
  getAccuracyStats() {
    const predictions = Array.from(this.predictions.values());
    if (predictions.length === 0) return null;

    const confidences = predictions.map(p => p.confidence);
    const avgConfidence = confidences.reduce((a, b) => a + b, 0) / confidences.length;

    return {
      totalPredictions: predictions.length,
      avgConfidence,
      maxConfidence: Math.max(...confidences),
      minConfidence: Math.min(...confidences),
      highConfidencePredictions: predictions.filter(p => p.confidence > 80).length,
    };
  }

  /**
   * Export prediction data
   */
  exportPredictionData(cardId) {
    const model = this.models.get(cardId);
    const predictions = this.getMultiplePredictions(cardId);

    return {
      cardId,
      model,
      predictions,
      exportedAt: new Date(),
    };
  }
}

export default new PredictivePricingService();
