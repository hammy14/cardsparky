/**
 * Seller Badges Component
 * Task 1199: Display seller badges (New, Verified, Gold Star, Certified)
 */

import { useState, useEffect } from 'react';
import '../styles/sellerBadges.css';

const BADGE_CONFIG = {
  new: {
    icon: '🆕',
    label: 'New Seller',
    color: '#3498db',
    description: 'Recently joined seller'
  },
  verified: {
    icon: '✅',
    label: 'Verified',
    color: '#2ecc71',
    description: 'Identity and address verified'
  },
  gold_star: {
    icon: '⭐',
    label: 'Gold Star',
    color: '#f39c12',
    description: 'Excellent seller with high ratings'
  },
  certified: {
    icon: '🏆',
    label: 'Certified',
    color: '#9b59b6',
    description: 'Top-tier certified seller'
  }
};

export default function SellerBadges({ sellerId, showDetails = false, size = 'medium' }) {
  const [badges, setBadges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedBadge, setSelectedBadge] = useState(null);

  useEffect(() => {
    if (sellerId) {
      fetchBadges();
    }
  }, [sellerId]);

  const fetchBadges = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/seller-badges/${sellerId}`);

      if (!response.ok) {
        throw new Error('Failed to fetch badges');
      }

      const data = await response.json();
      setBadges(data);
    } catch (err) {
      setError(err.message);
      console.error('Error fetching badges:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="seller-badges loading">Loading badges...</div>;
  }

  if (error) {
    return <div className="seller-badges error">{error}</div>;
  }

  if (badges.length === 0) {
    return <div className="seller-badges empty">No badges earned yet</div>;
  }

  const sizeClass = `size-${size}`;

  return (
    <div className={`seller-badges ${sizeClass}`}>
      <div className="badges-container">
        {badges.map((badge) => {
          const config = BADGE_CONFIG[badge.badge_type];
          if (!config) return null;

          return (
            <div
              key={badge.id}
              className="badge-item"
              style={{ borderColor: config.color }}
              onClick={() => showDetails && setSelectedBadge(badge)}
              title={config.description}
            >
              <div className="badge-icon" style={{ color: config.color }}>
                {config.icon}
              </div>
              <div className="badge-label">{config.label}</div>
              {badge.expires_date && (
                <div className="badge-expiry">
                  Expires: {new Date(badge.expires_date).toLocaleDateString()}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {showDetails && selectedBadge && (
        <BadgeDetails
          badge={selectedBadge}
          config={BADGE_CONFIG[selectedBadge.badge_type]}
          onClose={() => setSelectedBadge(null)}
        />
      )}
    </div>
  );
}

/**
 * Badge Display Component - for showing badges on listings
 */
export function BadgeDisplay({ sellerId, compact = false }) {
  const [badges, setBadges] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (sellerId) {
      fetchBadges();
    }
  }, [sellerId]);

  const fetchBadges = async () => {
    try {
      const response = await fetch(`/api/seller-badges/${sellerId}`);
      if (response.ok) {
        const data = await response.json();
        setBadges(data);
      }
    } catch (err) {
      console.error('Error fetching badges:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading || badges.length === 0) {
    return null;
  }

  if (compact) {
    return (
      <div className="badge-display compact">
        {badges.map((badge) => {
          const config = BADGE_CONFIG[badge.badge_type];
          return (
            <span
              key={badge.id}
              className="badge-compact"
              style={{ backgroundColor: config.color }}
              title={config.description}
            >
              {config.icon}
            </span>
          );
        })}
      </div>
    );
  }

  return (
    <div className="badge-display">
      {badges.map((badge) => {
        const config = BADGE_CONFIG[badge.badge_type];
        return (
          <div key={badge.id} className="badge-display-item">
            <span className="badge-icon">{config.icon}</span>
            <span className="badge-text">{config.label}</span>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Badge Details Modal
 */
function BadgeDetails({ badge, config, onClose }) {
  const [requirements, setRequirements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRequirements();
  }, [badge.badge_type]);

  const fetchRequirements = async () => {
    try {
      const response = await fetch(`/api/seller-badges/requirements/${badge.badge_type}`);
      if (response.ok) {
        const data = await response.json();
        setRequirements(data);
      }
    } catch (err) {
      console.error('Error fetching requirements:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="badge-details-modal">
      <div className="modal-overlay" onClick={onClose} />
      <div className="modal-content">
        <button className="close-btn" onClick={onClose}>✕</button>

        <div className="modal-header">
          <div className="badge-icon-large" style={{ color: config.color }}>
            {config.icon}
          </div>
          <h2>{config.label}</h2>
          <p className="badge-description">{config.description}</p>
        </div>

        <div className="modal-body">
          <div className="badge-info">
            <div className="info-item">
              <span className="label">Earned:</span>
              <span className="value">{new Date(badge.earned_date).toLocaleDateString()}</span>
            </div>

            {badge.expires_date && (
              <div className="info-item">
                <span className="label">Expires:</span>
                <span className="value">{new Date(badge.expires_date).toLocaleDateString()}</span>
              </div>
            )}
          </div>

          {!loading && requirements.length > 0 && (
            <div className="requirements-section">
              <h3>Requirements</h3>
              <ul className="requirements-list">
                {requirements.map((req, idx) => (
                  <li key={idx}>
                    <span className="requirement-name">{req.requirement_name}</span>
                    <span className="requirement-value">{req.requirement_value}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
