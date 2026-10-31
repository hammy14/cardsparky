/**
 * Feedback Form Component
 * Task 1201: Form for submitting seller feedback
 */

import { useState } from 'react';

const FEEDBACK_CATEGORIES = {
  communication: 'Communication',
  shipping: 'Shipping Speed',
  item_accuracy: 'Item Accuracy',
  packaging: 'Packaging Quality'
};

export default function FeedbackForm({ sellerId, buyerId, orderId, onSubmitted }) {
  const [formData, setFormData] = useState({
    rating: 5,
    feedbackType: 'positive',
    title: '',
    comment: '',
    categories: {
      communication: 5,
      shipping: 5,
      item_accuracy: 5,
      packaging: 5
    },
    isAnonymous: false
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleRatingChange = (rating) => {
    setFormData((prev) => ({
      ...prev,
      rating,
      feedbackType:
        rating >= 4 ? 'positive' : rating === 3 ? 'neutral' : 'negative'
    }));
  };

  const handleCategoryChange = (category, rating) => {
    setFormData((prev) => ({
      ...prev,
      categories: {
        ...prev.categories,
        [category]: rating
      }
    }));
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!formData.title.trim()) {
      setError('Please enter a feedback title');
      return;
    }

    if (!formData.comment.trim()) {
      setError('Please enter your feedback');
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`/api/seller-feedback/${sellerId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          buyerId,
          orderId
        })
      });

      if (!response.ok) {
        throw new Error('Failed to submit feedback');
      }

      setSuccess(true);
      setTimeout(() => {
        onSubmitted();
      }, 1500);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="feedback-form success">
        <div className="success-message">
          <div className="success-icon">✅</div>
          <h3>Thank you for your feedback!</h3>
          <p>Your review has been submitted successfully.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="feedback-form">
      <div className="form-header">
        <h3>Share Your Experience</h3>
        <p>Help other buyers make informed decisions</p>
      </div>

      <form onSubmit={handleSubmit}>
        {error && <div className="form-error">{error}</div>}

        {/* Overall Rating */}
        <div className="form-section">
          <label>Overall Rating *</label>
          <div className="rating-selector">
            {[1, 2, 3, 4, 5].map((rating) => (
              <button
                key={rating}
                type="button"
                className={`star ${formData.rating >= rating ? 'active' : ''}`}
                onClick={() => handleRatingChange(rating)}
                title={`${rating} star${rating !== 1 ? 's' : ''}`}
              >
                ⭐
              </button>
            ))}
          </div>
          <div className="rating-label">
            {formData.rating === 5 && 'Excellent'}
            {formData.rating === 4 && 'Good'}
            {formData.rating === 3 && 'Average'}
            {formData.rating === 2 && 'Poor'}
            {formData.rating === 1 && 'Very Poor'}
          </div>
        </div>

        {/* Category Ratings */}
        <div className="form-section">
          <label>Rate by Category</label>
          <div className="category-ratings">
            {Object.entries(FEEDBACK_CATEGORIES).map(([key, label]) => (
              <div key={key} className="category-rating">
                <span className="category-label">{label}</span>
                <div className="rating-stars">
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <button
                      key={rating}
                      type="button"
                      className={`star ${formData.categories[key] >= rating ? 'active' : ''}`}
                      onClick={() => handleCategoryChange(key, rating)}
                    >
                      ⭐
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Title and Comment */}
        <div className="form-section">
          <label htmlFor="title">Feedback Title *</label>
          <input
            type="text"
            id="title"
            name="title"
            value={formData.title}
            onChange={handleInputChange}
            placeholder="Summarize your experience in a few words"
            maxLength="100"
            required
          />
        </div>

        <div className="form-section">
          <label htmlFor="comment">Your Feedback *</label>
          <textarea
            id="comment"
            name="comment"
            value={formData.comment}
            onChange={handleInputChange}
            placeholder="Share details about your experience with this seller..."
            rows="5"
            maxLength="1000"
            required
          />
          <div className="char-count">
            {formData.comment.length}/1000 characters
          </div>
        </div>

        {/* Anonymous Option */}
        <div className="form-section">
          <label className="checkbox">
            <input
              type="checkbox"
              name="isAnonymous"
              checked={formData.isAnonymous}
              onChange={handleInputChange}
            />
            <span>Post as anonymous</span>
          </label>
        </div>

        {/* Submit Button */}
        <div className="form-actions">
          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
          >
            {loading ? 'Submitting...' : 'Submit Feedback'}
          </button>
        </div>

        <div className="form-info">
          <p>
            ℹ️ Your feedback helps sellers improve and helps other buyers make informed decisions.
            Please be honest and constructive.
          </p>
        </div>
      </form>
    </div>
  );
}
