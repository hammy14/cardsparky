/**
 * Mobile Checkout Component
 * Optimized checkout flow for mobile devices
 * Task 1317: Mobile Components
 */

import { useState } from 'react';
import '../styles/mobile.css';

export default function MobileCheckout({ items = [], onComplete = () => {}, onCancel = () => {} }) {
  const [step, setStep] = useState('review'); // 'review', 'shipping', 'payment', 'confirmation'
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
  const [paymentInfo, setPaymentInfo] = useState({
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    cardholderName: ''
  });
  const [shippingMethod, setShippingMethod] = useState('standard');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);

  const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const shippingCost = shippingMethod === 'express' ? 15 : shippingMethod === 'overnight' ? 25 : 5;
  const tax = subtotal * 0.08;
  const total = subtotal + shippingCost + tax;

  const handleShippingChange = (e) => {
    const { name, value } = e.target;
    setShippingInfo(prev => ({ ...prev, [name]: value }));
  };

  const handlePaymentChange = (e) => {
    const { name, value } = e.target;
    setPaymentInfo(prev => ({ ...prev, [name]: value }));
  };

  const validateShipping = () => {
    if (!shippingInfo.fullName || !shippingInfo.email || !shippingInfo.address) {
      setError('Please fill in all required fields');
      return false;
    }
    return true;
  };

  const validatePayment = () => {
    if (!paymentInfo.cardNumber || !paymentInfo.expiryDate || !paymentInfo.cvv) {
      setError('Please fill in all payment details');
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
    } else if (step === 'payment') {
      if (validatePayment()) {
        processPayment();
      }
    }
  };

  const processPayment = async () => {
    try {
      setIsProcessing(true);
      setError(null);

      // Simulate payment processing
      await new Promise(resolve => setTimeout(resolve, 2000));

      setStep('confirmation');
      onComplete?.({
        items,
        shippingInfo,
        paymentInfo,
        total,
        orderId: `ORD-${Date.now()}`
      });
    } catch (err) {
      setError('Payment processing failed. Please try again.');
    } finally {
      setIsProcessing(false);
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
          {['review', 'shipping', 'payment', 'confirmation'].map((s, idx) => (
            <div
              key={s}
              style={{
                flex: 1,
                height: '4px',
                background: ['review', 'shipping', 'payment', 'confirmation'].indexOf(step) >= idx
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

        {/* Step: Payment */}
        {step === 'payment' && (
          <div>
            <h3 style={{ marginBottom: '1rem' }}>Payment Information</h3>
            <form className="mobile-form">
              <div className="mobile-form-group">
                <label className="mobile-form-label">Cardholder Name *</label>
                <input
                  type="text"
                  name="cardholderName"
                  className="mobile-form-input"
                  value={paymentInfo.cardholderName}
                  onChange={handlePaymentChange}
                  placeholder="John Doe"
                />
              </div>

              <div className="mobile-form-group">
                <label className="mobile-form-label">Card Number *</label>
                <input
                  type="text"
                  name="cardNumber"
                  className="mobile-form-input"
                  value={paymentInfo.cardNumber}
                  onChange={handlePaymentChange}
                  placeholder="1234 5678 9012 3456"
                  maxLength="19"
                />
              </div>

              <div className="mobile-grid-2">
                <div className="mobile-form-group">
                  <label className="mobile-form-label">Expiry Date *</label>
                  <input
                    type="text"
                    name="expiryDate"
                    className="mobile-form-input"
                    value={paymentInfo.expiryDate}
                    onChange={handlePaymentChange}
                    placeholder="MM/YY"
                    maxLength="5"
                  />
                </div>

                <div className="mobile-form-group">
                  <label className="mobile-form-label">CVV *</label>
                  <input
                    type="text"
                    name="cvv"
                    className="mobile-form-input"
                    value={paymentInfo.cvv}
                    onChange={handlePaymentChange}
                    placeholder="123"
                    maxLength="4"
                  />
                </div>
              </div>
            </form>
          </div>
        )}

        {/* Step: Confirmation */}
        {step === 'confirmation' && (
          <div style={{ textAlign: 'center', padding: '2rem 0' }}>
            <div style={{ fontSize: '48px', marginBottom: '1rem' }}>✓</div>
            <h3 style={{ marginBottom: '0.5rem' }}>Order Confirmed!</h3>
            <p style={{ color: 'var(--text-muted, #6b7280)', marginBottom: '1.5rem' }}>
              Your order has been placed successfully.
            </p>
            <div className="mobile-card" style={{ marginBottom: '1.5rem', textAlign: 'left' }}>
              <div style={{ marginBottom: '0.75rem' }}>
                <strong>Order ID:</strong> ORD-{Date.now()}
              </div>
              <div style={{ marginBottom: '0.75rem' }}>
                <strong>Total:</strong> ${total.toFixed(2)}
              </div>
              <div>
                <strong>Estimated Delivery:</strong> 5-7 business days
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mobile-form" style={{ gap: '0.75rem', marginTop: '1.5rem' }}>
          {step !== 'confirmation' && (
            <>
              {step !== 'review' && (
                <button
                  className="mobile-btn mobile-btn-secondary"
                  onClick={handlePreviousStep}
                >
                  ← Back
                </button>
              )}
              <button
                className="mobile-btn mobile-btn-primary"
                onClick={handleNextStep}
                disabled={isProcessing}
                style={{ opacity: isProcessing ? 0.6 : 1 }}
              >
                {isProcessing ? '⏳ Processing...' : step === 'payment' ? '💳 Complete Purchase' : 'Continue →'}
              </button>
            </>
          )}
          {step === 'confirmation' && (
            <button
              className="mobile-btn mobile-btn-primary"
              onClick={onCancel}
            >
              ✓ Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
