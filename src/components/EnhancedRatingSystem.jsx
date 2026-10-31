/**
 * Enhanced Rating System Component
 * Task 1331: Enhanced rating system UI
 */

import React, { useState, useEffect } from 'react';
import ratingService from '../services/ratingService';
import '../styles/enhancedRatingSystem.css';

const EnhancedRatingSystem = ({ itemId, userId }) => {
  const [activeTab, setActiveTab] = useState('ratings');
  const [ratings, setRatings] = useState([]);
  const [summary, setSummary] = useState(null);
  const [userRating, setUserRating] = useState(null);
  const [showRatingForm, setShowRatingForm] = useState(false);
  const [formData, setFormData] = useState({
    overallRating: 5,
    criteriaRatings: {},
    reviewText: '',
    title: ''
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [sortBy, setSortBy] = useState('recent');
  const [criteria, setCriteria] = useState([]);

  useEffect(() => {
    ratingService.initialize();
    loadData();
  }, [itemId, userId]);

  const loadData = () => {
    if (itemId) {
      const itemRatings = ratingService.getItemRatings(itemId, { sortBy });
      setRatings(itemRatings);

      const ratingSummary = ratingService.getItemRatingSummary(itemId);
      setSummary(ratingSummary);

      const userRatingData = ratingService.getUserRatingForItem(userId, itemId);
      setUserRating(userRatingData);
    }

    const ratingCriteria = ratingService.getRatingCriteria();
    setCriteria(ratingCriteria);
  };

  const handleFormChange = (e) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? parseInt(value) : value
    }));
  };

  const handleCriteriaChange = (criteriaId, value) => {
    setFormData(prev => ({
      ...prev,
      criteriaRatings: {
        ...prev.criteriaRatings,
        [criteriaId]: parseInt(value)
      }
    }));
  };

  const handleSubmitRating = async () => {
    setLoading(true);
    try {
      const rating = ratingService.submitRating(itemId, userId, formData);
      setMessage('Rating submitted successfully');
      setUserRating(rating);
      setShowRatingForm(false);
      setFormData({
        overallRating: 5,
        criteriaRatings: {},
        reviewText: '',
        title: ''
      });
      loadData();
    } catch (error) {
      setMessage(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkHelpful = (ratingId) => {
    ratingService.markHelpful(ratingId);
    loadData();
  };

  const handleMarkUnhelpful = (ratingId) => {
    ratingService.markUnhelpful(ratingId);
    loadData();
  };

  const handleReportRating = (ratingId) => {
    const reason = prompt('Please provide a reason for reporting this rating:');
    if (reason) {
      ratingService.reportRating(ratingId, reason);
      setMessage('Rating reported successfully');
    }
  };

  const renderRatingSummary = () => {
    if (!summary) return null;

    return (
      <div className="rating-summary">
        <div className="summary-header">
          <div className="average-rating">
            <div className="rating-number">{summary.averageRating}</div>
            <div className="rating-stars">
              {[...Array(5)].map((_, i) => (
                <span
                  key={i}
                  className={`star ${i < Math.round(summary.averageRating) ? 'filled' : ''}`}
                >
                  ★
                </span>
              ))}
            </div>
            <div className="rating-count">Based on {summary.totalRatings} ratings</div>
          </div>

          <div className="rating-distribution">
            {[5, 4, 3, 2, 1].map(rating => (
              <div key={rating} className="distribution-row">
                <span className="rating-label">{rating} ★</span>
                <div className="distribution-bar">
                  <div
                    className="distribution-fill"
                    style={{
                      width: `${(summary.ratingDistribution[rating] / summary.totalRatings) * 100}%`
                    }}
                  />
                </div>
                <span className="distribution-count">
                  {summary.ratingDistribution[rating]}
                </span>
              </div>
            ))}
          </div>

          <div className="recommendation-info">
            <p className="recommendation-text">
              {summary.recommendationPercentage}% of customers recommend this item
            </p>
          </div>
        </div>

        {criteria.length > 0 && (
          <div className="criteria-breakdown">
            <h3>Rating Breakdown</h3>
            {criteria.map(c => (
              <div key={c.id} className="criteria-item">
                <span className="criteria-name">{c.name}</span>
                <div className="criteria-rating">
                  {[...Array(5)].map((_, i) => (
                    <span
                      key={i}
                      className={`star ${i < Math.round(summary.criteriaAverages[c.id] || 0) ? 'filled' : ''}`}
                    >
                      ★
                    </span>
                  ))}
                  <span className="criteria-value">
                    {(summary.criteriaAverages[c.id] || 0).toFixed(1)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderRatingForm = () => {
    if (!showRatingForm) return null;

    return (
      <div className="rating-form-container">
        <div className="rating-form">
          <div className="form-header">
            <h3>Write a Review</h3>
            <button
              className="close-btn"
              onClick={() => setShowRatingForm(false)}
            >
              ×
            </button>
          </div>

          <div className="form-body">
            <div className="form-group">
              <label>Overall Rating</label>
              <div className="rating-input">
                {[1, 2, 3, 4, 5].map(rating => (
                  <label key={rating} className="star-label">
                    <input
                      type="radio"
                      name="overallRating"
                      value={rating}
                      checked={formData.overallRating === rating}
                      onChange={handleFormChange}
                    />
                    <span className={`star ${rating <= formData.overallRating ? 'filled' : ''}`}>
                      ★
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {criteria.length > 0 && (
              <div className="form-group">
                <label>Rate by Criteria</label>
                {criteria.map(c => (
                  <div key={c.id} className="criteria-rating-input">
                    <label>{c.name}</label>
                    <select
                      value={formData.criteriaRatings[c.id] || 5}
                      onChange={(e) => handleCriteriaChange(c.id, e.target.value)}
                    >
                      <option value="1">1 - Poor</option>
                      <option value="2">2 - Fair</option>
                      <option value="3">3 - Good</option>
                      <option value="4">4 - Very Good</option>
                      <option value="5">5 - Excellent</option>
                    </select>
                  </div>
                ))}
              </div>
            )}

            <div className="form-group">
              <label>Review Title</label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleFormChange}
                placeholder="Summarize your experience"
                maxLength="100"
              />
            </div>

            <div className="form-group">
              <label>Review Text</label>
              <textarea
                name="reviewText"
                value={formData.reviewText}
                onChange={handleFormChange}
                placeholder="Share your experience with this item"
                rows="6"
                maxLength="1000"
              />
              <div className="char-count">
                {formData.reviewText.length}/1000
              </div>
            </div>
          </div>

          <div className="form-footer">
            <button
              className="btn btn-secondary"
              onClick={() => setShowRatingForm(false)}
            >
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={handleSubmitRating}
              disabled={loading}
            >
              {loading ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderRatingsList = () => {
    return (
      <div className="ratings-list">
        <div className="ratings-header">
          <h3>Customer Reviews</h3>
          <div className="ratings-controls">
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                const sorted = ratingService.getItemRatings(itemId, { sortBy: e.target.value });
                setRatings(sorted);
              }}
              className="sort-select"
            >
              <option value="recent">Most Recent</option>
              <option value="helpful">Most Helpful</option>
              <option value="rating_high">Highest Rating</option>
              <option value="rating_low">Lowest Rating</option>
            </select>
            {!userRating && (
              <button
                className="btn btn-primary"
                onClick={() => setShowRatingForm(true)}
              >
                Write a Review
              </button>
            )}
          </div>
        </div>

        {ratings.length === 0 ? (
          <p className="empty-state">No reviews yet</p>
        ) : (
          ratings.map(rating => (
            <div key={rating.id} className="rating-item">
              <div className="rating-header">
                <div className="rating-info">
                  <div className="rating-stars">
                    {[...Array(5)].map((_, i) => (
                      <span
                        key={i}
                        className={`star ${i < rating.overallRating ? 'filled' : ''}`}
                      >
                        ★
                      </span>
                    ))}
                  </div>
                  <h4>{rating.title}</h4>
                  {rating.verified && (
                    <span className="verified-badge">✓ Verified Purchase</span>
                  )}
                </div>
                <div className="rating-meta">
                  <span className="rating-date">
                    {new Date(rating.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              <p className="rating-text">{rating.reviewText}</p>

              {rating.images && rating.images.length > 0 && (
                <div className="rating-images">
                  {rating.images.map((image, idx) => (
                    <img key={idx} src={image} alt={`Review ${idx}`} />
                  ))}
                </div>
              )}

              <div className="rating-footer">
                <div className="helpful-votes">
                  <button
                    className="helpful-btn"
                    onClick={() => handleMarkHelpful(rating.id)}
                  >
                    👍 Helpful ({rating.helpful})
                  </button>
                  <button
                    className="unhelpful-btn"
                    onClick={() => handleMarkUnhelpful(rating.id)}
                  >
                    👎 Not Helpful ({rating.unhelpful})
                  </button>
                </div>
                <button
                  className="report-btn"
                  onClick={() => handleReportRating(rating.id)}
                >
                  Report
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    );
  };

  return (
    <div className="enhanced-rating-system">
      <div className="rating-container">
        {message && (
          <div className={`message ${message.includes('Error') ? 'error' : 'success'}`}>
            {message}
          </div>
        )}

        <div className="rating-tabs">
          <button
            className={`tab-btn ${activeTab === 'ratings' ? 'active' : ''}`}
            onClick={() => setActiveTab('ratings')}
          >
            Ratings & Reviews
          </button>
        </div>

        {activeTab === 'ratings' && (
          <div className="rating-content">
            {renderRatingSummary()}
            {renderRatingsList()}
          </div>
        )}

        {renderRatingForm()}
      </div>
    </div>
  );
};

export default EnhancedRatingSystem;
