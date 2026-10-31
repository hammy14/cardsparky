/**
 * Seller Metrics Dashboard Component
 * Task 1203: Display seller performance metrics and analytics
 */

import { useState, useEffect } from 'react';
import '../styles/sellerMetrics.css';

export default function SellerMetrics({ sellerId }) {
  const [metrics, setMetrics] = useState(null);
  const [categoryPerformance, setCategoryPerformance] = useState([]);
  const [trends, setTrends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState(30);

  useEffect(() => {
    if (sellerId) {
      fetchMetrics();
    }
  }, [sellerId, selectedPeriod]);

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      const [metricsRes, categoryRes, trendsRes] = await Promise.all([
        fetch(`/api/seller-metrics/${sellerId}`),
        fetch(`/api/seller-metrics/${sellerId}/categories`),
        fetch(`/api/seller-metrics/${sellerId}/trends?days=${selectedPeriod}`)
      ]);

      if (metricsRes.ok) {
        const data = await metricsRes.json();
        setMetrics(data);
      }

      if (categoryRes.ok) {
        const data = await categoryRes.json();
        setCategoryPerformance(data);
      }

      if (trendsRes.ok) {
        const data = await trendsRes.json();
        setTrends(data);
      }
    } catch (err) {
      setError('Failed to load metrics');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="seller-metrics loading">Loading metrics...</div>;
  }

  if (error) {
    return <div className="seller-metrics error">{error}</div>;
  }

  if (!metrics) {
    return <div className="seller-metrics empty">No metrics available</div>;
  }

  const healthScore = calculateHealthScore(metrics);

  return (
    <div className="seller-metrics">
      <div className="metrics-header">
        <h2>📊 Seller Metrics Dashboard</h2>
        <div className="period-selector">
          <select value={selectedPeriod} onChange={(e) => setSelectedPeriod(parseInt(e.target.value))}>
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
            <option value={365}>Last year</option>
          </select>
        </div>
      </div>

      {/* Health Score Card */}
      <div className="health-score-card">
        <div className="score-circle">
          <div className="score-value">{healthScore}</div>
          <div className="score-label">Health Score</div>
        </div>
        <div className="score-breakdown">
          <div className="score-item">
            <span className="label">Rating</span>
            <span className="value">{metrics.average_rating?.toFixed(2) || 'N/A'}/5</span>
          </div>
          <div className="score-item">
            <span className="label">Response Rate</span>
            <span className="value">{metrics.response_rate?.toFixed(1) || 'N/A'}%</span>
          </div>
          <div className="score-item">
            <span className="label">Return Rate</span>
            <span className="value">{metrics.return_rate?.toFixed(1) || 'N/A'}%</span>
          </div>
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-icon">📦</div>
          <div className="metric-content">
            <div className="metric-label">Total Listings</div>
            <div className="metric-value">{metrics.total_listings || 0}</div>
            <div className="metric-detail">Active: {metrics.active_listings || 0}</div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon">💰</div>
          <div className="metric-content">
            <div className="metric-label">Total Revenue</div>
            <div className="metric-value">${(metrics.total_revenue || 0).toFixed(2)}</div>
            <div className="metric-detail">Avg: ${(metrics.average_price || 0).toFixed(2)}</div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon">⭐</div>
          <div className="metric-content">
            <div className="metric-label">Average Rating</div>
            <div className="metric-value">{(metrics.average_rating || 0).toFixed(2)}</div>
            <div className="metric-detail">{metrics.total_reviews || 0} reviews</div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon">📈</div>
          <div className="metric-content">
            <div className="metric-label">Items Sold</div>
            <div className="metric-value">{metrics.total_items_sold || 0}</div>
            <div className="metric-detail">Satisfaction: {metrics.customer_satisfaction_score?.toFixed(1) || 'N/A'}%</div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon">⏱️</div>
          <div className="metric-content">
            <div className="metric-label">Response Time</div>
            <div className="metric-value">{metrics.average_response_time_hours || 0}h</div>
            <div className="metric-detail">Rate: {metrics.response_rate?.toFixed(1) || 'N/A'}%</div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon">🚚</div>
          <div className="metric-content">
            <div className="metric-label">Shipping Performance</div>
            <div className="metric-value">{metrics.on_time_shipping_percentage?.toFixed(1) || 'N/A'}%</div>
            <div className="metric-detail">Avg: {metrics.average_shipping_time_days || 0} days</div>
          </div>
        </div>
      </div>

      {/* Feedback Breakdown */}
      <div className="feedback-section">
        <h3>📝 Feedback Breakdown</h3>
        <div className="feedback-bars">
          <div className="feedback-bar">
            <div className="bar-label">Positive</div>
            <div className="bar-container">
              <div
                className="bar-fill positive"
                style={{ width: `${(metrics.positive_reviews / metrics.total_reviews) * 100 || 0}%` }}
              />
            </div>
            <div className="bar-value">{metrics.positive_reviews || 0}</div>
          </div>

          <div className="feedback-bar">
            <div className="bar-label">Neutral</div>
            <div className="bar-container">
              <div
                className="bar-fill neutral"
                style={{ width: `${(metrics.neutral_reviews / metrics.total_reviews) * 100 || 0}%` }}
              />
            </div>
            <div className="bar-value">{metrics.neutral_reviews || 0}</div>
          </div>

          <div className="feedback-bar">
            <div className="bar-label">Negative</div>
            <div className="bar-container">
              <div
                className="bar-fill negative"
                style={{ width: `${(metrics.negative_reviews / metrics.total_reviews) * 100 || 0}%` }}
              />
            </div>
            <div className="bar-value">{metrics.negative_reviews || 0}</div>
          </div>
        </div>
      </div>

      {/* Performance Trends */}
      {trends.length > 0 && (
        <div className="trends-section">
          <h3>📊 Performance Trends ({selectedPeriod} days)</h3>
          <div className="trends-list">
            {trends.map((trend, idx) => (
              <div key={idx} className="trend-item">
                <div className="trend-metric">{trend.metricType.replace(/_/g, ' ')}</div>
                <div className={`trend-direction ${trend.trendDirection}`}>
                  {trend.trendDirection === 'up' && '📈'}
                  {trend.trendDirection === 'down' && '📉'}
                  {trend.trendDirection === 'stable' && '➡️'}
                  {trend.percentageChange.toFixed(1)}%
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Category Performance */}
      {categoryPerformance.length > 0 && (
        <div className="category-section">
          <h3>🏷️ Category Performance</h3>
          <div className="category-table">
            <div className="table-header">
              <div className="col-category">Category</div>
              <div className="col-listings">Listings</div>
              <div className="col-sold">Sold</div>
              <div className="col-revenue">Revenue</div>
              <div className="col-rating">Rating</div>
            </div>
            {categoryPerformance.map((cat, idx) => (
              <div key={idx} className="table-row">
                <div className="col-category">{cat.category}</div>
                <div className="col-listings">{cat.listings_count}</div>
                <div className="col-sold">{cat.sold_count}</div>
                <div className="col-revenue">${(cat.total_revenue || 0).toFixed(2)}</div>
                <div className="col-rating">{(cat.average_rating || 0).toFixed(2)}⭐</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function calculateHealthScore(metrics) {
  if (!metrics) return 0;

  let score = 0;
  let weightedSum = 0;
  let totalWeight = 0;

  // Rating (30% weight)
  if (metrics.average_rating) {
    score += (metrics.average_rating / 5) * 30;
    weightedSum += (metrics.average_rating / 5) * 30;
    totalWeight += 30;
  }

  // Response rate (20% weight)
  if (metrics.response_rate !== undefined) {
    score += (metrics.response_rate / 100) * 20;
    weightedSum += (metrics.response_rate / 100) * 20;
    totalWeight += 20;
  }

  // Return rate (20% weight) - lower is better
  if (metrics.return_rate !== undefined) {
    score += (1 - Math.min(metrics.return_rate / 100, 1)) * 20;
    weightedSum += (1 - Math.min(metrics.return_rate / 100, 1)) * 20;
    totalWeight += 20;
  }

  // On-time shipping (15% weight)
  if (metrics.on_time_shipping_percentage !== undefined) {
    score += (metrics.on_time_shipping_percentage / 100) * 15;
    weightedSum += (metrics.on_time_shipping_percentage / 100) * 15;
    totalWeight += 15;
  }

  // Dispute rate (15% weight) - lower is better
  if (metrics.dispute_rate !== undefined) {
    score += (1 - Math.min(metrics.dispute_rate / 100, 1)) * 15;
    weightedSum += (1 - Math.min(metrics.dispute_rate / 100, 1)) * 15;
    totalWeight += 15;
  }

  return totalWeight > 0 ? Math.round((weightedSum / totalWeight) * 100) : 0;
}
