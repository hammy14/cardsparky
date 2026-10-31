/**
 * Commission Dashboard Component
 * Task 1204: Display commission tracking and payouts
 */

import { useState, useEffect } from 'react';
import '../styles/commissionDashboard.css';

export default function CommissionDashboard({ sellerId }) {
  const [commissions, setCommissions] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [editingSettings, setEditingSettings] = useState(false);

  useEffect(() => {
    if (sellerId) {
      fetchData();
    }
  }, [sellerId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [commissionsRes, payoutsRes, settingsRes] = await Promise.all([
        fetch(`/api/commissions?sellerId=${sellerId}`),
        fetch(`/api/commissions/payouts?sellerId=${sellerId}`),
        fetch(`/api/commissions/settings?sellerId=${sellerId}`)
      ]);

      if (commissionsRes.ok) {
        const data = await commissionsRes.json();
        setCommissions(data);
      }

      if (payoutsRes.ok) {
        const data = await payoutsRes.json();
        setPayouts(data);
      }

      if (settingsRes.ok) {
        const data = await settingsRes.json();
        setSettings(data);
      }
    } catch (err) {
      setError('Failed to load commission data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    try {
      const response = await fetch(`/api/commissions/settings?sellerId=${sellerId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings)
      });

      if (response.ok) {
        setEditingSettings(false);
        alert('Settings saved successfully');
      }
    } catch (error) {
      console.error('Error saving settings:', error);
      alert('Failed to save settings');
    }
  };

  if (loading) {
    return <div className="commission-dashboard loading">Loading...</div>;
  }

  if (error) {
    return <div className="commission-dashboard error">{error}</div>;
  }

  // Calculate totals
  const totalCommissions = commissions.reduce((sum, c) => sum + (c.commission_amount || 0), 0);
  const totalFees = commissions.reduce((sum, c) => sum + (c.total_fees || 0), 0);
  const totalSales = commissions.reduce((sum, c) => sum + (c.sale_amount || 0), 0);
  const pendingCommissions = commissions.filter(c => c.commission_status === 'pending').length;
  const totalPayouts = payouts.reduce((sum, p) => sum + (p.net_payout || 0), 0);

  return (
    <div className="commission-dashboard">
      <div className="dashboard-header">
        <h2>💰 Commission Dashboard</h2>
        <div className="header-actions">
          <button className="btn-refresh" onClick={fetchData}>🔄 Refresh</button>
          <button className="btn-settings" onClick={() => setEditingSettings(!editingSettings)}>
            ⚙️ Settings
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="summary-cards">
        <div className="card">
          <div className="card-icon">💵</div>
          <div className="card-content">
            <div className="card-label">Total Sales</div>
            <div className="card-value">${totalSales.toFixed(2)}</div>
          </div>
        </div>

        <div className="card">
          <div className="card-icon">📊</div>
          <div className="card-content">
            <div className="card-label">Total Commissions</div>
            <div className="card-value">${totalCommissions.toFixed(2)}</div>
            <div className="card-detail">~{((totalCommissions / totalSales) * 100).toFixed(1)}%</div>
          </div>
        </div>

        <div className="card">
          <div className="card-icon">💳</div>
          <div className="card-content">
            <div className="card-label">Total Fees</div>
            <div className="card-value">${totalFees.toFixed(2)}</div>
          </div>
        </div>

        <div className="card">
          <div className="card-icon">⏳</div>
          <div className="card-content">
            <div className="card-label">Pending</div>
            <div className="card-value">{pendingCommissions}</div>
            <div className="card-detail">transactions</div>
          </div>
        </div>

        <div className="card">
          <div className="card-icon">🏦</div>
          <div className="card-content">
            <div className="card-label">Total Payouts</div>
            <div className="card-value">${totalPayouts.toFixed(2)}</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button
          className={`tab ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button
          className={`tab ${activeTab === 'commissions' ? 'active' : ''}`}
          onClick={() => setActiveTab('commissions')}
        >
          Commissions
        </button>
        <button
          className={`tab ${activeTab === 'payouts' ? 'active' : ''}`}
          onClick={() => setActiveTab('payouts')}
        >
          Payouts
        </button>
        <button
          className={`tab ${activeTab === 'settings' ? 'active' : ''}`}
          onClick={() => setActiveTab('settings')}
        >
          Settings
        </button>
      </div>

      {/* Tab Content */}
      <div className="tab-content">
        {activeTab === 'overview' && (
          <div className="overview-tab">
            <div className="overview-grid">
              <div className="overview-card">
                <h3>Commission Rate</h3>
                <div className="rate-display">{settings?.default_commission_rate || 8}%</div>
              </div>
              <div className="overview-card">
                <h3>Payout Frequency</h3>
                <div className="frequency-display">{settings?.payout_frequency || 'Monthly'}</div>
              </div>
              <div className="overview-card">
                <h3>Auto Payout</h3>
                <div className="status-display">
                  {settings?.auto_payout_enabled ? '✓ Enabled' : '✗ Disabled'}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'commissions' && (
          <div className="commissions-tab">
            <div className="commissions-table">
              <div className="table-header">
                <div className="col-date">Date</div>
                <div className="col-amount">Sale Amount</div>
                <div className="col-commission">Commission</div>
                <div className="col-fees">Fees</div>
                <div className="col-status">Status</div>
              </div>
              {commissions.map((commission, idx) => (
                <div key={idx} className="table-row">
                  <div className="col-date">
                    {new Date(commission.created_at).toLocaleDateString()}
                  </div>
                  <div className="col-amount">${commission.sale_amount?.toFixed(2)}</div>
                  <div className="col-commission">${commission.commission_amount?.toFixed(2)}</div>
                  <div className="col-fees">${commission.total_fees?.toFixed(2)}</div>
                  <div className={`col-status status-${commission.commission_status}`}>
                    {commission.commission_status}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'payouts' && (
          <div className="payouts-tab">
            <div className="payouts-table">
              <div className="table-header">
                <div className="col-period">Period</div>
                <div className="col-sales">Total Sales</div>
                <div className="col-commissions">Commissions</div>
                <div className="col-payout">Net Payout</div>
                <div className="col-status">Status</div>
              </div>
              {payouts.map((payout, idx) => (
                <div key={idx} className="table-row">
                  <div className="col-period">
                    {new Date(payout.payout_period_start).toLocaleDateString()} - {new Date(payout.payout_period_end).toLocaleDateString()}
                  </div>
                  <div className="col-sales">${payout.total_sales?.toFixed(2)}</div>
                  <div className="col-commissions">${payout.total_commissions?.toFixed(2)}</div>
                  <div className="col-payout">${payout.net_payout?.toFixed(2)}</div>
                  <div className={`col-status status-${payout.payout_status}`}>
                    {payout.payout_status}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="settings-tab">
            {editingSettings ? (
              <div className="settings-form">
                <div className="form-group">
                  <label>Commission Rate (%)</label>
                  <input
                    type="number"
                    value={settings?.default_commission_rate || 8}
                    onChange={(e) => setSettings({
                      ...settings,
                      default_commission_rate: parseFloat(e.target.value)
                    })}
                    step="0.1"
                    min="0"
                    max="100"
                  />
                </div>

                <div className="form-group">
                  <label>Payout Frequency</label>
                  <select
                    value={settings?.payout_frequency || 'monthly'}
                    onChange={(e) => setSettings({
                      ...settings,
                      payout_frequency: e.target.value
                    })}
                  >
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>
                    <input
                      type="checkbox"
                      checked={settings?.auto_payout_enabled || false}
                      onChange={(e) => setSettings({
                        ...settings,
                        auto_payout_enabled: e.target.checked
                      })}
                    />
                    Enable Auto Payout
                  </label>
                </div>

                <div className="form-group">
                  <label>Payout Method</label>
                  <select
                    value={settings?.payout_method || 'bank_transfer'}
                    onChange={(e) => setSettings({
                      ...settings,
                      payout_method: e.target.value
                    })}
                  >
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="paypal">PayPal</option>
                    <option value="stripe">Stripe</option>
                  </select>
                </div>

                <div className="form-actions">
                  <button className="btn-save" onClick={handleSaveSettings}>Save</button>
                  <button className="btn-cancel" onClick={() => setEditingSettings(false)}>Cancel</button>
                </div>
              </div>
            ) : (
              <div className="settings-display">
                <div className="setting-item">
                  <span className="label">Commission Rate:</span>
                  <span className="value">{settings?.default_commission_rate || 8}%</span>
                </div>
                <div className="setting-item">
                  <span className="label">Payout Frequency:</span>
                  <span className="value">{settings?.payout_frequency || 'Monthly'}</span>
                </div>
                <div className="setting-item">
                  <span className="label">Auto Payout:</span>
                  <span className="value">{settings?.auto_payout_enabled ? 'Enabled' : 'Disabled'}</span>
                </div>
                <div className="setting-item">
                  <span className="label">Payout Method:</span>
                  <span className="value">{settings?.payout_method || 'Bank Transfer'}</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
