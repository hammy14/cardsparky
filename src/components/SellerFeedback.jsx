/**
 * Seller Feedback Component
 * Task 1201: Display and manage seller feedback and reviews
 */

import { useState, useEffect } from 'react';
import FeedbackForm from './FeedbackForm';
import FeedbackList from './FeedbackList';
import '../styles/sellerFeedback.css';

export default function SellerFeedback({ sellerId, buyerId, orderId, showForm = false }) {
  const [feedback, setFeedback] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showFeedbackForm, setShowFeedbackForm] = useState(showForm);
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [sortBy, setSortBy] = useState('recent');

  useEffect(() => {
    if (sellerId) {
      fetchFeedback();
      fetchSummary();
    }
  }, [sellerId, selectedFilter, sortBy]);

  const fetchFeedback = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        filter: selectedFilter,
        sort: sortBy
      });

      const response = await fetch(`/api/seller-feedback/${sellerId}?${params}`);

      if (!response.ok) {
        throw new Error('Failed to fetch feedback');
      }

      const data = await response.json();
      setFeedback(data.feedback || []);
    } catch (err) {
      setError(err.message);
      console.error('Error fetching feedback:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSummary = async () => {
    try {
      const response = await fetch(`/api/seller-feedback/${sellerId}/summary`);

      if (response.ok) {
        const data = await response.json();
        setSummary(data);
      }
    } catch (err) {
      console.error('Error fetching summary:', err);
    }
  };

  const handleFeedbackSubmitted = () => {
    setShowFeedbackForm(false);
    fetchFeedback();
    fetchSummary();
  };

  const handleFeedbackUpdated = () => {
    fetchFeedback();
    fetchSummary();
  };

  if (loading && !summary) {
    return <div className="seller-feedback loading">Loading feedback...</div>;
  }

  return (
    <div className="seller-feedback">
      <div className="feedback-header">
        <h2>Seller Feedback & Reviews</h2>
        {buyerId && orderId && (
          <button
            className="btn-primary"
            onClick={() => setShowFeedbackForm(!showFeedbackForm)}
          >
            {showFeedbackForm ? 'Cancel' : '✍️ Leave Feedback'}
          </button>
        )}
      </div>

      {error && <div className="error-message">{error}</div>}

      {/* Feedback Summary */}
      {summary && (
        <div className="feedback-summary">
          <div className="summary-card">
            <div className="summary-rating">
              <div className="rating-number">{summary.average_rating?.toFixed(1) || 'N/A'}</div>
              <div className="rating-stars">
                {'⭐'.repeat(Math.round(summary.average_rating || 0))}
              </div>
              <div className="rating-count">{summary.total_feedback_count || 0} reviews</div>
            </div>
          </div>

          <div className="summary-card">
            <div className="summary-item">
              <span className="label">Positive</span>
              <span className="value positive">{summary.positive_count || 0}</span>
            </div>
            <div className="summary-item">
              <span className="label">Neutral</span>
              <span className="value neutral">{summary.neutral_count || 0}</span>
            </div>
            <div className="summary-item">
              <span className="label">Negative</span>
              <span className="value negative">{summary.negative_count || 0}</span>
            </div>
          </div>

          <div className="summary-card">
            <div className="category-ratings">
              <div className="category-item">
                <span className="category-name">Communication</span>
                <span className="category-rating">{summary.communication_rating?.toFixed(1) || 'N/A'}</span>
              </div>
              <div className="category-item">
                <span className="category-name">Shipping</span>
                <span className="category-rating">{summary.shipping_rating?.toFixed(1) || 'N/A'}</span>
              </div>
              <div className="category-item">
                <span className="category-name">Item Accuracy</span>
                <span className="category-rating">{summary.item_accuracy_rating?.toFixed(1) || 'N/A'}</span>
              </div>
              <div className="category-item">
                <span className="category-name">Packaging</span>
                <span className="category-rating">{summary.packaging_rating?.toFixed(1) || 'N/A'}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Feedback Form */}
      {showFeedbackForm && (
        <FeedbackForm
          sellerId={sellerId}
          buyerId={buyerId}
          orderId={orderId}
          onSubmitted={handleFeedbackSubmitted}
        />
      )}

      {/* Feedback Filters and Sort */}
      <div className="feedback-controls">
        <div className="filter-group">
          <label>Filter by:</label>
          <select value={selectedFilter} onChange={(e) => setSelectedFilter(e.target.value)}>
            <option value="all">All Feedback</option>
            <option value="positive">Positive</option>
            <option value="neutral">Neutral</option>
            <option value="negative">Negative</option>
          </select>
        </div>

        <div className="sort-group">
          <label>Sort by:</label>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="recent">Most Recent</option>
            <option value="oldest">Oldest</option>
            <option value="highest">Highest Rating</option>
            <option value="lowest">Lowest Rating</option>
            <option value="helpful">Most Helpful</option>
          </select>
        </div>
      </div>

      {/* Feedback List */}
      {feedback.length > 0 ? (
        <FeedbackList
          feedback={feedback}
          sellerId={sellerId}
          onFeedbackUpdated={handleFeedbackUpdated}
        />
      ) : (
        <div className="empty-state">
          <p>No feedback yet. Be the first to leave a review!</p>
        </div>
      )}
    </div>
  );
}
