/**
 * P&L Dashboard Component
 * Task 1211: Profit and Loss tracking and visualization
 */

import React, { useState, useEffect } from 'react';
import '../styles/pnl.css';

export default function PnLDashboard() {
  const [pnlSummary, setPnLSummary] = useState(null);
  const [pnlByPeriod, setPnLByPeriod] = useState([]);
  const [pnlByPlayer, setPnLByPlayer] = useState([]);
  const [extremes, setExtremes] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('monthly');
  const [dateRange, setDateRange] = useState({
    startDate: null,
    endDate: null
  });

  useEffect(() => {
    fetchPnLData();
  }, [period, dateRange]);

  const fetchPnLData = async () => {
    try {
      setLoading(true);

      // Fetch P&L summary
      const queryParams = new URLSearchParams();
      if (dateRange.startDate) queryParams.append('startDate', dateRange.startDate);
      if (dateRange.endDate) queryParams.append('endDate', dateRange.endDate);

      const summaryRes = await fetch(`/api/pnl/summary?${queryParams}`);
      const summaryData = await summaryRes.json();
      setPnLSummary(summaryData);

      // Fetch P&L by period
      const periodRes = await fetch(`/api/pnl/by-period?period=${period}`);
      const periodData = await periodRes.json();
      setPnLByPeriod(periodData);

      // Fetch P&L by player
      const playerRes = await fetch('/api/pnl/by-player');
      const playerData = await playerRes.json();
      setPnLByPlayer(playerData);

      // Fetch performance extremes
      const extremesRes = await fetch('/api/pnl/extremes');
      const extremesData = await extremesRes.json();
      setExtremes(extremesData);
    } catch (error) {
      console.error('Error fetching P&L data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="pnl-dashboard loading">Loading P&L data...</div>;
  }

  return (
    <div className="pnl-dashboard">
      <div className="dashboard-header">
        <h1>Profit & Loss Dashboard</h1>
        <div className="period-selector">
          <select value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </select>
        </div>
      </div>

      {pnlSummary && (
        <div className="pnl-summary">
          <div className="summary-section">
            <h2>Realized P&L</h2>
            <div className="summary-cards">
              <div className={`summary-card ${pnlSummary.realized.totalGainLoss >= 0 ? 'positive' : 'negative'}`}>
                <h3>Total Gain/Loss</h3>
                <p className="value">${pnlSummary.realized.totalGainLoss.toLocaleString('en-US', { maximumFractionDigits: 2 })}</p>
              </div>
              <div className="summary-card">
                <h3>Total Sales</h3>
                <p className="value">{pnlSummary.realized.totalSales}</p>
              </div>
              <div className="summary-card positive">
                <h3>Winning Sales</h3>
                <p className="value">{pnlSummary.realized.winningSales}</p>
              </div>
              <div className="summary-card negative">
                <h3>Losing Sales</h3>
                <p className="value">{pnlSummary.realized.losingSales}</p>
              </div>
              <div className="summary-card">
                <h3>Win Rate</h3>
                <p className="value">{pnlSummary.realized.winRate}%</p>
              </div>
              <div className="summary-card">
                <h3>Avg Gain/Loss</h3>
                <p className={`value ${pnlSummary.realized.avgGainLoss >= 0 ? 'positive' : 'negative'}`}>
                  ${pnlSummary.realized.avgGainLoss.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                </p>
              </div>
            </div>
          </div>

          <div className="summary-section">
            <h2>Unrealized P&L</h2>
            <div className="summary-cards">
              <div className={`summary-card ${pnlSummary.unrealized.totalGainLoss >= 0 ? 'positive' : 'negative'}`}>
                <h3>Total Gain/Loss</h3>
                <p className="value">${pnlSummary.unrealized.totalGainLoss.toLocaleString('en-US', { maximumFractionDigits: 2 })}</p>
              </div>
              <div className="summary-card">
                <h3>Total Cards</h3>
                <p className="value">{pnlSummary.unrealized.totalCards}</p>
              </div>
              <div className="summary-card positive">
                <h3>Winning Cards</h3>
                <p className="value">{pnlSummary.unrealized.winningCards}</p>
              </div>
              <div className="summary-card negative">
                <h3>Losing Cards</h3>
                <p className="value">{pnlSummary.unrealized.losingCards}</p>
              </div>
              <div className="summary-card">
                <h3>Win Rate</h3>
                <p className="value">{pnlSummary.unrealized.winRate}%</p>
              </div>
              <div className="summary-card">
                <h3>Avg Gain/Loss</h3>
                <p className={`value ${pnlSummary.unrealized.avgGainLoss >= 0 ? 'positive' : 'negative'}`}>
                  ${pnlSummary.unrealized.avgGainLoss.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                </p>
              </div>
            </div>
          </div>

          <div className="summary-section">
            <h2>Combined Summary</h2>
            <div className="summary-cards">
              <div className={`summary-card ${pnlSummary.combined.totalGainLoss >= 0 ? 'positive' : 'negative'}`}>
                <h3>Total Gain/Loss</h3>
                <p className="value">${pnlSummary.combined.totalGainLoss.toLocaleString('en-US', { maximumFractionDigits: 2 })}</p>
              </div>
              <div className="summary-card">
                <h3>Total Invested</h3>
                <p className="value">${pnlSummary.combined.totalInvested.toLocaleString('en-US', { maximumFractionDigits: 2 })}</p>
              </div>
              <div className="summary-card">
                <h3>Current Value</h3>
                <p className="value">${pnlSummary.combined.totalCurrentValue.toLocaleString('en-US', { maximumFractionDigits: 2 })}</p>
              </div>
              <div className="summary-card">
                <h3>ROI</h3>
                <p className={`value ${pnlSummary.combined.roi >= 0 ? 'positive' : 'negative'}`}>
                  {pnlSummary.combined.roi}%
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="charts-section">
        {pnlByPeriod.length > 0 && (
          <div className="chart-container">
            <h2>P&L by {period.charAt(0).toUpperCase() + period.slice(1)}</h2>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Period</th>
                  <th>Sales</th>
                  <th>Total Gain/Loss</th>
                  <th>Avg Gain/Loss</th>
                  <th>Wins</th>
                  <th>Losses</th>
                </tr>
              </thead>
              <tbody>
                {pnlByPeriod.map((row, idx) => (
                  <tr key={idx}>
                    <td>{row.period}</td>
                    <td>{row.sales_count}</td>
                    <td className={row.total_gain_loss >= 0 ? 'positive' : 'negative'}>
                      ${row.total_gain_loss.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                    </td>
                    <td className={row.avg_gain_loss >= 0 ? 'positive' : 'negative'}>
                      ${row.avg_gain_loss.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                    </td>
                    <td>{row.winning_sales}</td>
                    <td>{row.losing_sales}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pnlByPlayer.length > 0 && (
          <div className="chart-container">
            <h2>P&L by Player</h2>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Player</th>
                  <th>Sales</th>
                  <th>Total Gain/Loss</th>
                  <th>Avg Gain/Loss</th>
                  <th>Wins</th>
                  <th>Losses</th>
                </tr>
              </thead>
              <tbody>
                {pnlByPlayer.map((row, idx) => (
                  <tr key={idx}>
                    <td>{row.player_name}</td>
                    <td>{row.sales_count}</td>
                    <td className={row.total_gain_loss >= 0 ? 'positive' : 'negative'}>
                      ${row.total_gain_loss.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                    </td>
                    <td className={row.avg_gain_loss >= 0 ? 'positive' : 'negative'}>
                      ${row.avg_gain_loss.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                    </td>
                    <td>{row.winning_sales}</td>
                    <td>{row.losing_sales}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {extremes && (
        <div className="extremes-section">
          <div className="extremes-group">
            <h2>Best Performers</h2>
            <div className="extremes-list">
              {extremes.bestPerformers.map((card, idx) => (
                <div key={idx} className="extreme-item positive">
                  <p className="card-info">{card.card_name} - {card.player_name} ({card.card_year})</p>
                  <p className="grade">Grade: {card.grade}</p>
                  <p className="gain">${card.gain_loss.toLocaleString('en-US', { maximumFractionDigits: 2 })} ({card.roi_percent.toFixed(1)}%)</p>
                  <p className="holding">Held: {card.holding_days} days</p>
                </div>
              ))}
            </div>
          </div>

          <div className="extremes-group">
            <h2>Worst Performers</h2>
            <div className="extremes-list">
              {extremes.worstPerformers.map((card, idx) => (
                <div key={idx} className="extreme-item negative">
                  <p className="card-info">{card.card_name} - {card.player_name} ({card.card_year})</p>
                  <p className="grade">Grade: {card.grade}</p>
                  <p className="loss">${card.gain_loss.toLocaleString('en-US', { maximumFractionDigits: 2 })} ({card.roi_percent.toFixed(1)}%)</p>
                  <p className="holding">Held: {card.holding_days} days</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
