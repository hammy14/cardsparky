/**
 * Plan Comparison Component
 * Task 1208: Compares subscription plans
 */

import React, { useState, useEffect } from 'react';
import '../styles/planComparison.css';

export default function PlanComparison({ currentPlanId, onSelectPlan }) {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    try {
      const response = await fetch('/api/subscriptions/plans');
      const data = await response.json();
      setPlans(data);
    } catch (error) {
      console.error('Error fetching plans:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="plan-comparison loading">Loading plans...</div>;
  }

  return (
    <div className="plan-comparison">
      <h2>Compare Plans</h2>
      <div className="plans-grid">
        {plans.map(plan => (
          <div 
            key={plan.id} 
            className={`plan-card ${currentPlanId === plan.id ? 'current' : ''}`}
          >
            <div className="plan-header">
              <h3>{plan.plan_name}</h3>
              <div className="plan-price">
                <span className="amount">${plan.monthly_price?.toFixed(2)}</span>
                <span className="period">/month</span>
              </div>
            </div>

            <div className="plan-features">
              <ul>
                {plan.features && plan.features.map((feature, idx) => (
                  <li key={idx}>
                    <span className="checkmark">✓</span>
                    {feature.name}
                  </li>
                ))}
              </ul>
            </div>

            <div className="plan-actions">
              {currentPlanId === plan.id ? (
                <button className="btn btn-secondary" disabled>
                  Current Plan
                </button>
              ) : (
                <button 
                  className="btn btn-primary"
                  onClick={() => onSelectPlan?.(plan.id)}
                >
                  Select Plan
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
