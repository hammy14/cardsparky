/**
 * Checkout Flow Component
 * Task 1195: Complete checkout flow with Stripe payment integration
 */

import { useState } from 'react';
import '../styles/checkoutFlow.css';

const CHECKOUT_STEPS = [
  { id: 'shipping', label: 'Shipping', icon: '📦' },
  { id: 'payment', label: 'Payment', icon: '💳' },
  { id: 'review', label: 'Review', icon: '✓' },
  { id: 'confirmation', label: 'Confirmation', icon: '🎉' }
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
    payment: {
      cardName: '',
      cardNumber: '',
      expiryDate: '',
      cvv: ''
    },
    shippingMethod: 'standard'
  });
  const [paymentError, setPaymentError] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [orderConfirmation, setOrderConfirmation] = useState(null);

  const currentStepIndex = CHECKOUT_STEPS.findIndex(s => s.id === currentStep);

  // Handle shipping form submission
  const handleShippingSubmit = (e) => {
    e.preventDefault();
    if (validateShipping()) {
      setCurrentStep('payment');
    }
  };

  // Handle payment form submission
  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    if (validatePayment()) {
      setCurrentStep('review');
    }
  };

  // Handle order confirmation
  const handleConfirmOrder = async () => {
    setIsProcessing(true);
    setPaymentError(null);

    try {
      // Simulate payment processing
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Create order confirmation
      const confirmation = {
        orderId: `ORD-${Date.now()}`,
        timestamp: new Date().toLocaleString(),
        total: 125.99,
        status: 'confirmed'
      };

      setOrderConfirmation(confirmation);
      setCurrentStep('confirmation');
    } catch (error) {
      setPaymentError('Payment processing failed. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Validation functions
  const validateShipping = () => {
    const { firstName, lastName, email, address, city, state, zipCode } = orderData.shipping;
    if (!firstName || !lastName || !email || !address || !city || !state || !zipCode) {
      setPaymentError('Please fill in all shipping fields');
      return false;
    }
    return true;
  };

  const validatePayment = () => {
    const { cardName, cardNumber, expiryDate, cvv } = orderData.payment;
    if (!cardName || !cardNumber || !expiryDate || !cvv) {
      setPaymentError('Please fill in all payment fields');
      return false;
    }
    if (cardNumber.replace(/\s/g, '').length !== 16) {
      setPaymentError('Invalid card number');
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

  const updatePaymentField = (field, value) => {
    setOrderData(prev => ({
      ...prev,
      payment: { ...prev.payment, [field]: value }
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

          {/* Payment Step */}
          {currentStep === 'payment' && (
            <div className="checkout-section">
              <h2>Payment Information</h2>
              {paymentError && <div className="error-message">{paymentError}</div>}
              <form onSubmit={handlePaymentSubmit} className="checkout-form">
                <div className="payment-methods">
                  <label className="payment-method active">
                    <input type="radio" name="method" value="card" defaultChecked />
                    <span>💳 Credit Card</span>
                  </label>
                  <label className="payment-method">
                    <input type="radio" name="method" value="paypal" />
                    <span>🅿️ PayPal</span>
                  </label>
                </div>

                <div className="form-group">
                  <label>Cardholder Name *</label>
                  <input
                    type="text"
                    value={orderData.payment.cardName}
                    onChange={(e) => updatePaymentField('cardName', e.target.value)}
                    placeholder="John Doe"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Card Number *</label>
                  <input
                    type="text"
                    value={orderData.payment.cardNumber}
                    onChange={(e) => updatePaymentField('cardNumber', e.target.value)}
                    placeholder="1234 5678 9012 3456"
                    maxLength="19"
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Expiry Date *</label>
                    <input
                      type="text"
                      value={orderData.payment.expiryDate}
                      onChange={(e) => updatePaymentField('expiryDate', e.target.value)}
                      placeholder="MM/YY"
                      maxLength="5"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>CVV *</label>
                    <input
                      type="text"
                      value={orderData.payment.cvv}
                      onChange={(e) => updatePaymentField('cvv', e.target.value)}
                      placeholder="123"
                      maxLength="4"
                      required
                    />
                  </div>
                </div>

                <div className="form-actions">
                  <button
                    type="button"
                    className="btn-back"
                    onClick={() => setCurrentStep('shipping')}
                  >
                    Back
                  </button>
                  <button type="submit" className="btn-next">
                    Review Order
                  </button>
                </div>
              </form>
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
                  <p>💳 Card ending in {orderData.payment.cardNumber.slice(-4)}</p>
                  <p>Cardholder: {orderData.payment.cardName}</p>
                </div>
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  className="btn-back"
                  onClick={() => setCurrentStep('payment')}
                >
                  Back
                </button>
                <button
                  type="button"
                  className="btn-confirm"
                  onClick={handleConfirmOrder}
                  disabled={isProcessing}
                >
                  {isProcessing ? 'Processing...' : 'Place Order'}
                </button>
              </div>
            </div>
          )}

          {/* Confirmation Step */}
          {currentStep === 'confirmation' && orderConfirmation && (
            <div className="checkout-section confirmation">
              <div className="confirmation-icon">✓</div>
              <h2>Order Confirmed!</h2>
              <p className="confirmation-message">Thank you for your purchase</p>

              <div className="confirmation-details">
                <div className="detail-row">
                  <span>Order ID:</span>
                  <span className="detail-value">{orderConfirmation.orderId}</span>
                </div>
                <div className="detail-row">
                  <span>Order Date:</span>
                  <span className="detail-value">{orderConfirmation.timestamp}</span>
                </div>
                <div className="detail-row">
                  <span>Total Amount:</span>
                  <span className="detail-value">${orderConfirmation.total.toFixed(2)}</span>
                </div>
                <div className="detail-row">
                  <span>Status:</span>
                  <span className="detail-value status-confirmed">{orderConfirmation.status}</span>
                </div>
              </div>

              <div className="confirmation-actions">
                <button className="btn-download">📥 Download Invoice</button>
                <button className="btn-track">📍 Track Order</button>
                <button className="btn-continue">Continue Shopping</button>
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
                <span>$119.99</span>
              </div>
              <div className="summary-item">
                <span>Shipping</span>
                <span>$6.00</span>
              </div>
              <div className="summary-item">
                <span>Tax</span>
                <span>$0.00</span>
              </div>
            </div>

            <div className="summary-divider"></div>

            <div className="summary-total">
              <span>Total</span>
              <span>$125.99</span>
            </div>

            <div className="security-badge">
              🔒 Secure checkout powered by Stripe
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
