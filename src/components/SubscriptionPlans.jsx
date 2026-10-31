/**
 * Subscription Plans Component
 * Task 1205: Display and manage subscription plans
 */

import { useState, useEffect } from 'react';
import '../styles/subscriptionPlans.css';

export default function SubscriptionPlans({ sellerId, onSubscribe }) {
  const [plans, setPlans] = useState([]);
  const [currentSubscription, setCurrentSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [billingCycle, setBillingCycle] = useState('monthly');
  const [selectedPlan, setSelectedPlan] = useState(null);

  useEffect(() => {
    fetchPlans();
    if (sellerId) {
      fetchCurrentSubscription();
    }
  }, [sellerId]);

  const fetchPlans = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/subscriptions/plans');
      if (response.ok) {
        const data = await response.json();
        setPlans(data);
      }
    } catch (err) {
      setError('Failed to load subscription plans');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCurrentSubscription = async () => {
    try {
      const response = await fetch(`/api/subscriptions/current?sellerId=${sellerId}`);
      if (response.ok) {
        const data = await response.json();
        setCurrentSubscription(data);
      }
    } catch (err) {
      console.error('Error fetching current subscription:', err);
    }
  };

  const handleSubscribe = async (planId) => {
    if (!sellerId) {
      alert('Please log in to subscribe');
      return;
    }

    try {
      const response = await fetch('/api/subscriptions/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sellerId,
          planId,
          billingCycle
        })
      });

      if (response.ok) {
        const data = await response.json();
        alert(`Successfully subscribed to plan! Subscription ID: ${data.subscriptionId}`);
        fetchCurrentSubscription();
        if (onSubscribe) onSubscribe(data);
      }
    } catch (error) {
      console.error('Error subscribing:', error);
      alert('Failed to subscribe to plan');
    }
  };

  if (loading) {
    return <div className="subscription-plans loading">Loading plans...</div>;
  }

  if (error) {
    return <div className="subscription-plans error">{error}</div>;
  }

  return (
    <div className="subscription-plans">
      <div className="plans-header">
        <h2>📋 Subscription Plans</h2>
        <div className="billing-toggle">
          <button
            className={`toggle-btn ${billingCycle === 'monthly' ? 'active' : ''}`}
            onClick={() => setBillingCycle('monthly')}
          >
            Monthly
          </button>
          <button
            className={`toggle-btn ${billingCycle === 'annual' ? 'active' : ''}`}
            onClick={() => setBillingCycle('annual')}
          >
            Annual
          </button>
        </div>
      </div>

      {currentSubscription && (
        <div className="current-subscription">
          <div className="subscription-badge">
            ✓ Current Plan: <strong>{currentSubscription.plan_name}</strong>
          </div>
          <div className="subscription-details">
            <span>Active until: {new Date(currentSubscription.subscription_end_date).toLocaleDateString()}</span>
          </div>
        </div>
      )}

      <div className="plans-grid">
        {plans.map((plan) => {
          const price = billingCycle === 'monthly' ? plan.monthly_price : plan.annual_price;
          const isCurrentPlan = currentSubscription?.plan_id === plan.id;

          return (
            <div key={plan.id} className={`plan-card ${isCurrentPlan ? 'current' : ''}`}>
              <div className="plan-header">
                <h3>{plan.plan_name}</h3>
                <div className="plan-type">{plan.plan_type}</div>
              </div>

              <div className="plan-price">
                <span className="price">${price?.toFixed(2) || 'Free'}</span>
                <span className="period">/{billingCycle === 'monthly' ? 'month' : 'year'}</span>
              </div>

              <div className="plan-description">
                {plan.description}
              </div>

              <div className="plan-features">
                <div className="feature-item">
                  <span className="feature-icon">📦</span>
                  <span>Max {plan.max_listings} listings</span>
                </div>
                <div className="feature-item">
                  <span className="feature-icon">⭐</span>
                  <span>{plan.featured_listings_per_month} featured/month</span>
                </div>
                <div className="feature-item">
                  <span className="feature-icon">📈</span>
                  <span>{plan.promoted_listings_per_month} promoted/month</span>
                </div>
                {plan.analytics_access && (
                  <div className="feature-item">
                    <span className="feature-icon">📊</span>
                    <span>Advanced Analytics</span>
                  </div>
                )}
                {plan.priority_support && (
                  <div className="feature-item">
                    <span className="feature-icon">🎯</span>
                    <span>Priority Support</span>
                  </div>
                )}
                {plan.api_access && (
                  <div className="feature-item">
                    <span className="feature-icon">🔌</span>
                    <span>API Access</span>
                  </div>
                )}
                {plan.bulk_operations && (
                  <div className="feature-item">
                    <span className="feature-icon">⚡</span>
                    <span>Bulk Operations</span>
                  </div>
                )}
                {plan.custom_branding && (
                  <div className="feature-item">
                    <span className="feature-icon">🎨</span>
                    <span>Custom Branding</span>
                  </div>
                )}
              </div>

              <div className="plan-action">
                {isCurrentPlan ? (
                  <button className="btn-current" disabled>
                    ✓ Current Plan
                  </button>
                ) : (
                  <button
                    className="btn-subscribe"
                    onClick={() => handleSubscribe(plan.id)}
                  >
                    Subscribe Now
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="plans-footer">
        <p>💡 All plans include basic seller tools and customer support.</p>
        <p>Need help choosing? <a href="#contact">Contact our sales team</a></p>
      </div>
    </div>
  );
}
