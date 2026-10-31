import { useState, useEffect } from 'react';
import '../styles/portfolio.css';

export default function PortfolioPage() {
  const [activeSection, setActiveSection] = useState('dashboard');
  const [portfolioData, setPortfolioData] = useState(null);
  const [pnlData, setPnlData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        // Fetch portfolio data
        const portRes = await fetch('/api/portfolio/dashboard');
        const portData = await portRes.json();
        setPortfolioData(portData);

        // Fetch P&L data
        const pnlRes = await fetch('/api/pnl/dashboard');
        const pnlDataRes = await pnlRes.json();
        setPnlData(pnlDataRes);
      } catch (error) {
        console.error('Error fetching portfolio data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const sections = [
    { key: 'dashboard', label: 'Portfolio Dashboard', icon: '📊' },
    { key: 'pnl', label: 'P&L Analysis', icon: '📈' },
    { key: 'registry', label: 'Set Registry', icon: '📋' },
    { key: 'benchmark', label: 'Portfolio Benchmarking', icon: '🎯' },
    { key: 'alerts', label: 'Investment Alerts', icon: '🔔' },
    { key: 'indexes', label: 'Market Indexes', icon: '📉' },
    { key: 'pricing', label: 'Predictive Pricing', icon: '🔮' },
  ];

  if (loading) {
    return <div className="portfolio-page"><p>Loading portfolio data...</p></div>;
  }

  return (
    <div className="portfolio-page">
      <div className="portfolio-header">
        <h1>💼 Portfolio & Investments</h1>
        <p>Track your card collection and investment performance</p>
      </div>

      <nav className="portfolio-nav">
        {sections.map(section => (
          <button
            key={section.key}
            className={`portfolio-nav-btn ${activeSection === section.key ? 'active' : ''}`}
            onClick={() => setActiveSection(section.key)}
          >
            {section.icon} {section.label}
          </button>
        ))}
      </nav>

      <div className="portfolio-content">
        {activeSection === 'dashboard' && (
          <div className="portfolio-section">
            <h2>Portfolio Dashboard</h2>
            {portfolioData ? (
              <div className="dashboard-grid">
                <div className="stat-card">
                  <label>Total Cards</label>
                  <p className="stat-value">{portfolioData.totalCards || 0}</p>
                </div>
                <div className="stat-card">
                  <label>Portfolio Value</label>
                  <p className="stat-value">${portfolioData.totalValue || '0.00'}</p>
                </div>
                <div className="stat-card">
                  <label>Average Card Value</label>
                  <p className="stat-value">${portfolioData.avgValue || '0.00'}</p>
                </div>
                <div className="stat-card">
                  <label>Highest Value Card</label>
                  <p className="stat-value">${portfolioData.maxValue || '0.00'}</p>
                </div>
                <div className="stat-card">
                  <label>Graded Cards</label>
                  <p className="stat-value">{portfolioData.gradedCards || 0}</p>
                </div>
                <div className="stat-card">
                  <label>Raw Cards</label>
                  <p className="stat-value">{portfolioData.rawCards || 0}</p>
                </div>
              </div>
            ) : (
              <p>No portfolio data available</p>
            )}
          </div>
        )}

        {activeSection === 'pnl' && (
          <div className="portfolio-section">
            <h2>P&L Analysis</h2>
            {pnlData ? (
              <div className="pnl-grid">
                <div className="pnl-card">
                  <h3>Total Gain/Loss</h3>
                  <p className={`pnl-value ${pnlData.totalGain >= 0 ? 'positive' : 'negative'}`}>
                    ${pnlData.totalGain || '0.00'}
                  </p>
                  <p className="pnl-percent">{pnlData.gainPercent || '0'}%</p>
                </div>
                <div className="pnl-card">
                  <h3>Realized Gains</h3>
                  <p className="pnl-value positive">${pnlData.realizedGains || '0.00'}</p>
                </div>
                <div className="pnl-card">
                  <h3>Unrealized Gains</h3>
                  <p className="pnl-value positive">${pnlData.unrealizedGains || '0.00'}</p>
                </div>
                <div className="pnl-card">
                  <h3>Total Invested</h3>
                  <p className="pnl-value">${pnlData.totalInvested || '0.00'}</p>
                </div>
              </div>
            ) : (
              <p>No P&L data available</p>
            )}
          </div>
        )}

        {activeSection === 'registry' && (
          <div className="portfolio-section">
            <h2>Set Registry</h2>
            <div className="registry-list">
              <div className="registry-card">
                <h3>1989 Topps Baseball</h3>
                <p>Cards Owned: 45/792</p>
                <p>Completion: 5.7%</p>
                <button className="btn-secondary">View Set</button>
              </div>
              <div className="registry-card">
                <h3>1986 Fleer Basketball</h3>
                <p>Cards Owned: 120/132</p>
                <p>Completion: 90.9%</p>
                <button className="btn-secondary">View Set</button>
              </div>
              <div className="registry-card">
                <h3>2000 Pokemon Base Set</h3>
                <p>Cards Owned: 89/102</p>
                <p>Completion: 87.3%</p>
                <button className="btn-secondary">View Set</button>
              </div>
            </div>
          </div>
        )}

        {activeSection === 'benchmark' && (
          <div className="portfolio-section">
            <h2>Portfolio Benchmarking</h2>
            <div className="benchmark-grid">
              <div className="benchmark-card">
                <h3>Your Performance</h3>
                <p className="benchmark-value">+15.3%</p>
                <p className="benchmark-label">YTD Return</p>
              </div>
              <div className="benchmark-card">
                <h3>Market Average</h3>
                <p className="benchmark-value">+8.2%</p>
                <p className="benchmark-label">YTD Return</p>
              </div>
              <div className="benchmark-card">
                <h3>Outperformance</h3>
                <p className="benchmark-value positive">+7.1%</p>
                <p className="benchmark-label">Above Market</p>
              </div>
              <div className="benchmark-card">
                <h3>Rank</h3>
                <p className="benchmark-value">Top 15%</p>
                <p className="benchmark-label">Among Users</p>
              </div>
            </div>
          </div>
        )}

        {activeSection === 'alerts' && (
          <div className="portfolio-section">
            <h2>Investment Alerts</h2>
            <div className="alerts-list">
              <div className="alert-item alert-info">
                <span className="alert-icon">ℹ️</span>
                <div className="alert-content">
                  <h4>Price Alert: 1989 Topps PSA 10</h4>
                  <p>Your watched card increased 12% in value</p>
                  <p className="alert-time">2 hours ago</p>
                </div>
              </div>
              <div className="alert-item alert-warning">
                <span className="alert-icon">⚠️</span>
                <div className="alert-content">
                  <h4>Market Alert: Baseball Cards</h4>
                  <p>Market volatility detected in your category</p>
                  <p className="alert-time">5 hours ago</p>
                </div>
              </div>
              <div className="alert-item alert-success">
                <span className="alert-icon">✅</span>
                <div className="alert-content">
                  <h4>Portfolio Milestone</h4>
                  <p>Your portfolio reached $50,000 in value</p>
                  <p className="alert-time">1 day ago</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeSection === 'indexes' && (
          <div className="portfolio-section">
            <h2>Market Indexes</h2>
            <div className="indexes-grid">
              <div className="index-card">
                <h3>Baseball Index</h3>
                <p className="index-value">+5.2%</p>
                <p className="index-change">↑ Last 30 days</p>
              </div>
              <div className="index-card">
                <h3>Basketball Index</h3>
                <p className="index-value">+8.7%</p>
                <p className="index-change">↑ Last 30 days</p>
              </div>
              <div className="index-card">
                <h3>Football Index</h3>
                <p className="index-value">+3.1%</p>
                <p className="index-change">↑ Last 30 days</p>
              </div>
              <div className="index-card">
                <h3>Pokemon Index</h3>
                <p className="index-value">+12.4%</p>
                <p className="index-change">↑ Last 30 days</p>
              </div>
            </div>
          </div>
        )}

        {activeSection === 'pricing' && (
          <div className="portfolio-section">
            <h2>Predictive Pricing</h2>
            <div className="pricing-grid">
              <div className="pricing-card">
                <h3>1989 Topps PSA 10</h3>
                <p className="current-price">Current: $2,500</p>
                <p className="predicted-price">Predicted (30 days): $2,750</p>
                <p className="prediction-confidence">Confidence: 87%</p>
              </div>
              <div className="pricing-card">
                <h3>1986 Fleer Jordan PSA 9</h3>
                <p className="current-price">Current: $8,500</p>
                <p className="predicted-price">Predicted (30 days): $8,200</p>
                <p className="prediction-confidence">Confidence: 72%</p>
              </div>
              <div className="pricing-card">
                <h3>2000 Pokemon Charizard PSA 8</h3>
                <p className="current-price">Current: $1,200</p>
                <p className="predicted-price">Predicted (30 days): $1,450</p>
                <p className="prediction-confidence">Confidence: 91%</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
