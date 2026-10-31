/**
 * Verified Seller Filter Component
 * Task 1202: Filter listings by seller verification status
 */

import { useState, useEffect } from 'react';
import '../styles/verifiedSellerFilter.css';

export default function VerifiedSellerFilter({ onFilterChange, userId }) {
  const [filters, setFilters] = useState({
    requireVerifiedOnly: false,
    minVerificationScore: 0,
    minFeedbackPercentage: 0,
    maxReturnRate: 100,
    minResponseTimeHours: 0,
    preferredBadges: [],
    excludeSellers: []
  });

  const [badges, setBadges] = useState([
    { id: 'verified', label: 'Verified' },
    { id: 'top_rated', label: 'Top Rated' },
    { id: 'fast_shipper', label: 'Fast Shipper' },
    { id: 'responsive', label: 'Responsive' },
    { id: 'trusted', label: 'Trusted' },
    { id: 'expert', label: 'Expert' }
  ]);

  const [loading, setLoading] = useState(false);
  const [savedPreferences, setSavedPreferences] = useState(false);

  // Load user preferences on mount
  useEffect(() => {
    if (userId) {
      loadUserPreferences();
    }
  }, [userId]);

  const loadUserPreferences = async () => {
    try {
      const response = await fetch(`/api/seller-filter/preferences?userId=${userId}`);
      if (response.ok) {
        const prefs = await response.json();
        if (prefs) {
          setFilters({
            requireVerifiedOnly: prefs.require_verified_only || false,
            minVerificationScore: prefs.min_verification_score || 0,
            minFeedbackPercentage: prefs.min_feedback_percentage || 0,
            maxReturnRate: prefs.max_return_rate || 100,
            minResponseTimeHours: prefs.min_response_time_hours || 0,
            preferredBadges: prefs.preferred_badges ? JSON.parse(prefs.preferred_badges) : [],
            excludeSellers: prefs.exclude_sellers ? JSON.parse(prefs.exclude_sellers) : []
          });
        }
      }
    } catch (error) {
      console.error('Error loading preferences:', error);
    }
  };

  const handleFilterChange = (field, value) => {
    const newFilters = { ...filters, [field]: value };
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  const handleBadgeToggle = (badgeId) => {
    const newBadges = filters.preferredBadges.includes(badgeId)
      ? filters.preferredBadges.filter(b => b !== badgeId)
      : [...filters.preferredBadges, badgeId];
    handleFilterChange('preferredBadges', newBadges);
  };

  const handleSavePreferences = async () => {
    if (!userId) return;

    try {
      setLoading(true);
      const response = await fetch(`/api/seller-filter/preferences?userId=${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          require_verified_only: filters.requireVerifiedOnly,
          min_verification_score: filters.minVerificationScore,
          min_feedback_percentage: filters.minFeedbackPercentage,
          max_return_rate: filters.maxReturnRate,
          min_response_time_hours: filters.minResponseTimeHours,
          preferred_badges: filters.preferredBadges,
          exclude_sellers: filters.excludeSellers
        })
      });

      if (response.ok) {
        setSavedPreferences(true);
        setTimeout(() => setSavedPreferences(false), 3000);
      }
    } catch (error) {
      console.error('Error saving preferences:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleResetFilters = () => {
    const defaultFilters = {
      requireVerifiedOnly: false,
      minVerificationScore: 0,
      minFeedbackPercentage: 0,
      maxReturnRate: 100,
      minResponseTimeHours: 0,
      preferredBadges: [],
      excludeSellers: []
    };
    setFilters(defaultFilters);
    onFilterChange(defaultFilters);
  };

  return (
    <div className="verified-seller-filter">
      <div className="filter-header">
        <h3>🛡️ Seller Filters</h3>
        <button className="btn-reset" onClick={handleResetFilters}>
          Reset
        </button>
      </div>

      {/* Verified Only Toggle */}
      <div className="filter-section">
        <label className="filter-label">
          <input
            type="checkbox"
            checked={filters.requireVerifiedOnly}
            onChange={(e) => handleFilterChange('requireVerifiedOnly', e.target.checked)}
          />
          <span>Verified Sellers Only</span>
        </label>
      </div>

      {/* Verification Score */}
      <div className="filter-section">
        <label className="filter-label">
          Minimum Verification Score: <strong>{filters.minVerificationScore}</strong>
        </label>
        <input
          type="range"
          min="0"
          max="100"
          value={filters.minVerificationScore}
          onChange={(e) => handleFilterChange('minVerificationScore', parseInt(e.target.value))}
          className="filter-slider"
        />
      </div>

      {/* Feedback Percentage */}
      <div className="filter-section">
        <label className="filter-label">
          Minimum Positive Feedback: <strong>{filters.minFeedbackPercentage}%</strong>
        </label>
        <input
          type="range"
          min="0"
          max="100"
          value={filters.minFeedbackPercentage}
          onChange={(e) => handleFilterChange('minFeedbackPercentage', parseInt(e.target.value))}
          className="filter-slider"
        />
      </div>

      {/* Return Rate */}
      <div className="filter-section">
        <label className="filter-label">
          Maximum Return Rate: <strong>{filters.maxReturnRate}%</strong>
        </label>
        <input
          type="range"
          min="0"
          max="100"
          value={filters.maxReturnRate}
          onChange={(e) => handleFilterChange('maxReturnRate', parseInt(e.target.value))}
          className="filter-slider"
        />
      </div>

      {/* Response Time */}
      <div className="filter-section">
        <label className="filter-label">
          Maximum Response Time: <strong>{filters.minResponseTimeHours}h</strong>
        </label>
        <input
          type="range"
          min="0"
          max="72"
          step="6"
          value={filters.minResponseTimeHours}
          onChange={(e) => handleFilterChange('minResponseTimeHours', parseInt(e.target.value))}
          className="filter-slider"
        />
      </div>

      {/* Preferred Badges */}
      <div className="filter-section">
        <label className="filter-label">Preferred Badges</label>
        <div className="badges-grid">
          {badges.map(badge => (
            <button
              key={badge.id}
              className={`badge-button ${filters.preferredBadges.includes(badge.id) ? 'active' : ''}`}
              onClick={() => handleBadgeToggle(badge.id)}
            >
              {badge.label}
            </button>
          ))}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="filter-actions">
        <button
          className="btn-save"
          onClick={handleSavePreferences}
          disabled={loading}
        >
          {loading ? 'Saving...' : '💾 Save Preferences'}
        </button>
        {savedPreferences && (
          <span className="success-message">✓ Preferences saved</span>
        )}
      </div>

      {/* Filter Summary */}
      <div className="filter-summary">
        <h4>Active Filters:</h4>
        <ul>
          {filters.requireVerifiedOnly && <li>✓ Verified sellers only</li>}
          {filters.minVerificationScore > 0 && <li>✓ Score ≥ {filters.minVerificationScore}</li>}
          {filters.minFeedbackPercentage > 0 && <li>✓ Feedback ≥ {filters.minFeedbackPercentage}%</li>}
          {filters.maxReturnRate < 100 && <li>✓ Return rate ≤ {filters.maxReturnRate}%</li>}
          {filters.minResponseTimeHours > 0 && <li>✓ Response time ≤ {filters.minResponseTimeHours}h</li>}
          {filters.preferredBadges.length > 0 && <li>✓ {filters.preferredBadges.length} badge(s) selected</li>}
        </ul>
      </div>
    </div>
  );
}
