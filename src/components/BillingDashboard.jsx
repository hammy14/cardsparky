/**
 * Billing Dashboard Component
 * Task 1208: Displays billing information and payment methods
 */

import React, { useState, useEffect } from 'react';
import '../styles/billing.css';

export default function BillingDashboard() {
  const [subscription, setSubscription] = useState(null);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    fetchBillingData();
  }, []);

  const fetchBillingData = async () => {
    try {
      setLoading(true);
      
      // Fetch subscription
      const subRes = await fetch('/api/subscriptions/current');
      const subData = await subRes.json();
      setSubscription(subData);

      // Fetch payment methods
      const pmRes = await fetch('/api/billing/payment-methods');
      const pmData = await pmRes.json();
      setPaymentMethods(pmData);

      // Fetch invoices
      const invRes = await fetch('/api/invoices');
      const invData = await invRes.json();
      setInvoices(invData);
    } catch (error) {
      console.error('Error fetching billing data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="billing-dashboard loading">Loading billing information...</div>;
  }

  return (
    <div className="billing-dashboard">
      <div className="billing-header">
        <h1>Billing & Payments</h1>
        <p>Manage your subscription, payment methods, and invoices</p>
      </div>

      <div className="billing-tabs">
        <button 
          className={`tab ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button 
          className={`tab ${activeTab === 'payments' ? 'active' : ''}`}
          onClick={() => setActiveTab('payments')}
        >
          Payment Methods
        </button>
        <button 
          className={`tab ${activeTab === 'invoices' ? 'active' : ''}`}
          onClick={() => setActiveTab('invoices')}
        >
          Invoices
        </button>
      </div>

      {activeTab === 'overview' && (
        <div className="billing-overview">
          {subscription && (
            <div className="subscription-card">
              <h2>Current Subscription</h2>
              <div className="subscription-details">
                <div className="detail-row">
                  <span className="label">Plan:</span>
                  <span className="value">{subscription.plan_name}</span>
                </div>
                <div className="detail-row">
                  <span className="label">Status:</span>
                  <span className={`status ${subscription.subscription_status}`}>
                    {subscription.subscription_status}
                  </span>
                </div>
                <div className="detail-row">
                  <span className="label">Billing Cycle:</span>
                  <span className="value">{subscription.billing_cycle}</span>
                </div>
                <div className="detail-row">
                  <span className="label">Next Billing Date:</span>
                  <span className="value">{new Date(subscription.next_billing_date).toLocaleDateString()}</span>
                </div>
                <div className="detail-row">
                  <span className="label">Monthly Price:</span>
                  <span className="value">${subscription.monthly_price?.toFixed(2)}</span>
                </div>
              </div>
              <div className="subscription-actions">
                <button className="btn btn-primary">Upgrade Plan</button>
                <button className="btn btn-secondary">Downgrade Plan</button>
                <button className="btn btn-danger">Cancel Subscription</button>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'payments' && (
        <div className="payment-methods-section">
          <h2>Payment Methods</h2>
          <div className="payment-methods-list">
            {paymentMethods.length > 0 ? (
              paymentMethods.map(method => (
                <div key={method.id} className="payment-method-card">
                  <div className="method-info">
                    <span className="brand">{method.brand?.toUpperCase()}</span>
                    <span className="last4">•••• {method.last4}</span>
                    {method.is_default && <span className="badge">Default</span>}
                  </div>
                  <div className="method-actions">
                    {!method.is_default && (
                      <button className="btn-small">Set as Default</button>
                    )}
                    <button className="btn-small btn-danger">Delete</button>
                  </div>
                </div>
              ))
            ) : (
              <p className="empty-state">No payment methods on file</p>
            )}
          </div>
          <button className="btn btn-primary">Add Payment Method</button>
        </div>
      )}

      {activeTab === 'invoices' && (
        <div className="invoices-section">
          <h2>Invoices</h2>
          <div className="invoices-list">
            {invoices.length > 0 ? (
              <table className="invoices-table">
                <thead>
                  <tr>
                    <th>Invoice #</th>
                    <th>Date</th>
                    <th>Period</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map(invoice => (
                    <tr key={invoice.id}>
                      <td>{invoice.invoice_number}</td>
                      <td>{new Date(invoice.created_at).toLocaleDateString()}</td>
                      <td>{invoice.billing_period_start} to {invoice.billing_period_end}</td>
                      <td>${invoice.total?.toFixed(2)}</td>
                      <td><span className={`status ${invoice.status}`}>{invoice.status}</span></td>
                      <td>
                        <button className="btn-small">Download</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="empty-state">No invoices yet</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
