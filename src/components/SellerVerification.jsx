/**
 * Seller Verification Component
 * Task 1200: Multi-step seller verification workflow
 */

import { useState, useEffect } from 'react';
import VerificationStep1 from './VerificationStep1';
import VerificationStep2 from './VerificationStep2';
import VerificationStep3 from './VerificationStep3';
import '../styles/sellerVerification.css';

export default function SellerVerification({ sellerId, onComplete }) {
  const [currentStep, setCurrentStep] = useState(1);
  const [verificationStatus, setVerificationStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [completedSteps, setCompletedSteps] = useState(new Set());

  useEffect(() => {
    if (sellerId) {
      fetchVerificationStatus();
    }
  }, [sellerId]);

  const fetchVerificationStatus = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/seller-verification/${sellerId}`);

      if (response.ok) {
        const data = await response.json();
        setVerificationStatus(data);
        setCurrentStep(data.current_step || 1);
      }
    } catch (err) {
      setError('Failed to load verification status');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleStepComplete = async (stepData) => {
    try {
      const response = await fetch(`/api/seller-verification/${sellerId}/step${currentStep}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(stepData)
      });

      if (!response.ok) {
        throw new Error('Failed to save step data');
      }

      const newCompleted = new Set(completedSteps);
      newCompleted.add(currentStep);
      setCompletedSteps(newCompleted);

      if (currentStep < 3) {
        setCurrentStep(currentStep + 1);
      } else {
        // Complete verification
        await completeVerification();
      }
    } catch (err) {
      setError(err.message);
      console.error(err);
    }
  };

  const completeVerification = async () => {
    try {
      const response = await fetch(`/api/seller-verification/${sellerId}/complete`, {
        method: 'POST'
      });

      if (response.ok) {
        setVerificationStatus({ ...verificationStatus, verification_status: 'approved' });
        if (onComplete) {
          onComplete();
        }
      }
    } catch (err) {
      setError('Failed to complete verification');
      console.error(err);
    }
  };

  const handlePreviousStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  if (loading) {
    return <div className="seller-verification loading">Loading verification...</div>;
  }

  if (verificationStatus?.verification_status === 'approved') {
    return (
      <div className="seller-verification completed">
        <div className="completion-message">
          <div className="success-icon">✅</div>
          <h2>Verification Complete</h2>
          <p>Your seller account has been verified successfully!</p>
        </div>
      </div>
    );
  }

  if (verificationStatus?.verification_status === 'rejected') {
    return (
      <div className="seller-verification rejected">
        <div className="rejection-message">
          <div className="error-icon">❌</div>
          <h2>Verification Rejected</h2>
          <p>{verificationStatus.rejection_reason}</p>
          <button onClick={() => window.location.reload()}>Try Again</button>
        </div>
      </div>
    );
  }

  return (
    <div className="seller-verification">
      <div className="verification-header">
        <h1>Seller Verification</h1>
        <p>Complete all steps to verify your seller account</p>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="verification-progress">
        <div className="progress-steps">
          {[1, 2, 3].map((step) => (
            <div
              key={step}
              className={`progress-step ${step === currentStep ? 'active' : ''} ${
                completedSteps.has(step) ? 'completed' : ''
              }`}
            >
              <div className="step-number">{completedSteps.has(step) ? '✓' : step}</div>
              <div className="step-label">
                {step === 1 && 'Identity'}
                {step === 2 && 'Address'}
                {step === 3 && 'Payment'}
              </div>
            </div>
          ))}
        </div>
        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{ width: `${(completedSteps.size / 3) * 100}%` }}
          />
        </div>
      </div>

      <div className="verification-content">
        {currentStep === 1 && (
          <VerificationStep1 sellerId={sellerId} onComplete={handleStepComplete} />
        )}
        {currentStep === 2 && (
          <VerificationStep2 sellerId={sellerId} onComplete={handleStepComplete} />
        )}
        {currentStep === 3 && (
          <VerificationStep3 sellerId={sellerId} onComplete={handleStepComplete} />
        )}
      </div>

      <div className="verification-actions">
        {currentStep > 1 && (
          <button className="btn-secondary" onClick={handlePreviousStep}>
            ← Previous
          </button>
        )}
        <div className="step-indicator">
          Step {currentStep} of 3
        </div>
      </div>
    </div>
  );
}
