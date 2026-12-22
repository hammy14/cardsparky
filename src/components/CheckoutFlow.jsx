/**
 * Checkout Flow Component
 * Task 1195 (original): checkout flow.
 *
 * SECURITY NOTE (task #2357): raw card number / CVV capture was removed. Card
 * data must never be entered into React state or sent to our servers. When real
 * payments land (project #110, task #2372) this will use a processor-hosted
 * element (Stripe Payment Element) so card data never touches our code. Until
 * then the payment step is an honest "coming soon" panel and order placement is
 * disabled.
 */

import { useState } from 'react';
import '../styles/checkoutFlow.css';

const CHECKOUT_STEPS = [
  { id: 'shipping', label: 'Shipping', icon: '📦' },
  { id: 'payment', label: 'Payment', icon: '💳' },
  { id: 'review', label: 'Review', icon: '✓' }
];

export default function CheckoutFlow() {
  const [currentStep, setCurrentStep] = useState('shipping');
  const [orderData, setOrderData] = useState({
    shipping: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      address: '',
      city: '',
      state: '',
      zipCode: '',
      country: 'US'
    },
    shippingMethod: 'standard'
  });
  const [formError, setFormError] = useState(null);

  const currentStepIndex = CHECKOUT_STEPS.findIndex(s => s.id === currentStep);

  // Handle shipping form submission
  const handleShippingSubmit = (e) => {
    e.preventDefault();
    if (validateShipping()) {
      setFormError(null);
      setCurrentStep('payment');
    }
  };

  // Validation
  const validateShipping = () => {
    const { firstName, lastName, email, address, city, state, zipCode } = orderData.shipping;
    if (!firstName || !lastName || !email || !address || !city || !state || !zipCode) {
      setFormError('Please fill in all shipping fields');
      return false;
    }
    return true;
  };

  // Update form fields
  const updateShippingField = (field, value) => {
    setOrderData(prev => ({
      ...prev,
      shipping: { ...prev.shipping, [field]: value }
    }));
  };

  return (
    <div className="checkout-flow">
      <div className="checkout-header">
        <h1>Checkout</h1>
        <p>Complete your purchase securely</p>
      </div>

      {/* Progress Steps */}
      <div className="checkout-steps">
        {CHECKOUT_STEPS.map((step, idx) => (
          <div key={step.id} className="step-container">
            <div
              className={`step-indicator ${currentStepIndex >= idx ? 'active' : ''} ${currentStep === step.id ? 'current' : ''}`}
              onClick={() => idx <= currentStepIndex && setCurrentStep(step.id)}
            >
              <span className="step-icon">{step.icon}</span>
              <span className="step-number">{idx + 1}</span>
            </div>
            <div className="step-label">{step.label}</div>
            {idx < CHECKOUT_STEPS.length - 1 && (
              <div className={`step-connector ${currentStepIndex > idx ? 'completed' : ''}`}></div>
            )}
          </div>
        ))}
      </div>

      <div className="checkout-container">
        {/* Main Content */}
        <div className="checkout-main">
          {/* Shipping Step */}
          {currentStep === 'shipping' && (
            <div className="checkout-section">
              <h2>Shipping Address</h2>
              {formError && <div className="error-message">{formError}</div>}
              <form onSubmit={handleShippingSubmit} className="checkout-form">
                <div className="form-row">
                  <div className="form-group">
                    <label>First Name *</label>
                    <input
                      type="text"
                      value={orderData.shipping.firstName}
                      onChange={(e) => updateShippingField('firstName', e.target.value)}
                      placeholder="John"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Last Name *</label>
                    <input
                      type="text"
                      value={orderData.shipping.lastName}
                      onChange={(e) => updateShippingField('lastName', e.target.value)}
                      placeholder="Doe"
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Email *</label>
                    <input
                      type="email"
                      value={orderData.shipping.email}
                      onChange={(e) => updateShippingField('email', e.target.value)}
                      placeholder="john@example.com"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Phone</label>
                    <input
                      type="tel"
                      value={orderData.shipping.phone}
                      onChange={(e) => updateShippingField('phone', e.target.value)}
                      placeholder="(555) 123-4567"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Address *</label>
                  <input
                    type="text"
                    value={orderData.shipping.address}
                    onChange={(e) => updateShippingField('address', e.target.value)}
                    placeholder="123 Main St"
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>City *</label>
                    <input
                      type="text"
                      value={orderData.shipping.city}
                      onChange={(e) => updateShippingField('city', e.target.value)}
                      placeholder="New York"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>State *</label>
                    <input
                      type="text"
                      value={orderData.shipping.state}
                      onChange={(e) => updateShippingField('state', e.target.value)}
                      placeholder="NY"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>ZIP Code *</label>
                    <input
                      type="text"
                      value={orderData.shipping.zipCode}
                      onChange={(e) => updateShippingField('zipCode', e.target.value)}
                      placeholder="10001"
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Country *</label>
                  <select
                    value={orderData.shipping.country}
                    onChange={(e) => updateShippingField('country', e.target.value)}
                  >
                    <option value="US">United States</option>
                    <option value="CA">Canada</option>
                    <option value="MX">Mexico</option>
                  </select>
                </div>

                <div className="form-actions">
                  <button type="submit" className="btn-next">
                    Continue to Payment
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Payment Step — payments not yet available */}
          {currentStep === 'payment' && (
            <div className="checkout-section">
              <h2>Payment</h2>
              <div className="payment-coming-soon">
                <div className="coming-soon-icon">🔒</div>
                <h3>Secure payments are coming soon</h3>
                <p>
                  When checkout goes live, card details will be entered through our
                  payment provider&rsquo;s secure, PCI-compliant fields — your card
                  information is never stored by CardSparky.
                </p>
              </div>
              <div className="form-actions">
                <button
                  type="button"
                  className="btn-back"
                  onClick={() => setCurrentStep('shipping')}
                >
                  Back
                </button>
                <button
                  type="button"
                  className="btn-next"
                  onClick={() => setCurrentStep('review')}
                >
                  Review Order
                </button>
              </div>
            </div>
          )}

          {/* Review Step */}
          {currentStep === 'review' && (
            <div className="checkout-section">
              <h2>Review Your Order</h2>
              <div className="review-section">
                <h3>Shipping Address</h3>
                <div className="review-content">
                  <p>{orderData.shipping.firstName} {orderData.shipping.lastName}</p>
                  <p>{orderData.shipping.address}</p>
                  <p>{orderData.shipping.city}, {orderData.shipping.state} {orderData.shipping.zipCode}</p>
                  <p>{orderData.shipping.email}</p>
                </div>
              </div>

              <div className="review-section">
                <h3>Payment Method</h3>
                <div className="review-content">
                  <p>🔒 Secure checkout — coming soon</p>
                </div>
              </div>

              <div className="checkout-notice">
                Checkout is not yet available. Placing orders will be enabled once
                payment processing is live.
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  className="btn-back"
                  onClick={() => setCurrentStep('payment')}
                >
                  Back
                </button>
                <button type="button" className="btn-confirm" disabled>
                  Place Order (coming soon)
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Order Summary Sidebar */}
        <div className="checkout-sidebar">
          <div className="order-summary">
            <h3>Order Summary</h3>

            <div className="summary-items">
              <div className="summary-item">
                <span>Subtotal</span>
                <span>&mdash;</span>
              </div>
              <div className="summary-item">
                <span>Shipping</span>
                <span>&mdash;</span>
              </div>
              <div className="summary-item">
                <span>Tax</span>
                <span>&mdash;</span>
              </div>
            </div>

            <div className="summary-divider"></div>

            <div className="summary-total">
              <span>Total</span>
              <span>&mdash;</span>
            </div>

            <div className="security-badge">
              🔒 Secure checkout coming soon
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
