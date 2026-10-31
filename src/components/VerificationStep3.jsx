/**
 * Verification Step 3 - Payment
 * Task 1200: Collect and verify seller payment information
 */

import { useState } from 'react';

export default function VerificationStep3({ sellerId, onComplete }) {
  const [formData, setFormData] = useState({
    paymentMethodType: 'bank_account',
    accountHolderName: '',
    accountLastFour: '',
    bankName: '',
    routingNumber: '',
    accountNumber: ''
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showAccountNumber, setShowAccountNumber] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));

    // Auto-fill last four digits
    if (name === 'accountNumber' && value.length >= 4) {
      const lastFour = value.slice(-4);
      setFormData((prev) => ({
        ...prev,
        accountLastFour: lastFour
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    // Validate required fields
    if (!formData.accountHolderName) {
      setError('Account holder name is required');
      return;
    }

    if (formData.paymentMethodType === 'bank_account') {
      if (!formData.bankName || !formData.routingNumber || !formData.accountNumber) {
        setError('Please fill in all bank account details');
        return;
      }

      if (formData.routingNumber.length !== 9) {
        setError('Routing number must be 9 digits');
        return;
      }

      if (formData.accountNumber.length < 8) {
        setError('Account number must be at least 8 digits');
        return;
      }
    }

    try {
      setLoading(true);
      onComplete(formData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="verification-step step-3">
      <div className="step-header">
        <h2>Step 3: Payment Verification</h2>
        <p>Add your payment method for seller payouts</p>
      </div>

      <form onSubmit={handleSubmit} className="verification-form">
        {error && <div className="form-error">{error}</div>}

        <div className="form-section">
          <h3>Payment Method</h3>

          <div className="form-group">
            <label htmlFor="paymentMethodType">Payment Method Type *</label>
            <select
              id="paymentMethodType"
              name="paymentMethodType"
              value={formData.paymentMethodType}
              onChange={handleInputChange}
            >
              <option value="bank_account">Bank Account</option>
              <option value="credit_card">Credit Card</option>
              <option value="paypal">PayPal</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="accountHolderName">Account Holder Name *</label>
            <input
              type="text"
              id="accountHolderName"
              name="accountHolderName"
              value={formData.accountHolderName}
              onChange={handleInputChange}
              placeholder="John Doe"
              required
            />
          </div>
        </div>

        {formData.paymentMethodType === 'bank_account' && (
          <div className="form-section">
            <h3>Bank Account Details</h3>

            <div className="form-group">
              <label htmlFor="bankName">Bank Name *</label>
              <input
                type="text"
                id="bankName"
                name="bankName"
                value={formData.bankName}
                onChange={handleInputChange}
                placeholder="Chase Bank"
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="routingNumber">Routing Number *</label>
                <input
                  type="text"
                  id="routingNumber"
                  name="routingNumber"
                  value={formData.routingNumber}
                  onChange={handleInputChange}
                  placeholder="123456789"
                  maxLength="9"
                  required
                />
                <small>9-digit routing number</small>
              </div>

              <div className="form-group">
                <label htmlFor="accountNumber">Account Number *</label>
                <div className="account-number-input">
                  <input
                    type={showAccountNumber ? 'text' : 'password'}
                    id="accountNumber"
                    name="accountNumber"
                    value={formData.accountNumber}
                    onChange={handleInputChange}
                    placeholder="••••••••••••••••"
                    required
                  />
                  <button
                    type="button"
                    className="toggle-visibility"
                    onClick={() => setShowAccountNumber(!showAccountNumber)}
                  >
                    {showAccountNumber ? '👁️' : '👁️‍🗨️'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {formData.paymentMethodType === 'credit_card' && (
          <div className="form-section">
            <h3>Credit Card Details</h3>
            <p>Credit card verification coming soon. Please use Bank Account for now.</p>
          </div>
        )}

        {formData.paymentMethodType === 'paypal' && (
          <div className="form-section">
            <h3>PayPal Account</h3>
            <p>PayPal verification coming soon. Please use Bank Account for now.</p>
          </div>
        )}

        <div className="form-section security-notice">
          <h3>🔒 Security & Privacy</h3>
          <ul>
            <li>Your payment information is encrypted with industry-standard SSL/TLS</li>
            <li>We never store full account numbers - only the last 4 digits</li>
            <li>Your data is PCI-DSS compliant and never shared with third parties</li>
            <li>You can update your payment method anytime in your seller settings</li>
          </ul>
        </div>

        <div className="form-actions">
          <label className="checkbox">
            <input type="checkbox" required />
            <span>I agree to the payment terms and privacy policy</span>
          </label>
        </div>

        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Completing Verification...' : 'Complete Verification'}
        </button>
      </form>
    </div>
  );
}
