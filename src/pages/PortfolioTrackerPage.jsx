import { useState } from 'react';
import './PortfolioTrackerPage.css';

export default function PortfolioTrackerPage() {
  const [portfolio, setPortfolio] = useState([
    {
      id: 1,
      player: 'LeBron James',
      set: 'Upper Deck',
      year: 2003,
      grade: 'PSA 9',
      purchasePrice: 1800,
      currentPrice: 2500,
      purchaseDate: '2025-06-15',
      fees: 150,
      quantity: 1,
    },
    {
      id: 2,
      player: 'Tom Brady',
      set: 'Playoff Contenders',
      year: 2000,
      grade: 'PSA 8',
      purchasePrice: 600,
      currentPrice: 850,
      purchaseDate: '2025-08-20',
      fees: 50,
      quantity: 1,
    },
    {
      id: 3,
      player: 'Mike Trout',
      set: 'Topps Update',
      year: 2011,
      grade: 'PSA 10',
      purchasePrice: 2800,
      currentPrice: 3200,
      purchaseDate: '2025-10-10',
      fees: 100,
      quantity: 1,
    },
  ]);

  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedCard, setSelectedCard] = useState(null);
  const [formData, setFormData] = useState({
    player: '',
    set: '',
    year: '',
    grade: '',
    purchasePrice: '',
    currentPrice: '',
    purchaseDate: '',
    fees: '',
    quantity: 1,
  });

  const calculateMetrics = () => {
    const totalInvested = portfolio.reduce((sum, card) => sum + (card.purchasePrice * card.quantity) + card.fees, 0);
    const totalCurrent = portfolio.reduce((sum, card) => sum + (card.currentPrice * card.quantity), 0);
    const totalGainLoss = totalCurrent - totalInvested;
    const gainLossPercent = totalInvested > 0 ? ((totalGainLoss / totalInvested) * 100).toFixed(1) : 0;

    return {
      totalInvested,
      totalCurrent,
      totalGainLoss,
      gainLossPercent,
      cardCount: portfolio.length,
    };
  };

  const metrics = calculateMetrics();

  const handleAddCard = () => {
    if (formData.player && formData.purchasePrice && formData.currentPrice) {
      const newCard = {
        id: Math.max(...portfolio.map(c => c.id), 0) + 1,
        ...formData,
        purchasePrice: parseFloat(formData.purchasePrice),
        currentPrice: parseFloat(formData.currentPrice),
        fees: parseFloat(formData.fees) || 0,
        quantity: parseInt(formData.quantity) || 1,
      };
      setPortfolio([...portfolio, newCard]);
      setFormData({
        player: '',
        set: '',
        year: '',
        grade: '',
        purchasePrice: '',
        currentPrice: '',
        purchaseDate: '',
        fees: '',
        quantity: 1,
      });
      setShowAddForm(false);
    }
  };

  const handleDeleteCard = (id) => {
    setPortfolio(portfolio.filter(card => card.id !== id));
    setSelectedCard(null);
  };

  const calculateCardMetrics = (card) => {
    const totalInvested = (card.purchasePrice * card.quantity) + card.fees;
    const totalCurrent = card.currentPrice * card.quantity;
    const gainLoss = totalCurrent - totalInvested;
    const gainLossPercent = totalInvested > 0 ? ((gainLoss / totalInvested) * 100).toFixed(1) : 0;
    return { totalInvested, totalCurrent, gainLoss, gainLossPercent };
  };

  return (
    <div className="portfolio-tracker-page">
      <div className="tracker-header">
        <h1>📊 Portfolio Tracker</h1>
        <p>Track your card collection, monitor values, and calculate gains/losses</p>
      </div>

      <div className="portfolio-summary">
        <div className="summary-card">
          <span className="label">Total Invested</span>
          <span className="value">${metrics.totalInvested.toLocaleString('en-US', { maximumFractionDigits: 0 })}</span>
        </div>
        <div className="summary-card">
          <span className="label">Current Value</span>
          <span className="value">${metrics.totalCurrent.toLocaleString('en-US', { maximumFractionDigits: 0 })}</span>
        </div>
        <div className={`summary-card ${metrics.totalGainLoss >= 0 ? 'positive' : 'negative'}`}>
          <span className="label">Total Gain/Loss</span>
          <span className="value">
            {metrics.totalGainLoss >= 0 ? '+' : ''}{metrics.totalGainLoss.toLocaleString('en-US', { maximumFractionDigits: 0 })}
          </span>
          <span className="percent">({metrics.gainLossPercent}%)</span>
        </div>
        <div className="summary-card">
          <span className="label">Cards in Portfolio</span>
          <span className="value">{metrics.cardCount}</span>
        </div>
      </div>

      <div className="portfolio-controls">
        <button
          className="btn btn-primary"
          onClick={() => setShowAddForm(!showAddForm)}
        >
          {showAddForm ? '✕ Cancel' : '+ Add Card'}
        </button>
      </div>

      {showAddForm && (
        <div className="add-card-form">
          <h3>Add Card to Portfolio</h3>
          <div className="form-grid">
            <div className="form-group">
              <label>Player Name *</label>
              <input
                type="text"
                value={formData.player}
                onChange={(e) => setFormData({ ...formData, player: e.target.value })}
                placeholder="e.g., LeBron James"
              />
            </div>
            <div className="form-group">
              <label>Set</label>
              <input
                type="text"
                value={formData.set}
                onChange={(e) => setFormData({ ...formData, set: e.target.value })}
                placeholder="e.g., Upper Deck"
              />
            </div>
            <div className="form-group">
              <label>Year</label>
              <input
                type="number"
                value={formData.year}
                onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                placeholder="e.g., 2003"
              />
            </div>
            <div className="form-group">
              <label>Grade</label>
              <input
                type="text"
                value={formData.grade}
                onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                placeholder="e.g., PSA 9"
              />
            </div>
            <div className="form-group">
              <label>Purchase Price *</label>
              <input
                type="number"
                value={formData.purchasePrice}
                onChange={(e) => setFormData({ ...formData, purchasePrice: e.target.value })}
                placeholder="0.00"
                step="0.01"
              />
            </div>
            <div className="form-group">
              <label>Current Price *</label>
              <input
                type="number"
                value={formData.currentPrice}
                onChange={(e) => setFormData({ ...formData, currentPrice: e.target.value })}
                placeholder="0.00"
                step="0.01"
              />
            </div>
            <div className="form-group">
              <label>Fees</label>
              <input
                type="number"
                value={formData.fees}
                onChange={(e) => setFormData({ ...formData, fees: e.target.value })}
                placeholder="0.00"
                step="0.01"
              />
            </div>
            <div className="form-group">
              <label>Quantity</label>
              <input
                type="number"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                placeholder="1"
                min="1"
              />
            </div>
            <div className="form-group">
              <label>Purchase Date</label>
              <input
                type="date"
                value={formData.purchaseDate}
                onChange={(e) => setFormData({ ...formData, purchaseDate: e.target.value })}
              />
            </div>
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" onClick={handleAddCard}>Add Card</button>
            <button className="btn btn-secondary" onClick={() => setShowAddForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      <div className="portfolio-list">
        <h3>Your Cards</h3>
        {portfolio.length === 0 ? (
          <div className="empty-state">
            <p>No cards in your portfolio yet. Add your first card to get started!</p>
          </div>
        ) : (
          <div className="cards-table-wrapper">
            <table className="portfolio-table">
              <thead>
                <tr>
                  <th>Player</th>
                  <th>Set</th>
                  <th>Grade</th>
                  <th>Purchase Price</th>
                  <th>Current Price</th>
                  <th>Gain/Loss</th>
                  <th>Return %</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {portfolio.map(card => {
                  const metrics = calculateCardMetrics(card);
                  return (
                    <tr
                      key={card.id}
                      className={selectedCard?.id === card.id ? 'selected' : ''}
                      onClick={() => setSelectedCard(card)}
                    >
                      <td className="player-cell">{card.player}</td>
                      <td>{card.set}</td>
                      <td><span className="grade-badge">{card.grade}</span></td>
                      <td>${card.purchasePrice.toLocaleString()}</td>
                      <td>${card.currentPrice.toLocaleString()}</td>
                      <td className={metrics.gainLoss >= 0 ? 'positive' : 'negative'}>
                        {metrics.gainLoss >= 0 ? '+' : ''}{metrics.gainLoss.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                      </td>
                      <td className={metrics.gainLoss >= 0 ? 'positive' : 'negative'}>
                        {metrics.gainLossPercent}%
                      </td>
                      <td className="action-cell">
                        <button
                          className="btn-delete"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteCard(card.id);
                          }}
                        >
                          🗑️
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedCard && (
        <div className="card-detail-panel">
          <div className="detail-header">
            <h2>Card Details</h2>
            <button className="btn-close" onClick={() => setSelectedCard(null)}>✕</button>
          </div>

          <div className="detail-content">
            <div className="detail-info">
              <h3>{selectedCard.player}</h3>
              
              <div className="info-grid">
                <div className="info-item">
                  <span className="label">Set</span>
                  <span className="value">{selectedCard.set}</span>
                </div>
                <div className="info-item">
                  <span className="label">Year</span>
                  <span className="value">{selectedCard.year}</span>
                </div>
                <div className="info-item">
                  <span className="label">Grade</span>
                  <span className="value">{selectedCard.grade}</span>
                </div>
                <div className="info-item">
                  <span className="label">Quantity</span>
                  <span className="value">{selectedCard.quantity}</span>
                </div>
              </div>

              <div className="pricing-section">
                <h4>Pricing</h4>
                <div className="pricing-grid">
                  <div className="pricing-item">
                    <span className="label">Purchase Price</span>
                    <span className="value">${selectedCard.purchasePrice.toLocaleString()}</span>
                  </div>
                  <div className="pricing-item">
                    <span className="label">Current Price</span>
                    <span className="value">${selectedCard.currentPrice.toLocaleString()}</span>
                  </div>
                  <div className="pricing-item">
                    <span className="label">Fees</span>
                    <span className="value">${selectedCard.fees.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <div className={`performance-section ${calculateCardMetrics(selectedCard).gainLoss >= 0 ? 'positive' : 'negative'}`}>
                <h4>Performance</h4>
                <div className="performance-grid">
                  <div className="performance-item">
                    <span className="label">Total Invested</span>
                    <span className="value">${calculateCardMetrics(selectedCard).totalInvested.toLocaleString('en-US', { maximumFractionDigits: 0 })}</span>
                  </div>
                  <div className="performance-item">
                    <span className="label">Current Value</span>
                    <span className="value">${calculateCardMetrics(selectedCard).totalCurrent.toLocaleString('en-US', { maximumFractionDigits: 0 })}</span>
                  </div>
                  <div className="performance-item">
                    <span className="label">Gain/Loss</span>
                    <span className="value">
                      {calculateCardMetrics(selectedCard).gainLoss >= 0 ? '+' : ''}{calculateCardMetrics(selectedCard).gainLoss.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                    </span>
                  </div>
                  <div className="performance-item">
                    <span className="label">Return %</span>
                    <span className="value">{calculateCardMetrics(selectedCard).gainLossPercent}%</span>
                  </div>
                </div>
              </div>

              <div className="action-buttons">
                <button className="btn btn-primary">Update Price</button>
                <button className="btn btn-secondary">Track Price</button>
                <button className="btn btn-secondary">Remove from Portfolio</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="portfolio-tips">
        <h3>💡 Portfolio Tips</h3>
        <ul>
          <li><strong>Track Everything:</strong> Log all purchases including fees and shipping costs.</li>
          <li><strong>Update Prices:</strong> Regularly update current prices to monitor performance.</li>
          <li><strong>Monitor Trends:</strong> Watch for cards that are gaining or losing value.</li>
          <li><strong>Diversify:</strong> Spread investments across different players, sets, and sports.</li>
          <li><strong>Set Goals:</strong> Define target prices for selling to lock in profits.</li>
          <li><strong>Tax Planning:</strong> Keep records for tax reporting on realized gains/losses.</li>
        </ul>
      </div>
    </div>
  );
}
