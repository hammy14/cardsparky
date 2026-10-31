/**
 * Price Alerts Component
 * Task 1330: Manage price alerts and notifications
 */

import { useState, useEffect } from 'react';
import '../styles/priceAlerts.css';

export default function PriceAlerts({ userId }) {
  const [alerts, setAlerts] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [preferences, setPreferences] = useState(null);
  const [showCreateAlert, setShowCreateAlert] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [newAlert, setNewAlert] = useState({
    cardId: '',
    alertType: 'price_drop',
    triggerPrice: '',
    triggerPercentage: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('alerts');

  // Fetch data on mount
  useEffect(() => {
    fetchAlerts();
    fetchNotifications();
    fetchPreferences();
  }, [userId]);

  const fetchAlerts = async () => {
    try {
      const response = await fetch(`/api/price-alerts?userId=${userId}`);
      const data = await response.json();
      setAlerts(data);
    } catch (err) {
      setError('Failed to load alerts');
      console.error(err);
    }
  };

  const fetchNotifications = async () => {
    try {
      const response = await fetch(`/api/price-alerts/notifications?userId=${userId}`);
      const data = await response.json();
      setNotifications(data);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    }
  };

  const fetchPreferences = async () => {
    try {
      const response = await fetch(`/api/price-alerts/preferences?userId=${userId}`);
      const data = await response.json();
      setPreferences(data);
    } catch (err) {
      console.error('Failed to load preferences:', err);
    }
  };

  const handleCreateAlert = async (e) => {
    e.preventDefault();

    if (!newAlert.cardId) {
      setError('Please select a card');
      return;
    }

    if (!newAlert.triggerPrice && !newAlert.triggerPercentage) {
      setError('Please set either a trigger price or percentage');
      return;
    }

    try {
      setLoading(true);
      const response = await fetch('/api/price-alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          cardId: parseInt(newAlert.cardId),
          alertType: newAlert.alertType,
          triggerPrice: newAlert.triggerPrice ? parseFloat(newAlert.triggerPrice) : null,
          triggerPercentage: newAlert.triggerPercentage ? parseInt(newAlert.triggerPercentage) : null
        })
      });

      if (!response.ok) {
        throw new Error('Failed to create alert');
      }

      setNewAlert({
        cardId: '',
        alertType: 'price_drop',
        triggerPrice: '',
        triggerPercentage: ''
      });
      setShowCreateAlert(false);
      fetchAlerts();
    } catch (err) {
      setError(err.message);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAlert = async (alertId) => {
    if (!window.confirm('Delete this alert?')) {
      return;
    }

    try {
      const response = await fetch(`/api/price-alerts/${alertId}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error('Failed to delete alert');
      }

      setAlerts(alerts.filter(a => a.id !== alertId));
    } catch (err) {
      setError(err.message);
      console.error(err);
    }
  };

  const handleToggleAlert = async (alertId, isActive) => {
    try {
      const response = await fetch(`/api/price-alerts/${alertId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !isActive })
      });

      if (!response.ok) {
        throw new Error('Failed to update alert');
      }

      setAlerts(alerts.map(a =>
        a.id === alertId ? { ...a, is_active: !isActive } : a
      ));
    } catch (err) {
      setError(err.message);
      console.error(err);
    }
  };

  const handleUpdatePreferences = async (updatedPrefs) => {
    try {
      const response = await fetch(`/api/price-alerts/preferences`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedPrefs)
      });

      if (!response.ok) {
        throw new Error('Failed to update preferences');
      }

      setPreferences(updatedPrefs);
    } catch (err) {
      setError(err.message);
      console.error(err);
    }
  };

  const getAlertTypeLabel = (type) => {
    const labels = {
      price_drop: '📉 Price Drop',
      price_increase: '📈 Price Increase',
      price_range: '📊 Price Range',
      availability: '📦 Availability'
    };
    return labels[type] || type;
  };

  return (
    <div className="price-alerts-container">
      <div className="alerts-header">
        <h2>Price Alerts</h2>
        <div className="header-actions">
          <button
            className={`tab-btn ${activeTab === 'alerts' ? 'active' : ''}`}
            onClick={() => setActiveTab('alerts')}
          >
            Alerts ({alerts.length})
          </button>
          <button
            className={`tab-btn ${activeTab === 'notifications' ? 'active' : ''}`}
            onClick={() => setActiveTab('notifications')}
          >
            Notifications ({notifications.length})
          </button>
          <button
            className={`tab-btn ${activeTab === 'preferences' ? 'active' : ''}`}
            onClick={() => setActiveTab('preferences')}
          >
            ⚙️ Preferences
          </button>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      {/* Alerts Tab */}
      {activeTab === 'alerts' && (
        <div className="alerts-tab">
          <div className="tab-header">
            <h3>Your Price Alerts</h3>
            <button
              className="btn-create-alert"
              onClick={() => setShowCreateAlert(!showCreateAlert)}
            >
              + New Alert
            </button>
          </div>

          {/* Create Alert Form */}
          {showCreateAlert && (
            <div className="create-alert-form">
              <form onSubmit={handleCreateAlert}>
                <div className="form-row">
                  <div className="form-group">
                    <label>Card ID *</label>
                    <input
                      type="number"
                      value={newAlert.cardId}
                      onChange={(e) => setNewAlert({ ...newAlert, cardId: e.target.value })}
                      placeholder="Enter card ID"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Alert Type *</label>
                    <select
                      value={newAlert.alertType}
                      onChange={(e) => setNewAlert({ ...newAlert, alertType: e.target.value })}
                    >
                      <option value="price_drop">Price Drop</option>
                      <option value="price_increase">Price Increase</option>
                      <option value="price_range">Price Range</option>
                      <option value="availability">Availability</option>
                    </select>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Trigger Price</label>
                    <input
                      type="number"
                      value={newAlert.triggerPrice}
                      onChange={(e) => setNewAlert({ ...newAlert, triggerPrice: e.target.value })}
                      placeholder="e.g., 50.00"
                      step="0.01"
                    />
                  </div>

                  <div className="form-group">
                    <label>Trigger Percentage (%)</label>
                    <input
                      type="number"
                      value={newAlert.triggerPercentage}
                      onChange={(e) => setNewAlert({ ...newAlert, triggerPercentage: e.target.value })}
                      placeholder="e.g., 10"
                      min="1"
                      max="100"
                    />
                  </div>
                </div>

                <div className="form-actions">
                  <button type="submit" className="btn-save" disabled={loading}>
                    {loading ? 'Creating...' : 'Create Alert'}
                  </button>
                  <button
                    type="button"
                    className="btn-cancel"
                    onClick={() => setShowCreateAlert(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Alerts List */}
          {alerts.length > 0 ? (
            <div className="alerts-list">
              {alerts.map(alert => (
                <div key={alert.id} className="alert-card">
                  <div className="alert-header">
                    <div className="alert-title">
                      <h4>{alert.name}</h4>
                      <span className="alert-type">{getAlertTypeLabel(alert.alert_type)}</span>
                    </div>
                    <div className="alert-status">
                      <label className="toggle-switch">
                        <input
                          type="checkbox"
                          checked={alert.is_active}
                          onChange={() => handleToggleAlert(alert.id, alert.is_active)}
                        />
                        <span className="slider"></span>
                      </label>
                    </div>
                  </div>

                  <div className="alert-details">
                    <div className="detail-row">
                      <span className="label">Current Price:</span>
                      <span className="value">${alert.current_price?.toFixed(2) || 'N/A'}</span>
                    </div>
                    {alert.trigger_price && (
                      <div className="detail-row">
                        <span className="label">Trigger Price:</span>
                        <span className="value">${alert.trigger_price.toFixed(2)}</span>
                      </div>
                    )}
                    {alert.trigger_percentage && (
                      <div className="detail-row">
                        <span className="label">Trigger Percentage:</span>
                        <span className="value">{alert.trigger_percentage}%</span>
                      </div>
                    )}
                    <div className="detail-row">
                      <span className="label">Created:</span>
                      <span className="value">{new Date(alert.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <div className="alert-actions">
                    <button className="btn-edit">✏️ Edit</button>
                    <button
                      className="btn-delete"
                      onClick={() => handleDeleteAlert(alert.id)}
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-icon">🔔</div>
              <h4>No alerts yet</h4>
              <p>Create an alert to get notified when prices change</p>
            </div>
          )}
        </div>
      )}

      {/* Notifications Tab */}
      {activeTab === 'notifications' && (
        <div className="notifications-tab">
          <h3>Recent Notifications</h3>
          {notifications.length > 0 ? (
            <div className="notifications-list">
              {notifications.map(notif => (
                <div key={notif.id} className="notification-card">
                  <div className="notification-icon">
                    {notif.notification_type === 'price_drop' ? '📉' : '📈'}
                  </div>
                  <div className="notification-content">
                    <h4>{notif.name}</h4>
                    <p className="notification-message">
                      Price changed from ${notif.old_price?.toFixed(2)} to ${notif.new_price?.toFixed(2)}
                      ({notif.percentage_change > 0 ? '+' : ''}{notif.percentage_change?.toFixed(1)}%)
                    </p>
                    <span className="notification-time">
                      {new Date(notif.created_at).toLocaleString()}
                    </span>
                  </div>
                  <div className="notification-status">
                    {notif.is_sent ? '✓ Sent' : '⏳ Pending'}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-icon">📭</div>
              <h4>No notifications</h4>
              <p>You'll see price change notifications here</p>
            </div>
          )}
        </div>
      )}

      {/* Preferences Tab */}
      {activeTab === 'preferences' && preferences && (
        <div className="preferences-tab">
          <h3>Alert Preferences</h3>
          <div className="preferences-form">
            <div className="preference-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={preferences.email_notifications}
                  onChange={(e) => handleUpdatePreferences({
                    ...preferences,
                    email_notifications: e.target.checked
                  })}
                />
                <span>📧 Email Notifications</span>
              </label>
            </div>

            <div className="preference-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={preferences.push_notifications}
                  onChange={(e) => handleUpdatePreferences({
                    ...preferences,
                    push_notifications: e.target.checked
                  })}
                />
                <span>🔔 Push Notifications</span>
              </label>
            </div>

            <div className="preference-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={preferences.sms_notifications}
                  onChange={(e) => handleUpdatePreferences({
                    ...preferences,
                    sms_notifications: e.target.checked
                  })}
                />
                <span>📱 SMS Notifications</span>
              </label>
            </div>

            <div className="preference-group">
              <label>Notification Frequency:</label>
              <select
                value={preferences.notification_frequency}
                onChange={(e) => handleUpdatePreferences({
                  ...preferences,
                  notification_frequency: e.target.value
                })}
              >
                <option value="immediate">Immediate</option>
                <option value="daily">Daily Digest</option>
                <option value="weekly">Weekly Digest</option>
              </select>
            </div>

            <div className="preference-group">
              <label>Quiet Hours:</label>
              <div className="time-inputs">
                <input
                  type="time"
                  value={preferences.quiet_hours_start || ''}
                  onChange={(e) => handleUpdatePreferences({
                    ...preferences,
                    quiet_hours_start: e.target.value
                  })}
                />
                <span>to</span>
                <input
                  type="time"
                  value={preferences.quiet_hours_end || ''}
                  onChange={(e) => handleUpdatePreferences({
                    ...preferences,
                    quiet_hours_end: e.target.value
                  })}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}