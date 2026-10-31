import { useState } from 'react';
import './PriceTrackerPage.css';

export default function PriceTrackerPage() {
  const [selectedCard, setSelectedCard] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [timeRange, setTimeRange] = useState('30days');

  // Mock data for demonstration
  const mockCards = [
    {
      id: 1,
      name: 'LeBron James 2003 Rookie',
      set: 'Upper Deck',
      grade: 'PSA 9',
      recentSales: [
        { date: '2026-05-10', price: 2500 },
        { date: '2026-05-05', price: 2450 },
        { date: '2026-04-28', price: 2400 },
        { date: '2026-04-20', price: 2350 },
        { date: '2026-04-10', price: 2300 },
      ],
      trend: 'rising',
      avgPrice: 2400,
      highPrice: 2500,
      lowPrice: 2300,
    },
    {
      id: 2,
      name: 'Tom Brady 2000 Rookie',
      set: 'Playoff Contenders',
      grade: 'PSA 8',
      recentSales: [
        { date: '2026-05-10', price: 850 },
        { date: '2026-05-05', price: 875 },
        { date: '2026-04-28', price: 900 },
        { date: '2026-04-20', price: 920 },
        { date: '2026-04-10', price: 950 },
      ],
      trend: 'cooling',
      avgPrice: 899,
      highPrice: 950,
      lowPrice: 850,
    },
    {
      id: 3,
      name: 'Mike Trout 2011 Rookie',
      set: 'Topps Update',
      grade: 'PSA 10',
      recentSales: [
        { date: '2026-05-10', price: 3200 },
        { date: '2026-05-05', price: 3200 },
        { date: '2026-04-28', price: 3200 },
        { date: '2026-04-20', price: 3200 },
        { date: '2026-04-10', price: 3200 },
      ],
      trend: 'flat',
      avgPrice: 3200,
      highPrice: 3200,
      lowPrice: 3200,
    },
  ];

  const filteredCards = mockCards.filter(card =>
    card.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    card.set.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getTrendIcon = (trend) => {
    switch (trend) {
      case 'rising':
        return '📈';
      case 'cooling':
        return '📉';
      case 'flat':
        return '➡️';
      default:
        return '•';
    }
  };

  const getTrendColor = (trend) => {
    switch (trend) {
      case 'rising':
        return '#4CAF50';
      case 'cooling':
        return '#FF6B6B';
      case 'flat':
        return '#FFA500';
      default:
        return '#999';
    }
  };

  return (
    <div className="price-tracker-page">
      <div className="tracker-header">
        <h1>💰 Price Tracker Tool</h1>
        <p>Monitor recent sales history and price trends for cards you're tracking</p>
      </div>

      <div className="tracker-controls">
        <div className="search-box">
          <input
            type="text"
            placeholder="Search by player, set, or card name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>

        <div className="time-range-selector">
          <label>Time Range:</label>
          <select value={timeRange} onChange={(e) => setTimeRange(e.target.value)}>
            <option value="7days">Last 7 Days</option>
            <option value="30days">Last 30 Days</option>
            <option value="90days">Last 90 Days</option>
            <option value="1year">Last Year</option>
            <option value="all">All Time</option>
          </select>
        </div>
      </div>

      <div className="tracker-content">
        <div className="cards-list">
          <h2>Tracked Cards</h2>
          {filteredCards.length === 0 ? (
            <div className="empty-state">
              <p>No cards found matching your search.</p>
            </div>
          ) : (
            <div className="cards-grid">
              {filteredCards.map(card => (
                <div
                  key={card.id}
                  className={`card-item ${selectedCard?.id === card.id ? 'selected' : ''}`}
                  onClick={() => setSelectedCard(card)}
                >
                  <div className="card-header">
                    <h3>{card.name}</h3>
                    <span className="trend-badge" style={{ color: getTrendColor(card.trend) }}>
                      {getTrendIcon(card.trend)} {card.trend}
                    </span>
                  </div>
                  <div className="card-meta">
                    <span className="set">{card.set}</span>
                    <span className="grade">{card.grade}</span>
                  </div>
                  <div className="price-summary">
                    <div className="current-price">
                      <span className="label">Current</span>
                      <span className="price">${card.recentSales[0].price.toLocaleString()}</span>
                    </div>
                    <div className="avg-price">
                      <span className="label">30-Day Avg</span>
                      <span className="price">${card.avgPrice.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {selectedCard && (
          <div className="card-details">
            <h2>Price History & Analysis</h2>
            <div className="details-header">
              <h3>{selectedCard.name}</h3>
              <span className="grade-badge">{selectedCard.grade}</span>
            </div>

            <div className="price-stats">
              <div className="stat">
                <span className="label">Current Price</span>
                <span className="value">${selectedCard.recentSales[0].price.toLocaleString()}</span>
              </div>
              <div className="stat">
                <span className="label">30-Day High</span>
                <span className="value">${selectedCard.highPrice.toLocaleString()}</span>
              </div>
              <div className="stat">
                <span className="label">30-Day Low</span>
                <span className="value">${selectedCard.lowPrice.toLocaleString()}</span>
              </div>
              <div className="stat">
                <span className="label">30-Day Average</span>
                <span className="value">${selectedCard.avgPrice.toLocaleString()}</span>
              </div>
            </div>

            <div className="trend-analysis">
              <h4>Trend Analysis</h4>
              <div className="trend-info">
                <span className="trend-icon" style={{ color: getTrendColor(selectedCard.trend) }}>
                  {getTrendIcon(selectedCard.trend)}
                </span>
                <div className="trend-text">
                  <p className="trend-label">
                    {selectedCard.trend === 'rising' && 'Price is Rising'}
                    {selectedCard.trend === 'cooling' && 'Price is Cooling'}
                    {selectedCard.trend === 'flat' && 'Price is Stable'}
                  </p>
                  <p className="trend-description">
                    {selectedCard.trend === 'rising' && 'Strong upward momentum. Good time to sell if you own this card.'}
                    {selectedCard.trend === 'cooling' && 'Downward pressure. Consider waiting before buying.'}
                    {selectedCard.trend === 'flat' && 'Stable market. Good for long-term holding.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="sales-history">
              <h4>Recent Sales</h4>
              <table className="sales-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Price</th>
                    <th>Change</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedCard.recentSales.map((sale, idx) => {
                    const prevPrice = idx < selectedCard.recentSales.length - 1 
                      ? selectedCard.recentSales[idx + 1].price 
                      : sale.price;
                    const change = sale.price - prevPrice;
                    const changePercent = ((change / prevPrice) * 100).toFixed(1);
                    
                    return (
                      <tr key={idx}>
                        <td>{sale.date}</td>
                        <td>${sale.price.toLocaleString()}</td>
                        <td className={change >= 0 ? 'positive' : 'negative'}>
                          {change >= 0 ? '+' : ''}{change > 0 ? '$' : ''}{change.toLocaleString()} ({changePercent}%)
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="action-buttons">
              <button className="btn btn-primary">Set Price Alert</button>
              <button className="btn btn-secondary">Export Data</button>
              <button className="btn btn-secondary">Add to Portfolio</button>
            </div>
          </div>
        )}
      </div>

      <div className="tracker-tips">
        <h3>💡 Price Tracking Tips</h3>
        <ul>
          <li><strong>Rising Trends:</strong> Good time to sell if you own the card. Demand is strong.</li>
          <li><strong>Cooling Trends:</strong> Wait before buying. Prices may continue to decline.</li>
          <li><strong>Flat Trends:</strong> Stable market. Good for long-term holding and collecting.</li>
          <li><strong>Set Alerts:</strong> Get notified when prices hit your target buy or sell range.</li>
          <li><strong>Compare Grades:</strong> Track the same card in different grades to find value.</li>
          <li><strong>Monitor Seasonality:</strong> Some cards spike around holidays or sports seasons.</li>
        </ul>
      </div>
    </div>
  );
}
