/**
 * Scan Counter Component
 * Task 1209: Displays card scan usage and limits
 */

import React, { useState, useEffect } from 'react';
import '../styles/limits.css';

export default function ScanCounter() {
  const [usage, setUsage] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchScanData();
  }, []);

  const fetchScanData = async () => {
    try {
      setLoading(true);
      
      // Fetch usage
      const usageRes = await fetch('/api/limits/scans/usage');
      const usageData = await usageRes.json();
      setUsage(usageData);

      // Fetch statistics
      const statsRes = await fetch('/api/limits/scans/statistics');
      const statsData = await statsRes.json();
      setStats(statsData);
    } catch (error) {
      console.error('Error fetching scan data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="scan-counter loading">Loading scan data...</div>;
  }

  if (!usage) {
    return <div className="scan-counter error">Unable to load scan information</div>;
  }

  const usagePercentage = (usage.currentUsage / usage.monthlyLimit) * 100;
  const isNearLimit = usagePercentage >= 80;
  const isAtLimit = usagePercentage >= 100;

  return (
    <div className="scan-counter">
      <div className="counter-header">
        <h3>Card Scans</h3>
        <span className={`status ${isAtLimit ? 'at-limit' : isNearLimit ? 'near-limit' : 'ok'}`}>
          {isAtLimit ? 'Limit Reached' : isNearLimit ? 'Near Limit' : 'OK'}
        </span>
      </div>

      <div className="counter-content">
        <div className="usage-display">
          <div className="usage-number">
            <span className="current">{usage.currentUsage}</span>
            <span className="separator">/</span>
            <span className="limit">{usage.monthlyLimit}</span>
          </div>
          <p className="usage-label">scans this month</p>
        </div>

        <div className="progress-bar">
          <div 
            className={`progress-fill ${isAtLimit ? 'at-limit' : isNearLimit ? 'near-limit' : ''}`}
            style={{ width: `${Math.min(usagePercentage, 100)}%` }}
          />
        </div>

        <div className="usage-info">
          <div className="info-item">
            <span className="label">Remaining:</span>
            <span className="value">{usage.remaining}</span>
          </div>
          <div className="info-item">
            <span className="label">Reset Date:</span>
            <span className="value">{new Date(usage.resetDate).toLocaleDateString()}</span>
          </div>
        </div>

        {stats && (
          <div className="statistics">
            <h4>Statistics</h4>
            <div className="stats-grid">
              <div className="stat">
                <span className="label">Total Scans:</span>
                <span className="value">{stats.totalScans}</span>
              </div>
              <div className="stat">
                <span className="label">This Week:</span>
                <span className="value">{stats.weeklyScans}</span>
              </div>
              <div className="stat">
                <span className="label">Today:</span>
                <span className="value">{stats.dailyScans}</span>
              </div>
            </div>
          </div>
        )}

        {isAtLimit && (
          <div className="limit-warning">
            <p>You've reached your monthly scan limit. Upgrade your plan to continue scanning.</p>
            <button className="btn btn-primary">Upgrade Plan</button>
          </div>
        )}
      </div>
    </div>
  );
}
