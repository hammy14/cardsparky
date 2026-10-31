/**
 * Analytics Dashboard Component
 * Task 1213: Advanced analytics and reporting
 */

import React, { useState, useEffect } from 'react';
import '../styles/analytics.css';

export default function AnalyticsDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [trends, setTrends] = useState([]);
  const [categories, setCategories] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [customers, setCustomers] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('daily');
  const [dateRange, setDateRange] = useState({
    startDate: null,
    endDate: null
  });
  const [showReportBuilder, setShowReportBuilder] = useState(false);

  useEffect(() => {
    fetchAnalyticsData();
  }, [period, dateRange]);

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);

      const queryParams = new URLSearchParams();
      if (dateRange.startDate) queryParams.append('startDate', dateRange.startDate);
      if (dateRange.endDate) queryParams.append('endDate', dateRange.endDate);

      // Fetch dashboard
      const dashRes = await fetch(`/api/analytics/dashboard?${queryParams}`);
      const dashData = await dashRes.json();
      setDashboard(dashData);

      // Fetch trends
      const trendsRes = await fetch(`/api/analytics/trends?period=${period}&${queryParams}`);
      const trendsData = await trendsRes.json();
      setTrends(trendsData);

      // Fetch categories
      const catRes = await fetch('/api/analytics/categories');
      const catData = await catRes.json();
      setCategories(catData);

      // Fetch metrics
      const metricsRes = await fetch('/api/analytics/metrics');
      const metricsData = await metricsRes.json();
      setMetrics(metricsData);

      // Fetch customers
      const custRes = await fetch('/api/analytics/customers');
      const custData = await custRes.json();
      setCustomers(custData);
    } catch (error) {
      console.error('Error fetching analytics data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="analytics-dashboard loading">Loading analytics...</div>;
  }

  return (
    <div className="analytics-dashboard">
      <div className="dashboard-header">
        <h1>Analytics Dashboard</h1>
        <button className="btn btn-primary" onClick={() => setShowReportBuilder(!showReportBuilder)}>
          {showReportBuilder ? 'Cancel' : '+ Generate Report'}
        </button>
      </div>

      {showReportBuilder && <ReportBuilder onClose={() => setShowReportBuilder(false)} />}

      <div className="controls">
        <div className="period-selector">
          <label>Period:</label>
          <select value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
        </div>
        <div className="date-range">
          <input
            type="date"
            value={dateRange.startDate || ''}
            onChange={(e) => setDateRange(prev => ({ ...prev, startDate: e.target.value }))}
            placeholder="Start Date"
          />
          <input
            type="date"
            value={dateRange.endDate || ''}
            onChange={(e) => setDateRange(prev => ({ ...prev, endDate: e.target.value }))}
            placeholder="End Date"
          />
        </div>
      </div>

      {dashboard && (
        <div className="dashboard-overview">
          <div className="overview-card">
            <h3>Total Listings</h3>
            <p className="value">{dashboard.totalListings}</p>
            <p className="subtext">{dashboard.activeListings} active</p>
          </div>
          <div className="overview-card">
            <h3>Total Sales</h3>
            <p className="value">{dashboard.totalSales}</p>
            <p className="subtext">Conversion: {dashboard.conversionRate}%</p>
          </div>
          <div className="overview-card">
            <h3>Total Revenue</h3>
            <p className="value">${dashboard.totalRevenue.toLocaleString('en-US', { maximumFractionDigits: 2 })}</p>
            <p className="subtext">Avg: ${dashboard.averageSalePrice.toLocaleString('en-US', { maximumFractionDigits: 2 })}</p>
          </div>
        </div>
      )}

      {metrics && (
        <div className="metrics-section">
          <h2>Seller Metrics</h2>
          <div className="metrics-grid">
            <div className="metric-card">
              <h3>Average Rating</h3>
              <p className="value">{metrics.averageRating.toFixed(1)}/5.0</p>
              <p className="subtext">{metrics.totalRatings} ratings</p>
            </div>
            <div className="metric-card">
              <h3>Response Time</h3>
              <p className="value">{metrics.averageResponseHours}h</p>
              <p className="subtext">Average</p>
            </div>
            <div className="metric-card">
              <h3>Return Rate</h3>
              <p className="value">{metrics.returnRate}%</p>
              <p className="subtext">{metrics.totalSales} sales</p>
            </div>
          </div>
        </div>
      )}

      {trends.length > 0 && (
        <div className="trends-section">
          <h2>Sales Trends</h2>
          <table className="data-table">
            <thead>
              <tr>
                <th>Period</th>
                <th>Sales</th>
                <th>Revenue</th>
                <th>Avg Price</th>
              </tr>
            </thead>
            <tbody>
              {trends.map((row, idx) => (
                <tr key={idx}>
                  <td>{row.period}</td>
                  <td>{row.sales_count}</td>
                  <td>${row.revenue.toLocaleString('en-US', { maximumFractionDigits: 2 })}</td>
                  <td>${row.avg_price.toLocaleString('en-US', { maximumFractionDigits: 2 })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {categories.length > 0 && (
        <div className="categories-section">
          <h2>Category Performance</h2>
          <table className="data-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Sales</th>
                <th>Revenue</th>
                <th>Avg Price</th>
                <th>Range</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((row, idx) => (
                <tr key={idx}>
                  <td>{row.category}</td>
                  <td>{row.sales_count}</td>
                  <td>${row.total_revenue.toLocaleString('en-US', { maximumFractionDigits: 2 })}</td>
                  <td>${row.avg_price.toLocaleString('en-US', { maximumFractionDigits: 2 })}</td>
                  <td>${row.min_price.toLocaleString('en-US', { maximumFractionDigits: 2 })} - ${row.max_price.toLocaleString('en-US', { maximumFractionDigits: 2 })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {customers && (
        <div className="customers-section">
          <h2>Customer Insights</h2>
          <div className="customer-stats">
            <div className="stat-card">
              <h3>New Customers</h3>
              <p className="value">{customers.newCustomers}</p>
            </div>
            <div className="stat-card">
              <h3>Returning Customers</h3>
              <p className="value">{customers.returningCustomers}</p>
            </div>
            <div className="stat-card">
              <h3>Avg Customer Value</h3>
              <p className="value">${customers.customerLifetimeValue.average.toLocaleString('en-US', { maximumFractionDigits: 2 })}</p>
            </div>
          </div>
          {customers.repeatCustomers.length > 0 && (
            <div className="repeat-customers">
              <h3>Top Repeat Customers</h3>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Customer ID</th>
                    <th>Purchases</th>
                    <th>Total Spent</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.repeatCustomers.map((row, idx) => (
                    <tr key={idx}>
                      <td>{row.buyer_id}</td>
                      <td>{row.purchase_count}</td>
                      <td>${row.total_spent.toLocaleString('en-US', { maximumFractionDigits: 2 })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ReportBuilder({ onClose }) {
  const [config, setConfig] = useState({
    name: '',
    includeDashboard: true,
    includeTrends: true,
    includeCategories: true,
    includeMetrics: true,
    includeCustomers: true,
    trendPeriod: 'monthly',
    startDate: '',
    endDate: ''
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setConfig(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/analytics/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });

      if (res.ok) {
        alert('Report generated successfully!');
        onClose();
      }
    } catch (error) {
      console.error('Error generating report:', error);
    }
  };

  return (
    <div className="report-builder">
      <h3>Generate Custom Report</h3>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Report Name</label>
          <input
            type="text"
            name="name"
            value={config.name}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <h4>Include Sections</h4>
          <label>
            <input
              type="checkbox"
              name="includeDashboard"
              checked={config.includeDashboard}
              onChange={handleChange}
            />
            Dashboard Overview
          </label>
          <label>
            <input
              type="checkbox"
              name="includeTrends"
              checked={config.includeTrends}
              onChange={handleChange}
            />
            Sales Trends
          </label>
          <label>
            <input
              type="checkbox"
              name="includeCategories"
              checked={config.includeCategories}
              onChange={handleChange}
            />
            Category Performance
          </label>
          <label>
            <input
              type="checkbox"
              name="includeMetrics"
              checked={config.includeMetrics}
              onChange={handleChange}
            />
            Seller Metrics
          </label>
          <label>
            <input
              type="checkbox"
              name="includeCustomers"
              checked={config.includeCustomers}
              onChange={handleChange}
            />
            Customer Insights
          </label>
        </div>

        <div className="form-group">
          <label>Trend Period</label>
          <select name="trendPeriod" value={config.trendPeriod} onChange={handleChange}>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
        </div>

        <div className="form-group">
          <label>Start Date</label>
          <input
            type="date"
            name="startDate"
            value={config.startDate}
            onChange={handleChange}
          />
        </div>

        <div className="form-group">
          <label>End Date</label>
          <input
            type="date"
            name="endDate"
            value={config.endDate}
            onChange={handleChange}
          />
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary">Generate Report</button>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </div>
  );
}
