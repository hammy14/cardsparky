/**
 * Portfolio Dashboard Component
 * Task 1211: Main portfolio management interface
 */

import React, { useState, useEffect } from 'react';
import '../styles/portfolio.css';

export default function PortfolioDashboard() {
  const [overview, setOverview] = useState(null);
  const [cards, setCards] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({});
  const [showAddCard, setShowAddCard] = useState(false);

  useEffect(() => {
    fetchPortfolioData();
  }, [page, filters]);

  const fetchPortfolioData = async () => {
    try {
      setLoading(true);

      // Fetch overview
      const overviewRes = await fetch('/api/portfolio/overview');
      const overviewData = await overviewRes.json();
      setOverview(overviewData);

      // Fetch cards
      const queryParams = new URLSearchParams({ page, limit: 20, ...filters });
      const cardsRes = await fetch(`/api/portfolio/cards?${queryParams}`);
      const cardsData = await cardsRes.json();
      setCards(cardsData.cards);

      // Fetch statistics
      const statsRes = await fetch('/api/portfolio/statistics');
      const statsData = await statsRes.json();
      setStats(statsData);
    } catch (error) {
      console.error('Error fetching portfolio data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddCard = async (cardData) => {
    try {
      const res = await fetch('/api/portfolio/cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cardData)
      });

      if (res.ok) {
        setShowAddCard(false);
        fetchPortfolioData();
      }
    } catch (error) {
      console.error('Error adding card:', error);
    }
  };

  const handleRemoveCard = async (cardId) => {
    if (window.confirm('Are you sure you want to remove this card from your portfolio?')) {
      try {
        const res = await fetch(`/api/portfolio/cards/${cardId}`, { method: 'DELETE' });
        if (res.ok) {
          fetchPortfolioData();
        }
      } catch (error) {
        console.error('Error removing card:', error);
      }
    }
  };

  if (loading) {
    return <div className="portfolio-dashboard loading">Loading portfolio...</div>;
  }

  return (
    <div className="portfolio-dashboard">
      <div className="dashboard-header">
        <h1>Portfolio Dashboard</h1>
        <button className="btn btn-primary" onClick={() => setShowAddCard(!showAddCard)}>
          {showAddCard ? 'Cancel' : '+ Add Card'}
        </button>
      </div>

      {showAddCard && <AddCardForm onSubmit={handleAddCard} onCancel={() => setShowAddCard(false)} />}

      {overview && (
        <div className="overview-section">
          <div className="overview-card">
            <h3>Total Cards</h3>
            <p className="value">{overview.totalCards}</p>
          </div>
          <div className="overview-card">
            <h3>Portfolio Value</h3>
            <p className="value">${overview.totalValue.toLocaleString('en-US', { maximumFractionDigits: 2 })}</p>
          </div>
          <div className="overview-card">
            <h3>Total Cost</h3>
            <p className="value">${overview.totalCost.toLocaleString('en-US', { maximumFractionDigits: 2 })}</p>
          </div>
          <div className={`overview-card ${overview.unrealizedGainLoss >= 0 ? 'positive' : 'negative'}`}>
            <h3>Unrealized Gain/Loss</h3>
            <p className="value">${overview.unrealizedGainLoss.toLocaleString('en-US', { maximumFractionDigits: 2 })}</p>
            <p className="percent">{overview.unrealizedGainLossPercent}%</p>
          </div>
        </div>
      )}

      {stats && (
        <div className="statistics-section">
          <div className="stat-group">
            <h3>Statistics</h3>
            <div className="stat-items">
              <div className="stat-item">
                <span className="label">Total Owned:</span>
                <span className="value">{stats.totalOwned}</span>
              </div>
              <div className="stat-item">
                <span className="label">Currently Held:</span>
                <span className="value">{stats.currentCards}</span>
              </div>
              <div className="stat-item">
                <span className="label">Sold:</span>
                <span className="value">{stats.soldCards}</span>
              </div>
              <div className="stat-item">
                <span className="label">Realized Gains:</span>
                <span className={`value ${stats.totalRealizedGains >= 0 ? 'positive' : 'negative'}`}>
                  ${stats.totalRealizedGains.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="stat-item">
                <span className="label">Win Rate:</span>
                <span className="value">{stats.winRate}%</span>
              </div>
              <div className="stat-item">
                <span className="label">Avg Holding:</span>
                <span className="value">{stats.averageHoldingDays} days</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="cards-section">
        <h2>Portfolio Cards</h2>
        <div className="cards-table">
          <table>
            <thead>
              <tr>
                <th>Card</th>
                <th>Player</th>
                <th>Year</th>
                <th>Grade</th>
                <th>Purchase Price</th>
                <th>Current Value</th>
                <th>Gain/Loss</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {cards.map(card => (
                <tr key={card.id}>
                  <td>{card.card_name}</td>
                  <td>{card.player_name}</td>
                  <td>{card.card_year}</td>
                  <td>{card.grade}</td>
                  <td>${card.purchase_price.toLocaleString('en-US', { maximumFractionDigits: 2 })}</td>
                  <td>${card.current_value.toLocaleString('en-US', { maximumFractionDigits: 2 })}</td>
                  <td className={card.current_value - card.purchase_price >= 0 ? 'positive' : 'negative'}>
                    ${(card.current_value - card.purchase_price).toLocaleString('en-US', { maximumFractionDigits: 2 })}
                  </td>
                  <td>
                    <button className="btn btn-sm btn-danger" onClick={() => handleRemoveCard(card.id)}>
                      Sell
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {overview && overview.topPerformers && (
        <div className="performers-section">
          <div className="performers-group">
            <h3>Top Performers</h3>
            <div className="performers-list">
              {overview.topPerformers.map((card, idx) => (
                <div key={idx} className="performer-item positive">
                  <p className="card-name">{card.card_name}</p>
                  <p className="player-name">{card.player_name}</p>
                  <p className="gain">${card.gain_loss.toLocaleString('en-US', { maximumFractionDigits: 2 })} ({card.gain_loss_percent.toFixed(1)}%)</p>
                </div>
              ))}
            </div>
          </div>

          <div className="performers-group">
            <h3>Worst Performers</h3>
            <div className="performers-list">
              {overview.worstPerformers.map((card, idx) => (
                <div key={idx} className="performer-item negative">
                  <p className="card-name">{card.card_name}</p>
                  <p className="player-name">{card.player_name}</p>
                  <p className="loss">${card.gain_loss.toLocaleString('en-US', { maximumFractionDigits: 2 })} ({card.gain_loss_percent.toFixed(1)}%)</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AddCardForm({ onSubmit, onCancel }) {
  const [formData, setFormData] = useState({
    cardName: '',
    playerName: '',
    cardYear: new Date().getFullYear(),
    grade: 8,
    purchasePrice: 0,
    currentValue: 0,
    purchaseDate: new Date().toISOString().split('T')[0]
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name.includes('Price') || name.includes('Value') || name === 'grade' || name === 'cardYear'
        ? parseFloat(value)
        : value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <div className="add-card-form">
      <h3>Add Card to Portfolio</h3>
      <form onSubmit={handleSubmit}>
        <div className="form-row">
          <div className="form-group">
            <label>Card Name</label>
            <input
              type="text"
              name="cardName"
              value={formData.cardName}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label>Player Name</label>
            <input
              type="text"
              name="playerName"
              value={formData.playerName}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Year</label>
            <input
              type="number"
              name="cardYear"
              value={formData.cardYear}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label>Grade</label>
            <input
              type="number"
              name="grade"
              min="1"
              max="10"
              step="0.5"
              value={formData.grade}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Purchase Price</label>
            <input
              type="number"
              name="purchasePrice"
              min="0"
              step="0.01"
              value={formData.purchasePrice}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label>Current Value</label>
            <input
              type="number"
              name="currentValue"
              min="0"
              step="0.01"
              value={formData.currentValue}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Purchase Date</label>
            <input
              type="date"
              name="purchaseDate"
              value={formData.purchaseDate}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary">Add Card</button>
          <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
        </div>
      </form>
    </div>
  );
}
