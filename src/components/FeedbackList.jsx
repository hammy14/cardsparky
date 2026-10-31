/**
 * Feedback List Component
 * Task 1201: Display list of seller feedback
 */

import { useState } from 'react';

export default function FeedbackList({ feedback, sellerId, onFeedbackUpdated }) {
  const [expandedFeedback, setExpandedFeedback] = useState(null);
  const [sellerResponses, setSellerResponses] = useState({});
  const [respondingTo, setRespondingTo] = useState(null);
  const [responseText, setResponseText] = useState('');

  const toggleExpanded = (feedbackId) => {
    setExpandedFeedback(expandedFeedback === feedbackId ? null : feedbackId);
  };

  const handleMarkHelpful = async (feedbackId, isHelpful) => {
    try {
      const response = await fetch(
        `/api/seller-feedback/${feedbackId}/helpful?helpful=${isHelpful}`,
        { method: 'POST' }
      );

      if (response.ok) {
        onFeedbackUpdated();
      }
    } catch (err) {
      console.error('Error marking feedback:', err);
    }
  };

  const handleAddResponse = async (feedbackId) => {
    if (!responseText.trim()) return;

    try {
      const response = await fetch(`/api/seller-feedback/${feedbackId}/response`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ response: responseText })
      });

      if (response.ok) {
        setSellerResponses((prev) => ({
          ...prev,
          [feedbackId]: responseText
        }));
        setResponseText('');
        setRespondingTo(null);
        onFeedbackUpdated();
      }
    } catch (err) {
      console.error('Error adding response:', err);
    }
  };

  const handleFlagFeedback = async (feedbackId) => {
    const reason = prompt('Why are you flagging this feedback?');
    if (!reason) return;

    try {
      const response = await fetch(`/api/seller-feedback/${feedbackId}/flag`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason })
      });

      if (response.ok) {
        onFeedbackUpdated();
      }
    } catch (err) {
      console.error('Error flagging feedback:', err);
    }
  };

  const getRatingColor = (rating) => {
    if (rating >= 4) return '#2ecc71';
    if (rating === 3) return '#f39c12';
    return '#e74c3c';
  };

  const getFeedbackTypeIcon = (type) => {
    switch (type) {
      case 'positive':
        return '👍';
      case 'neutral':
        return '👌';
      case 'negative':
        return '👎';
      default:
        return '💬';
    }
  };

  return (
    <div className="feedback-list">
      {feedback.map((item) => (
        <div key={item.id} className="feedback-item">
          <div className="feedback-header">
            <div className="feedback-meta">
              <div className="feedback-rating" style={{ color: getRatingColor(item.rating) }}>
                {'⭐'.repeat(item.rating)}
              </div>
              <div className="feedback-info">
                <div className="feedback-title">{item.title}</div>
                <div className="feedback-author">
                  {item.is_anonymous ? 'Anonymous' : `Buyer #${item.buyer_id}`}
                  {item.is_verified_purchase && <span className="verified-badge">✓ Verified Purchase</span>}
                </div>
                <div className="feedback-date">
                  {new Date(item.created_at).toLocaleDateString()}
                </div>
              </div>
            </div>

            <div className="feedback-type">
              <span className="type-icon">{getFeedbackTypeIcon(item.feedback_type)}</span>
              <span className="type-label">{item.feedback_type}</span>
            </div>
          </div>

          <div className="feedback-content">
            <p className="feedback-comment">{item.comment}</p>

            {item.categories && Object.keys(item.categories).length > 0 && (
              <div className="feedback-categories">
                {Object.entries(item.categories).map(([category, rating]) => (
                  <div key={category} className="category-item">
                    <span className="category-name">{category}</span>
                    <span className="category-rating">{'⭐'.repeat(rating)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Seller Response */}
          {(item.seller_response || sellerResponses[item.id]) && (
            <div className="seller-response">
              <div className="response-header">
                <span className="response-label">Seller Response</span>
                <span className="response-date">
                  {item.seller_response_date && new Date(item.seller_response_date).toLocaleDateString()}
                </span>
              </div>
              <p className="response-text">{item.seller_response || sellerResponses[item.id]}</p>
            </div>
          )}

          {/* Seller Response Form */}
          {!item.seller_response && respondingTo === item.id && (
            <div className="seller-response-form">
              <textarea
                value={responseText}
                onChange={(e) => setResponseText(e.target.value)}
                placeholder="Write your response to this feedback..."
                rows="3"
                maxLength="500"
              />
              <div className="response-actions">
                <button
                  className="btn-primary"
                  onClick={() => handleAddResponse(item.id)}
                  disabled={!responseText.trim()}
                >
                  Post Response
                </button>
                <button
                  className="btn-secondary"
                  onClick={() => {
                    setRespondingTo(null);
                    setResponseText('');
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="feedback-actions">
            <button
              className="action-btn"
              onClick={() => handleMarkHelpful(item.id, true)}
              title="Mark as helpful"
            >
              👍 Helpful ({item.helpful_count || 0})
            </button>

            <button
              className="action-btn"
              onClick={() => handleMarkHelpful(item.id, false)}
              title="Mark as unhelpful"
            >
              👎 ({item.unhelpful_count || 0})
            </button>

            {!item.seller_response && (
              <button
                className="action-btn"
                onClick={() => setRespondingTo(item.id)}
              >
                💬 Respond
              </button>
            )}

            <button
              className="action-btn danger"
              onClick={() => handleFlagFeedback(item.id)}
              title="Flag for moderation"
            >
              🚩 Flag
            </button>

            <button
              className="action-btn"
              onClick={() => toggleExpanded(item.id)}
            >
              {expandedFeedback === item.id ? '▼ Less' : '▶ More'}
            </button>
          </div>

          {expandedFeedback === item.id && (
            <div className="feedback-details">
              <div className="detail-item">
                <span className="label">Feedback ID:</span>
                <span className="value">{item.id}</span>
              </div>
              <div className="detail-item">
                <span className="label">Order ID:</span>
                <span className="value">{item.order_id || 'N/A'}</span>
              </div>
              <div className="detail-item">
                <span className="label">Status:</span>
                <span className="value">
                  {item.is_flagged ? '🚩 Flagged' : '✓ Active'}
                </span>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
