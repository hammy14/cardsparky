/**
 * Grading Counter Component
 * Task 1210: Displays AI grading usage and limits
 */

import React, { useState, useEffect } from 'react';
import '../styles/limits.css';

export default function GradingCounter() {
  const [usage, setUsage] = useState(null);
  const [stats, setStats] = useState(null);
  const [accuracy, setAccuracy] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchGradingData();
  }, []);

  const fetchGradingData = async () => {
    try {
      setLoading(true);
      
      // Fetch usage
      const usageRes = await fetch('/api/limits/gradings/usage');
      const usageData = await usageRes.json();
      setUsage(usageData);

      // Fetch statistics
      const statsRes = await fetch('/api/limits/gradings/statistics');
      const statsData = await statsRes.json();
      setStats(statsData);

      // Fetch accuracy
      const accuracyRes = await fetch('/api/limits/gradings/accuracy');
      const accuracyData = await accuracyRes.json();
      setAccuracy(accuracyData);
    } catch (error) {
      console.error('Error fetching grading data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="grading-counter loading">Loading grading data...</div>;
  }

  if (!usage) {
    return <div className="grading-counter error">Unable to load grading information</div>;
  }

  const usagePercentage = (usage.currentUsage / usage.monthlyLimit) * 100;
  const isNearLimit = usagePercentage >= 80;
  const isAtLimit = usagePercentage >= 100;

  return (
    <div className="grading-counter">
      <div className="counter-header">
        <h3>AI Gradings</h3>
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
          <p className="usage-label">gradings this month</p>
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
                <span className="label">Total Gradings:</span>
                <span className="value">{stats.totalGradings}</span>
              </div>
              <div className="stat">
                <span className="label">This Month:</span>
                <span className="value">{stats.monthlyGradings}</span>
              </div>
              <div className="stat">
                <span className="label">Avg Confidence:</span>
                <span className="value">{(stats.averageConfidence * 100).toFixed(0)}%</span>
              </div>
            </div>
          </div>
        )}

        {accuracy && (
          <div className="accuracy-metrics">
            <h4>Confidence Distribution</h4>
            <div className="confidence-bars">
              <div className="confidence-bar">
                <span className="label">High (80%+)</span>
                <div className="bar-container">
                  <div className="bar high" style={{ width: `${accuracy.highConfidence.percentage}%` }} />
                </div>
                <span className="percentage">{accuracy.highConfidence.percentage}%</span>
              </div>
              <div className="confidence-bar">
                <span className="label">Medium (60-80%)</span>
                <div className="bar-container">
                  <div className="bar medium" style={{ width: `${accuracy.mediumConfidence.percentage}%` }} />
                </div>
                <span className="percentage">{accuracy.mediumConfidence.percentage}%</span>
              </div>
              <div className="confidence-bar">
                <span className="label">Low (&lt;60%)</span>
                <div className="bar-container">
                  <div className="bar low" style={{ width: `${accuracy.lowConfidence.percentage}%` }} />
                </div>
                <span className="percentage">{accuracy.lowConfidence.percentage}%</span>
              </div>
            </div>
          </div>
        )}

        {isAtLimit && (
          <div className="limit-warning">
            <p>You've reached your monthly grading limit. Upgrade your plan to continue grading.</p>
            <button className="btn btn-primary">Upgrade Plan</button>
          </div>
        )}
      </div>
    </div>
  );
}
