/**
 * Featured Sellers Component
 * Task 1207: Display and manage featured seller program
 */

import { useState, useEffect } from 'react';
import '../styles/featuredSellers.css';

export default function FeaturedSellers({ sellerId }) {
  const [tiers, setTiers] = useState([]);
  const [currentStatus, setCurrentStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('tiers');
  const [selectedTier, setSelectedTier] = useState(null);
  const [requirements, setRequirements] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (sellerId) {
      fetchSellerStatus();
    }
  }, [sellerId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/featured-sellers/tiers');
      if (response.ok) {
        const data = await response.json();
        setTiers(data);
      }
    } catch (err) {
      setError('Failed to load featured seller tiers');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSellerStatus = async () => {
    try {
      const response = await fetch(`/api/featured-sellers/status?sellerId=${sellerId}`);
      if (response.ok) {
        const data = await response.json();
        setCurrentStatus(data);
      }
    } catch (err) {
      console.error('Error fetching seller status:', err);
    }
  };

  const handleApplyForTier = async (tierId) => {
    if (!sellerId) {
      alert('Please log in to apply');
      return;
    }

    try {
      const response = await fetch('/api/featured-sellers/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sellerId,
          tierId
        })
      });

      if (response.ok) {
        const data = await response.json();
        alert('Application submitted! Status: ' + data.status);
        fetchSellerStatus();
        
        // Fetch requirements
        const reqRes = await fetch(`/api/featured-sellers/requirements?sellerId=${sellerId}`);
        if (reqRes.ok) {
          const reqData = await reqRes.json();
          setRequirements(reqData);
        }
      } else {
        const errorData = await response.json();
        alert('Error: ' + errorData.error);
      }
    } catch (error) {
      console.error('Error applying:', error);
      alert('Failed to apply for featured seller program');
    }
  };

  if (loading) {
    return <div className="featured-sellers loading">Loading...</div>;
  }

  if (error) {
    return <div className="featured-sellers error">{error}</div>;
  }

  return (
    <div className="featured-sellers">
      <div className="header">
        <h2>⭐ Featured Sellers Program</h2>
        <p>Boost your visibility and credibility with our featured seller tiers</p>
      </div>

      {/* Current Status */}
      {currentStatus && (
        <div className="current-status">
          <div className="status-badge">
            <span className="tier-badge">{currentStatus.feature_tier}</span>
            <span className="status-text">{currentStatus.featured_status}</span>
          </div>
          <div className="status-details">
            <p>Featured until: {new Date(currentStatus.feature_end_date).toLocaleDateString()}</p>
            <p>Monthly cost: ${currentStatus.feature_cost_monthly?.toFixed(2)}</p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="tabs">
        <button
          className={`tab ${activeTab === 'tiers' ? 'active' : ''}`}
          onClick={() => setActiveTab('tiers')}
        >
          Tiers
        </button>
        <button
          className={`tab ${activeTab === 'requirements' ? 'active' : ''}`}
          onClick={() => setActiveTab('requirements')}
        >
          Requirements
        </button>
        <button
          className={`tab ${activeTab === 'benefits' ? 'active' : ''}`}
          onClick={() => setActiveTab('benefits')}
        >
          Benefits
        </button>
      </div>

      {/* Tab Content */}
      <div className="tab-content">
        {activeTab === 'tiers' && (
          <div className="tiers-section">
            <div className="tiers-grid">
              {tiers.map((tier) => {
                const isCurrentTier = currentStatus?.feature_tier === tier.tier_name;

                return (
                  <div key={tier.id} className={`tier-card ${isCurrentTier ? 'current' : ''}`}>
                    <div className="tier-header">
                      <h3>{tier.tier_name}</h3>
                      <div className="tier-level">Level {tier.tier_level}</div>
                    </div>

                    <div className="tier-price">
                      <span className="monthly">${tier.monthly_cost?.toFixed(2)}/mo</span>
                      <span className="annual">${tier.annual_cost?.toFixed(2)}/yr</span>
                    </div>

                    <div className="tier-description">
                      {tier.description}
                    </div>

                    <div className="tier-requirements">
                      <h4>Requirements:</h4>
                      <ul>
                        <li>Rating: ≥ {tier.min_seller_rating}⭐</li>
                        <li>Feedback: ≥ {tier.min_positive_feedback_percentage}%</li>
                        <li>Return Rate: ≤ {tier.max_return_rate}%</li>
                        <li>Sales: ≥ {tier.min_sales_per_month}/month</li>
                      </ul>
                    </div>

                    <div className="tier-features">
                      <h4>Features:</h4>
                      <ul>
                        {tier.homepage_placement && <li>✓ Homepage placement</li>}
                        {tier.category_placement && <li>✓ Category placement</li>}
                        <li>✓ {tier.search_boost_percentage}% search boost</li>
                        {tier.priority_customer_support && <li>✓ Priority support</li>}
                        {tier.marketing_materials_access && <li>✓ Marketing materials</li>}
                      </ul>
                    </div>

                    <div className="tier-action">
                      {isCurrentTier ? (
                        <button className="btn-current" disabled>
                          ✓ Current Tier
                        </button>
                      ) : (
                        <button
                          className="btn-apply"
                          onClick={() => handleApplyForTier(tier.id)}
                        >
                          Apply for {tier.tier_name}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'requirements' && (
          <div className="requirements-section">
            {requirements.length > 0 ? (
              <div className="requirements-list">
                <h3>Your Requirements Status</h3>
                {requirements.map((req, idx) => (
                  <div key={idx} className={`requirement-item ${req.is_met ? 'met' : 'unmet'}`}>
                    <div className="requirement-check">
                      {req.is_met ? '✓' : '✗'}
                    </div>
                    <div className="requirement-info">
                      <div className="requirement-name">{req.requirement_type.replace(/_/g, ' ')}</div>
                      <div className="requirement-detail">
                        Current: {req.requirement_value} | Required: {req.requirement_value}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <p>No requirements to display. Apply for a tier to see your requirements.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'benefits' && (
          <div className="benefits-section">
            <div className="benefits-grid">
              <div className="benefit-card">
                <div className="benefit-icon">📈</div>
                <h4>Increased Visibility</h4>
                <p>Get featured on homepage and category pages to reach more buyers</p>
              </div>

              <div className="benefit-card">
                <div className="benefit-icon">🔍</div>
                <h4>Search Boost</h4>
                <p>Your listings appear higher in search results with priority placement</p>
              </div>

              <div className="benefit-card">
                <div className="benefit-icon">🎖️</div>
                <h4>Seller Badge</h4>
                <p>Display a featured seller badge on your profile and listings</p>
              </div>

              <div className="benefit-card">
                <div className="benefit-icon">🎯</div>
                <h4>Priority Support</h4>
                <p>Get dedicated support from our featured seller team</p>
              </div>

              <div className="benefit-card">
                <div className="benefit-icon">📊</div>
                <h4>Advanced Analytics</h4>
                <p>Access detailed performance metrics and insights</p>
              </div>

              <div className="benefit-card">
                <div className="benefit-icon">🎨</div>
                <h4>Marketing Materials</h4>
                <p>Use our marketing resources to promote your store</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* FAQ Section */}
      <div className="faq-section">
        <h3>❓ Frequently Asked Questions</h3>
        <div className="faq-items">
          <div className="faq-item">
            <h4>How do I become a featured seller?</h4>
            <p>Meet the requirements for your desired tier and apply through this page. Our team will review your application within 24 hours.</p>
          </div>

          <div className="faq-item">
            <h4>Can I upgrade or downgrade my tier?</h4>
            <p>Yes! You can upgrade to a higher tier anytime. Downgrades are available at the end of your billing cycle.</p>
          </div>

          <div className="faq-item">
            <h4>What if I don't meet the requirements?</h4>
            <p>Focus on improving your metrics. We'll notify you when you're eligible to apply for a tier.</p>
          </div>

          <div className="faq-item">
            <h4>Is there a contract?</h4>
            <p>No! You can cancel anytime. Monthly billing gives you flexibility.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
