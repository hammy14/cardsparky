/**
 * Mobile Checkout Component
 * Task 1317 (original): mobile checkout flow.
 *
 * SECURITY NOTE (task #2357): raw card number / CVV capture was removed. Card
 * data must never be entered into React state or sent to our servers. When real
 * payments land (project #110, task #2372) this will use a processor-hosted
 * element (Stripe Payment Element). Until then the payment step is an honest
 * "coming soon" panel and purchase is disabled.
 */

import { useState } from 'react';
import '../styles/mobile.css';

const STEPS = ['review', 'shipping', 'payment'];

export default function MobileCheckout({ items = [], onCancel = () => {} }) {
  const [step, setStep] = useState('review'); // 'review', 'shipping', 'payment'
  const [shippingInfo, setShippingInfo] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    zipCode: '',
    country: ''
  });
  const [shippingMethod, setShippingMethod] = useState('standard');
  const [error, setError] = useState(null);

  const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const shippingCost = shippingMethod === 'express' ? 15 : shippingMethod === 'overnight' ? 25 : 5;
  const tax = subtotal * 0.08;
  const total = subtotal + shippingCost + tax;

  const handleShippingChange = (e) => {
    const { name, value } = e.target;
    setShippingInfo(prev => ({ ...prev, [name]: value }));
  };

  const validateShipping = () => {
    if (!shippingInfo.fullName || !shippingInfo.email || !shippingInfo.address) {
      setError('Please fill in all required fields');
      return false;
    }
    return true;
  };

  const handleNextStep = () => {
    setError(null);
    if (step === 'review') {
      setStep('shipping');
    } else if (step === 'shipping') {
      if (validateShipping()) {
        setStep('payment');
      }
    }
  };

  const handlePreviousStep = () => {
    if (step === 'shipping') {
      setStep('review');
    } else if (step === 'payment') {
      setStep('shipping');
    }
  };

  return (
    <div className="mobile-modal open">
      <div className="mobile-modal-content">
        {/* Header */}
        <div className="mobile-modal-header">
          <h2 className="mobile-modal-title">Checkout</h2>
          <button
            className="mobile-modal-close"
            onClick={onCancel}
            aria-label="Close checkout"
          >
            ✕
          </button>
        </div>

        {/* Progress Indicator */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
          {STEPS.map((s, idx) => (
            <div
              key={s}
              style={{
                flex: 1,
                height: '4px',
                background: STEPS.indexOf(step) >= idx
                  ? 'var(--primary, #3b82f6)'
                  : 'var(--border-color, #e5e7eb)',
                borderRadius: '2px',
                transition: 'background 0.3s'
              }}
            />
          ))}
        </div>

        {/* Error Message */}
        {error && (
          <div
            style={{
              background: 'rgba(239, 68, 68, 0.1)',
              color: '#ef4444',
              padding: '1rem',
              borderRadius: '8px',
              marginBottom: '1rem',
              fontSize: '14px'
            }}
          >
            ⚠️ {error}
          </div>
        )}

        {/* Step: Review */}
        {step === 'review' && (
          <div>
            <h3 style={{ marginBottom: '1rem' }}>Order Review</h3>
            <div className="mobile-card" style={{ marginBottom: '1.5rem' }}>
              {items.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingBottom: '0.75rem',
                    borderBottom: idx < items.length - 1 ? '1px solid var(--border-color, #e5e7eb)' : 'none'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 500 }}>{item.name}</div>
                    <div style={{ fontSize: '13px', color: 'var(--text-muted, #6b7280)' }}>
                      Qty: {item.quantity}
                    </div>
                  </div>
                  <div style={{ fontWeight: 600 }}>
                    ${(item.price * item.quantity).toFixed(2)}
                  </div>
                </div>
              ))}
            </div>

            {/* Price Summary */}
            <div className="mobile-card" style={{ marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span>Subtotal:</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span>Tax:</span>
                <span>${tax.toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span>Shipping:</span>
                <span>${shippingCost.toFixed(2)}</span>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  paddingTop: '0.75rem',
                  borderTop: '1px solid var(--border-color, #e5e7eb)',
                  fontWeight: 600,
                  fontSize: '16px'
                }}
              >
                <span>Total:</span>
                <span>${total.toFixed(2)}</span>
              </div>
            </div>
          </div>
        )}

        {/* Step: Shipping */}
        {step === 'shipping' && (
          <div>
            <h3 style={{ marginBottom: '1rem' }}>Shipping Address</h3>
            <form className="mobile-form">
              <div className="mobile-form-group">
                <label className="mobile-form-label">Full Name *</label>
                <input
                  type="text"
                  name="fullName"
                  className="mobile-form-input"
                  value={shippingInfo.fullName}
                  onChange={handleShippingChange}
                  placeholder="John Doe"
                />
              </div>

              <div className="mobile-form-group">
                <label className="mobile-form-label">Email *</label>
                <input
                  type="email"
                  name="email"
                  className="mobile-form-input"
                  value={shippingInfo.email}
                  onChange={handleShippingChange}
                  placeholder="john@example.com"
                />
              </div>

              <div className="mobile-form-group">
                <label className="mobile-form-label">Phone</label>
                <input
                  type="tel"
                  name="phone"
                  className="mobile-form-input"
                  value={shippingInfo.phone}
                  onChange={handleShippingChange}
                  placeholder="(555) 123-4567"
                />
              </div>

              <div className="mobile-form-group">
                <label className="mobile-form-label">Address *</label>
                <input
                  type="text"
                  name="address"
                  className="mobile-form-input"
                  value={shippingInfo.address}
                  onChange={handleShippingChange}
                  placeholder="123 Main St"
                />
              </div>

              <div className="mobile-grid-2">
                <div className="mobile-form-group">
                  <label className="mobile-form-label">City *</label>
                  <input
                    type="text"
                    name="city"
                    className="mobile-form-input"
                    value={shippingInfo.city}
                    onChange={handleShippingChange}
                    placeholder="New York"
                  />
                </div>

                <div className="mobile-form-group">
                  <label className="mobile-form-label">State *</label>
                  <input
                    type="text"
                    name="state"
                    className="mobile-form-input"
                    value={shippingInfo.state}
                    onChange={handleShippingChange}
                    placeholder="NY"
                  />
                </div>
              </div>

              <div className="mobile-grid-2">
                <div className="mobile-form-group">
                  <label className="mobile-form-label">ZIP Code *</label>
                  <input
                    type="text"
                    name="zipCode"
                    className="mobile-form-input"
                    value={shippingInfo.zipCode}
                    onChange={handleShippingChange}
                    placeholder="10001"
                  />
                </div>

                <div className="mobile-form-group">
                  <label className="mobile-form-label">Country</label>
                  <input
                    type="text"
                    name="country"
                    className="mobile-form-input"
                    value={shippingInfo.country}
                    onChange={handleShippingChange}
                    placeholder="USA"
                  />
                </div>
              </div>

              <div className="mobile-form-group">
                <label className="mobile-form-label">Shipping Method</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {[
                    { value: 'standard', label: 'Standard (5-7 days)', cost: 5 },
                    { value: 'express', label: 'Express (2-3 days)', cost: 15 },
                    { value: 'overnight', label: 'Overnight', cost: 25 }
                  ].map(method => (
                    <label key={method.value} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="shippingMethod"
                        value={method.value}
                        checked={shippingMethod === method.value}
                        onChange={(e) => setShippingMethod(e.target.value)}
                      />
                      <span>{method.label} - ${method.cost}</span>
                    </label>
                  ))}
                </div>
              </div>
            </form>
          </div>
        )}

        {/* Step: Payment — payments not yet available */}
        {step === 'payment' && (
          <div>
            <h3 style={{ marginBottom: '1rem' }}>Payment</h3>
            <div className="mobile-card" style={{ textAlign: 'center', padding: '1.5rem' }}>
              <div style={{ fontSize: '40px', marginBottom: '0.75rem' }}>🔒</div>
              <h4 style={{ margin: '0 0 0.5rem' }}>Secure payments are coming soon</h4>
              <p style={{ color: 'var(--text-muted, #6b7280)', fontSize: '14px', margin: 0 }}>
                Card details will be entered through our payment provider&rsquo;s
                secure, PCI-compliant fields. CardSparky never stores your card
                information.
              </p>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mobile-form" style={{ gap: '0.75rem', marginTop: '1.5rem' }}>
          {step !== 'review' && (
            <button
              className="mobile-btn mobile-btn-secondary"
              onClick={handlePreviousStep}
            >
              ← Back
            </button>
          )}
          {step === 'payment' ? (
            <button className="mobile-btn mobile-btn-primary" disabled style={{ opacity: 0.6 }}>
              💳 Complete Purchase (coming soon)
            </button>
          ) : (
            <button
              className="mobile-btn mobile-btn-primary"
              onClick={handleNextStep}
            >
              Continue →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
