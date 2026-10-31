/**
 * Downgrade Flow Component
 * Task 1208: Handles subscription downgrades
 */

import React, { useState } from 'react';
import PlanComparison from './PlanComparison';
import '../styles/upgradeFlow.css';

export default function DowngradeFlow({ currentPlanId, onDowngradeComplete }) {
  const [step, setStep] = useState(1);
  const [selectedPlanId, setSelectedPlanId] = useState(null);
  const [proration, setProration] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSelectPlan = async (planId) => {
    if (planId === currentPlanId) {
      setError('Please select a different plan');
      return;
    }

    setSelectedPlanId(planId);
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/proration/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPlanId: planId })
      });

      if (!response.ok) throw new Error('Failed to calculate proration');

      const data = await response.json();
      setProration(data);
      setStep(2);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmDowngrade = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/subscriptions/downgrade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPlanId: selectedPlanId })
      });

      if (!response.ok) throw new Error('Failed to downgrade subscription');

      const data = await response.json();
      onDowngradeComplete?.(data);
      setStep(3);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="downgrade-flow">
      {error && <div className="error-message">{error}</div>}

      {step === 1 && (
        <div className="step-1">
          <h2>Downgrade Your Plan</h2>
          <p className="warning">Downgrading may result in loss of features. Please review carefully.</p>
          <PlanComparison 
            currentPlanId={currentPlanId}
            onSelectPlan={handleSelectPlan}
          />
        </div>
      )}

      {step === 2 && proration && (
        <div className="step-2">
          <h2>Review Downgrade</h2>
          <div className="proration-details">
            <div className="detail-row">
              <span className="label">Current Plan Price:</span>
              <span className="value">${proration.currentPlanPrice?.toFixed(2)}/month</span>
            </div>
            <div className="detail-row">
              <span className="label">New Plan Price:</span>
              <span className="value">${proration.newPlanPrice?.toFixed(2)}/month</span>
            </div>
            <div className="detail-row">
              <span className="label">Days Remaining:</span>
              <span className="value">{proration.daysRemaining} days</span>
            </div>
            <div className="detail-row">
              <span className="label">Credit:</span>
              <span className="value">${proration.credit}</span>
            </div>
            <div className="detail-row">
              <span className="label">Charge:</span>
              <span className="value">${proration.charge}</span>
            </div>
            <div className="detail-row total">
              <span className="label">Account Credit:</span>
              <span className="value">${Math.abs(parseFloat(proration.netAmount))}</span>
            </div>
          </div>

          <div className="downgrade-actions">
            <button 
              className="btn btn-primary"
              onClick={handleConfirmDowngrade}
              disabled={loading}
            >
              {loading ? 'Processing...' : 'Confirm Downgrade'}
            </button>
            <button 
              className="btn btn-secondary"
              onClick={() => setStep(1)}
            >
              Back
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="step-3">
          <h2>Downgrade Complete!</h2>
          <div className="success-message">
            <p>Your subscription has been downgraded successfully.</p>
            <p>Your new plan is now active.</p>
          </div>
          <button 
            className="btn btn-primary"
            onClick={() => window.location.href = '/billing'}
          >
            Go to Billing
          </button>
        </div>
      )}
    </div>
  );
}
