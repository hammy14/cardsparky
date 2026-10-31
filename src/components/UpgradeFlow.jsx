/**
 * Upgrade Flow Component
 * Task 1208: Handles subscription upgrades
 */

import React, { useState } from 'react';
import PlanComparison from './PlanComparison';
import '../styles/upgradeFlow.css';

export default function UpgradeFlow({ currentPlanId, onUpgradeComplete }) {
  const [step, setStep] = useState(1);
  const [selectedPlanId, setSelectedPlanId] = useState(null);
  const [proration, setProration] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSelectPlan = async (planId) => {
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

  const handleConfirmUpgrade = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/subscriptions/upgrade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPlanId: selectedPlanId })
      });

      if (!response.ok) throw new Error('Failed to upgrade subscription');

      const data = await response.json();
      onUpgradeComplete?.(data);
      setStep(3);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="upgrade-flow">
      {error && <div className="error-message">{error}</div>}

      {step === 1 && (
        <div className="step-1">
          <h2>Upgrade Your Plan</h2>
          <PlanComparison 
            currentPlanId={currentPlanId}
            onSelectPlan={handleSelectPlan}
          />
        </div>
      )}

      {step === 2 && proration && (
        <div className="step-2">
          <h2>Review Upgrade</h2>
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
              <span className="label">Total Due:</span>
              <span className="value">${proration.netAmount}</span>
            </div>
          </div>

          <div className="upgrade-actions">
            <button 
              className="btn btn-primary"
              onClick={handleConfirmUpgrade}
              disabled={loading}
            >
              {loading ? 'Processing...' : 'Confirm Upgrade'}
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
          <h2>Upgrade Complete!</h2>
          <div className="success-message">
            <p>Your subscription has been upgraded successfully.</p>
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
