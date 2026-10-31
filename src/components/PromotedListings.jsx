/**
 * Promoted Listings Component
 * Task 1206: Manage and track promoted listings
 */

import { useState, useEffect } from 'react';
import '../styles/promotedListings.css';

export default function PromotedListings({ sellerId }) {
  const [promotedListings, setPromotedListings] = useState([]);
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('active');
  const [showPackages, setShowPackages] = useState(false);

  useEffect(() => {
    if (sellerId) {
      fetchData();
    }
  }, [sellerId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [listingsRes, packagesRes] = await Promise.all([
        fetch(`/api/promotions/listings?sellerId=${sellerId}`),
        fetch('/api/promotions/packages')
      ]);

      if (listingsRes.ok) {
        const data = await listingsRes.json();
        setPromotedListings(data);
      }

      if (packagesRes.ok) {
        const data = await packagesRes.json();
        setPackages(data);
      }
    } catch (err) {
      setError('Failed to load promoted listings');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePromote = async (listingId, packageId) => {
    try {
      const response = await fetch('/api/promotions/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sellerId,
          listingId,
          packageId
        })
      });

      if (response.ok) {
        alert('Listing promoted successfully!');
        fetchData();
        setShowPackages(false);
      }
    } catch (error) {
      console.error('Error promoting listing:', error);
      alert('Failed to promote listing');
    }
  };

  const handleCancelPromotion = async (promotedListingId) => {
    if (!window.confirm('Cancel this promotion?')) return;

    try {
      const response = await fetch(`/api/promotions/${promotedListingId}/cancel`, {
        method: 'PUT'
      });

      if (response.ok) {
        alert('Promotion cancelled');
        fetchData();
      }
    } catch (error) {
      console.error('Error cancelling promotion:', error);
      alert('Failed to cancel promotion');
    }
  };

  if (loading) {
    return <div className="promoted-listings loading">Loading...</div>;
  }

  if (error) {
    return <div className="promoted-listings error">{error}</div>;
  }

  const activeListings = promotedListings.filter(p => p.promotion_status === 'active');
  const expiredListings = promotedListings.filter(p => p.promotion_status === 'expired');
  const pausedListings = promotedListings.filter(p => p.promotion_status === 'paused');

  const displayListings = activeTab === 'active' ? activeListings : activeTab === 'expired' ? expiredListings : pausedListings;

  return (
    <div className="promoted-listings">
      <div className="listings-header">
        <h2>📢 Promoted Listings</h2>
        <button className="btn-promote" onClick={() => setShowPackages(!showPackages)}>
          + Promote Listing
        </button>
      </div>

      {/* Promotion Packages */}
      {showPackages && (
        <div className="packages-section">
          <h3>Choose a Promotion Package</h3>
          <div className="packages-grid">
            {packages.map((pkg) => (
              <div key={pkg.id} className="package-card">
                <div className="package-header">
                  <h4>{pkg.package_name}</h4>
                  <div className="package-type">{pkg.package_type}</div>
                </div>

                <div className="package-price">
                  <span className="price">${pkg.cost?.toFixed(2)}</span>
                  <span className="duration">{pkg.duration_days} days</span>
                </div>

                <div className="package-features">
                  <div className="feature">
                    <span className="icon">📈</span>
                    <span>{pkg.visibility_boost_percentage}% visibility boost</span>
                  </div>
                  <div className="feature">
                    <span className="icon">📍</span>
                    <span>Priority {pkg.placement_priority}</span>
                  </div>
                  {pkg.max_listings_per_month && (
                    <div className="feature">
                      <span className="icon">📦</span>
                      <span>Up to {pkg.max_listings_per_month}/month</span>
                    </div>
                  )}
                </div>

                <button
                  className="btn-select"
                  onClick={() => {
                    // Would need listing selection UI
                    alert('Select a listing to promote with this package');
                  }}
                >
                  Select Package
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="tabs">
        <button
          className={`tab ${activeTab === 'active' ? 'active' : ''}`}
          onClick={() => setActiveTab('active')}
        >
          Active ({activeListings.length})
        </button>
        <button
          className={`tab ${activeTab === 'paused' ? 'active' : ''}`}
          onClick={() => setActiveTab('paused')}
        >
          Paused ({pausedListings.length})
        </button>
        <button
          className={`tab ${activeTab === 'expired' ? 'active' : ''}`}
          onClick={() => setActiveTab('expired')}
        >
          Expired ({expiredListings.length})
        </button>
      </div>

      {/* Listings */}
      <div className="listings-container">
        {displayListings.length > 0 ? (
          <div className="listings-grid">
            {displayListings.map((listing) => (
              <div key={listing.id} className="listing-card">
                <div className="listing-header">
                  <div className="promotion-type">{listing.promotion_type}</div>
                  <div className={`status-badge ${listing.promotion_status}`}>
                    {listing.promotion_status}
                  </div>
                </div>

                <div className="listing-content">
                  <div className="listing-info">
                    <div className="info-row">
                      <span className="label">Listing ID:</span>
                      <span className="value">{listing.listing_id}</span>
                    </div>
                    <div className="info-row">
                      <span className="label">Cost:</span>
                      <span className="value">${listing.promotion_cost?.toFixed(2)}</span>
                    </div>
                    <div className="info-row">
                      <span className="label">Duration:</span>
                      <span className="value">
                        {new Date(listing.start_date).toLocaleDateString()} - {new Date(listing.end_date).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <div className="listing-analytics">
                    <div className="metric">
                      <span className="metric-label">Impressions</span>
                      <span className="metric-value">{listing.impressions || 0}</span>
                    </div>
                    <div className="metric">
                      <span className="metric-label">Clicks</span>
                      <span className="metric-value">{listing.clicks || 0}</span>
                    </div>
                    <div className="metric">
                      <span className="metric-label">Conversions</span>
                      <span className="metric-value">{listing.conversions || 0}</span>
                    </div>
                    <div className="metric">
                      <span className="metric-label">ROI</span>
                      <span className="metric-value">{listing.roi?.toFixed(1) || 0}%</span>
                    </div>
                  </div>
                </div>

                <div className="listing-actions">
                  {listing.promotion_status === 'active' && (
                    <>
                      <button className="btn-pause">⏸️ Pause</button>
                      <button
                        className="btn-cancel"
                        onClick={() => handleCancelPromotion(listing.id)}
                      >
                        ✕ Cancel
                      </button>
                    </>
                  )}
                  <button className="btn-details">📊 Details</button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">📢</div>
            <h4>No {activeTab} promotions</h4>
            <p>Start promoting your listings to increase visibility</p>
          </div>
        )}
      </div>

      {/* Summary */}
      <div className="promotions-summary">
        <h3>Promotion Summary</h3>
        <div className="summary-grid">
          <div className="summary-card">
            <div className="summary-label">Total Spent</div>
            <div className="summary-value">
              ${promotedListings.reduce((sum, p) => sum + (p.promotion_cost || 0), 0).toFixed(2)}
            </div>
          </div>
          <div className="summary-card">
            <div className="summary-label">Total Impressions</div>
            <div className="summary-value">
              {promotedListings.reduce((sum, p) => sum + (p.impressions || 0), 0)}
            </div>
          </div>
          <div className="summary-card">
            <div className="summary-label">Total Clicks</div>
            <div className="summary-value">
              {promotedListings.reduce((sum, p) => sum + (p.clicks || 0), 0)}
            </div>
          </div>
          <div className="summary-card">
            <div className="summary-label">Avg CTR</div>
            <div className="summary-value">
              {promotedListings.length > 0
                ? ((promotedListings.reduce((sum, p) => sum + (p.clicks || 0), 0) /
                    promotedListings.reduce((sum, p) => sum + (p.impressions || 0), 0)) * 100).toFixed(2)
                : 0}%
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
