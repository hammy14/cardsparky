/**
 * Shipping Label Generator Component
 * Task 1197: Generate shipping labels with multiple carrier support
 */

import { useState, useEffect } from 'react';
import { useToast } from './Toast';
import '../styles/shippingLabelGenerator.css';

export default function ShippingLabelGenerator({ orderId, orderData }) {
  const showToast = useToast();
  // Single-label mode needs an order to ship. When this tab is opened
  // standalone (no order context), show an empty state instead of a dead form.
  const hasOrder = Boolean(orderId && orderData?.shippingAddress);
  const [carriers, setCarriers] = useState([]);
  const [selectedCarrier, setSelectedCarrier] = useState(null);
  const [shippingRates, setShippingRates] = useState([]);
  const [selectedRate, setSelectedRate] = useState(null);
  const [weight, setWeight] = useState({
    oz: 4,
    length: 6,
    width: 4,
    height: 2
  });
  const [label, setLabel] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [tracking, setTracking] = useState(null);
  const [batchMode, setBatchMode] = useState(false);
  const [selectedOrders, setSelectedOrders] = useState([]);

  // Fetch available carriers
  useEffect(() => {
    fetchCarriers();
  }, []);

  const fetchCarriers = async () => {
    try {
      const response = await fetch('/api/shipping/carriers');
      const data = await response.json();
      setCarriers(data);
    } catch (err) {
      setError('Failed to load carriers');
      console.error(err);
    }
  };

  // Fetch shipping rates when carrier is selected
  useEffect(() => {
    if (selectedCarrier && orderData?.shippingAddress) {
      fetchShippingRates();
    }
  }, [selectedCarrier]);

  const fetchShippingRates = async () => {
    try {
      setLoading(true);
      const fromZip = import.meta.env.VITE_WAREHOUSE_ZIP || '10001';
      const toZip = orderData.shippingAddress.zip_code;

      const response = await fetch(
        `/api/shipping/rates?fromZip=${fromZip}&toZip=${toZip}&weightOz=${weight.oz}&carrierId=${selectedCarrier}`
      );
      const data = await response.json();
      setShippingRates(data);
      if (data.length > 0) {
        setSelectedRate(data[0].id);
      }
    } catch (err) {
      setError('Failed to load shipping rates');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateLabel = async () => {
    if (!selectedCarrier || !selectedRate) {
      setError('Please select a carrier and rate');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/shipping/labels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId,
          carrierId: selectedCarrier,
          rateId: selectedRate,
          weight,
          toAddress: orderData.shippingAddress
        })
      });

      if (!response.ok) {
        throw new Error('Failed to generate label');
      }

      const labelData = await response.json();
      setLabel(labelData);
      showToast('Shipping label generated', 'success');
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadLabel = async () => {
    try {
      const response = await fetch(`/api/shipping/labels/${label.labelId}/download`);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `label-${label.trackingNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      setError('Failed to download label');
      console.error(err);
    }
  };

  const handleTrackShipment = async () => {
    try {
      setLoading(true);
      const response = await fetch(
        `/api/shipping/tracking/${label.labelId}`
      );
      const trackingData = await response.json();
      setTracking(trackingData);
    } catch (err) {
      setError('Failed to fetch tracking information');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleVoidLabel = async () => {
    if (!window.confirm('Are you sure you want to void this label?')) {
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`/api/shipping/labels/${label.labelId}/void`, {
        method: 'POST'
      });

      if (!response.ok) {
        throw new Error('Failed to void label');
      }

      setLabel(null);
      setTracking(null);
      showToast('Label voided', 'success');
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBatch = async () => {
    if (selectedOrders.length === 0) {
      setError('Please select at least one order');
      return;
    }

    try {
      setLoading(true);
      const response = await fetch('/api/shipping/batches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderIds: selectedOrders
        })
      });

      if (!response.ok) {
        throw new Error('Failed to create batch');
      }

      const batchData = await response.json();
      setError(null);
      showToast(`Batch created: ${batchData.batchNumber}`, 'success');
      setSelectedOrders([]);
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="shipping-label-generator">
      <div className="generator-header">
        <h2>Shipping Label Generator</h2>
        <div className="mode-toggle">
          <button
            className={`mode-btn ${!batchMode ? 'active' : ''}`}
            onClick={() => setBatchMode(false)}
          >
            Single Label
          </button>
          <button
            className={`mode-btn ${batchMode ? 'active' : ''}`}
            onClick={() => setBatchMode(true)}
          >
            Batch Labels
          </button>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      {!batchMode ? (
        <div className="single-label-section">
          {!hasOrder ? (
            <div className="shipping-empty">
              <div className="shipping-empty-icon">📦</div>
              <h3>No order selected</h3>
              <p>
                Open the Shipping Label Generator from an order to buy a label for
                that shipment. Use <strong>Batch Labels</strong> above to work with
                multiple orders at once.
              </p>
            </div>
          ) : !label ? (
            <>
              {/* Carrier Selection */}
              <div className="form-section">
                <h3>Select Carrier</h3>
                <div className="carrier-grid">
                  {carriers.map(carrier => (
                    <div
                      key={carrier.id}
                      className={`carrier-card ${selectedCarrier === carrier.id ? 'selected' : ''}`}
                      onClick={() => setSelectedCarrier(carrier.id)}
                    >
                      <div className="carrier-icon">📦</div>
                      <div className="carrier-name">{carrier.name}</div>
                      <div className="carrier-code">{carrier.code}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Weight & Dimensions */}
              <div className="form-section">
                <h3>Package Details</h3>
                <div className="form-row">
                  <div className="form-group">
                    <label>Weight (oz) *</label>
                    <input
                      type="number"
                      value={weight.oz}
                      onChange={(e) => setWeight({ ...weight, oz: parseFloat(e.target.value) })}
                      min="0.1"
                      step="0.1"
                    />
                  </div>
                  <div className="form-group">
                    <label>Length (in) *</label>
                    <input
                      type="number"
                      value={weight.length}
                      onChange={(e) => setWeight({ ...weight, length: parseFloat(e.target.value) })}
                      min="0.1"
                      step="0.1"
                    />
                  </div>
                  <div className="form-group">
                    <label>Width (in) *</label>
                    <input
                      type="number"
                      value={weight.width}
                      onChange={(e) => setWeight({ ...weight, width: parseFloat(e.target.value) })}
                      min="0.1"
                      step="0.1"
                    />
                  </div>
                  <div className="form-group">
                    <label>Height (in) *</label>
                    <input
                      type="number"
                      value={weight.height}
                      onChange={(e) => setWeight({ ...weight, height: parseFloat(e.target.value) })}
                      min="0.1"
                      step="0.1"
                    />
                  </div>
                </div>
              </div>

              {/* Shipping Rates */}
              {shippingRates.length > 0 && (
                <div className="form-section">
                  <h3>Available Rates</h3>
                  <div className="rates-list">
                    {shippingRates.map(rate => (
                      <div
                        key={rate.id}
                        className={`rate-item ${selectedRate === rate.id ? 'selected' : ''}`}
                        onClick={() => setSelectedRate(rate.id)}
                      >
                        <div className="rate-info">
                          <div className="rate-service">{rate.service_type}</div>
                          <div className="rate-delivery">Est. {rate.estimated_days} days</div>
                        </div>
                        <div className="rate-price">${rate.total_rate.toFixed(2)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Generate Button */}
              <div className="form-actions">
                <button
                  className="btn-generate"
                  onClick={handleGenerateLabel}
                  disabled={loading || !selectedCarrier || !selectedRate}
                >
                  {loading ? 'Generating...' : 'Generate Label'}
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Label Generated */}
              <div className="label-success">
                <div className="success-icon">✓</div>
                <h3>Label Generated Successfully</h3>

                <div className="label-details">
                  <div className="detail-row">
                    <span>Carrier:</span>
                    <span className="detail-value">{label.carrier}</span>
                  </div>
                  <div className="detail-row">
                    <span>Tracking Number:</span>
                    <span className="detail-value">{label.trackingNumber}</span>
                  </div>
                  <div className="detail-row">
                    <span>Rate:</span>
                    <span className="detail-value">${label.rate}</span>
                  </div>
                  <div className="detail-row">
                    <span>Est. Delivery:</span>
                    <span className="detail-value">{label.estimatedDelivery}</span>
                  </div>
                </div>

                {tracking && (
                  <div className="tracking-info">
                    <h4>Tracking Updates</h4>
                    <div className="tracking-events">
                      {tracking.map((event, idx) => (
                        <div key={idx} className="tracking-event">
                          <div className="event-status">{event.status}</div>
                          <div className="event-location">{event.location}</div>
                          <div className="event-time">{new Date(event.timestamp).toLocaleString()}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="label-actions">
                  <button className="btn-download" onClick={handleDownloadLabel}>
                    📥 Download PDF
                  </button>
                  <button className="btn-track" onClick={handleTrackShipment} disabled={loading}>
                    📍 Update Tracking
                  </button>
                  <button className="btn-void" onClick={handleVoidLabel} disabled={loading}>
                    ✕ Void Label
                  </button>
                  <button className="btn-new" onClick={() => setLabel(null)}>
                    + New Label
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="batch-section">
          <h3>Batch Label Generation</h3>
          <p>Select multiple orders to generate labels in batch</p>
          <div className="batch-actions">
            <button
              className="btn-create-batch"
              onClick={handleCreateBatch}
              disabled={loading || selectedOrders.length === 0}
            >
              Create Batch ({selectedOrders.length} orders)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

