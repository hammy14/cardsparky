import { useState } from 'react';
import './CardDatabasePage.css';

export default function CardDatabasePage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFilters, setSelectedFilters] = useState({
    sport: '',
    year: '',
    set: '',
    grade: '',
    parallel: '',
  });
  const [selectedCard, setSelectedCard] = useState(null);
  const [viewMode, setViewMode] = useState('grid');

  // Mock card database
  const mockCards = [
    {
      id: 1,
      player: 'LeBron James',
      sport: 'Basketball',
      year: 2003,
      set: 'Upper Deck',
      parallel: 'Base',
      grade: 'PSA 9',
      price: 2500,
      image: '🏀',
      serialNumber: '#1',
    },
    {
      id: 2,
      player: 'Tom Brady',
      sport: 'Football',
      year: 2000,
      set: 'Playoff Contenders',
      parallel: 'Base',
      grade: 'PSA 8',
      price: 850,
      image: '🏈',
      serialNumber: '#1',
    },
    {
      id: 3,
      player: 'Mike Trout',
      sport: 'Baseball',
      year: 2011,
      set: 'Topps Update',
      parallel: 'Gold',
      grade: 'PSA 10',
      price: 3200,
      image: '⚾',
      serialNumber: '#/2011',
    },
    {
      id: 4,
      player: 'Wayne Gretzky',
      sport: 'Hockey',
      year: 1979,
      set: 'O-Pee-Chee',
      parallel: 'Base',
      grade: 'PSA 7',
      price: 5000,
      image: '🏒',
      serialNumber: '#1',
    },
    {
      id: 5,
      player: 'Serena Williams',
      sport: 'Tennis',
      year: 2003,
      set: 'Ace Authentic',
      parallel: 'Base',
      grade: 'PSA 8',
      price: 450,
      image: '🎾',
      serialNumber: '#1',
    },
    {
      id: 6,
      player: 'Cristiano Ronaldo',
      sport: 'Soccer',
      year: 2007,
      set: 'Panini',
      parallel: 'Base',
      grade: 'PSA 9',
      price: 1200,
      image: '⚽',
      serialNumber: '#1',
    },
  ];

  const sports = ['Basketball', 'Football', 'Baseball', 'Hockey', 'Tennis', 'Soccer'];
  const years = [2003, 2000, 2011, 1979, 2007].sort((a, b) => b - a);
  const sets = ['Upper Deck', 'Playoff Contenders', 'Topps Update', 'O-Pee-Chee', 'Ace Authentic', 'Panini'];
  const grades = ['PSA 10', 'PSA 9', 'PSA 8', 'PSA 7', 'PSA 6'];
  const parallels = ['Base', 'Gold', 'Silver', 'Rookie', 'Autograph'];

  const filteredCards = mockCards.filter(card => {
    const matchesSearch = card.player.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         card.set.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSport = !selectedFilters.sport || card.sport === selectedFilters.sport;
    const matchesYear = !selectedFilters.year || card.year === parseInt(selectedFilters.year);
    const matchesSet = !selectedFilters.set || card.set === selectedFilters.set;
    const matchesGrade = !selectedFilters.grade || card.grade === selectedFilters.grade;
    const matchesParallel = !selectedFilters.parallel || card.parallel === selectedFilters.parallel;

    return matchesSearch && matchesSport && matchesYear && matchesSet && matchesGrade && matchesParallel;
  });

  const handleFilterChange = (filterName, value) => {
    setSelectedFilters(prev => ({
      ...prev,
      [filterName]: value,
    }));
  };

  const clearFilters = () => {
    setSelectedFilters({
      sport: '',
      year: '',
      set: '',
      grade: '',
      parallel: '',
    });
    setSearchTerm('');
  };

  return (
    <div className="card-database-page">
      <div className="database-header">
        <h1>🔍 Card Database & Search</h1>
        <p>Search and filter our comprehensive card database by player, set, year, and more</p>
      </div>

      <div className="database-controls">
        <div className="search-section">
          <input
            type="text"
            placeholder="Search by player name, set, or serial number..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>

        <div className="filters-section">
          <div className="filter-group">
            <label>Sport</label>
            <select
              value={selectedFilters.sport}
              onChange={(e) => handleFilterChange('sport', e.target.value)}
            >
              <option value="">All Sports</option>
              {sports.map(sport => (
                <option key={sport} value={sport}>{sport}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>Year</label>
            <select
              value={selectedFilters.year}
              onChange={(e) => handleFilterChange('year', e.target.value)}
            >
              <option value="">All Years</option>
              {years.map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>Set</label>
            <select
              value={selectedFilters.set}
              onChange={(e) => handleFilterChange('set', e.target.value)}
            >
              <option value="">All Sets</option>
              {sets.map(set => (
                <option key={set} value={set}>{set}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>Grade</label>
            <select
              value={selectedFilters.grade}
              onChange={(e) => handleFilterChange('grade', e.target.value)}
            >
              <option value="">All Grades</option>
              {grades.map(grade => (
                <option key={grade} value={grade}>{grade}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>Parallel</label>
            <select
              value={selectedFilters.parallel}
              onChange={(e) => handleFilterChange('parallel', e.target.value)}
            >
              <option value="">All Parallels</option>
              {parallels.map(parallel => (
                <option key={parallel} value={parallel}>{parallel}</option>
              ))}
            </select>
          </div>

          <button className="btn-clear" onClick={clearFilters}>Clear Filters</button>
        </div>

        <div className="view-controls">
          <button
            className={`view-btn ${viewMode === 'grid' ? 'active' : ''}`}
            onClick={() => setViewMode('grid')}
            title="Grid view"
          >
            ⊞
          </button>
          <button
            className={`view-btn ${viewMode === 'list' ? 'active' : ''}`}
            onClick={() => setViewMode('list')}
            title="List view"
          >
            ≡
          </button>
        </div>
      </div>

      <div className="results-info">
        <p>Found <strong>{filteredCards.length}</strong> card{filteredCards.length !== 1 ? 's' : ''}</p>
      </div>

      {filteredCards.length === 0 ? (
        <div className="empty-state">
          <p>No cards found matching your search criteria.</p>
          <button className="btn-secondary" onClick={clearFilters}>Clear Filters</button>
        </div>
      ) : (
        <div className={`cards-display ${viewMode}`}>
          {viewMode === 'grid' ? (
            <div className="cards-grid">
              {filteredCards.map(card => (
                <div
                  key={card.id}
                  className={`card-item ${selectedCard?.id === card.id ? 'selected' : ''}`}
                  onClick={() => setSelectedCard(card)}
                >
                  <div className="card-image">{card.image}</div>
                  <div className="card-info">
                    <h3>{card.player}</h3>
                    <p className="set">{card.set}</p>
                    <p className="year">{card.year}</p>
                    <div className="card-meta">
                      <span className="grade">{card.grade}</span>
                      <span className="parallel">{card.parallel}</span>
                    </div>
                    <p className="price">${card.price.toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="cards-list">
              <table className="cards-table">
                <thead>
                  <tr>
                    <th>Player</th>
                    <th>Sport</th>
                    <th>Year</th>
                    <th>Set</th>
                    <th>Grade</th>
                    <th>Parallel</th>
                    <th>Price</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCards.map(card => (
                    <tr
                      key={card.id}
                      className={selectedCard?.id === card.id ? 'selected' : ''}
                      onClick={() => setSelectedCard(card)}
                    >
                      <td className="player-cell">
                        <span className="emoji">{card.image}</span>
                        {card.player}
                      </td>
                      <td>{card.sport}</td>
                      <td>{card.year}</td>
                      <td>{card.set}</td>
                      <td><span className="grade-badge">{card.grade}</span></td>
                      <td>{card.parallel}</td>
                      <td className="price-cell">${card.price.toLocaleString()}</td>
                      <td className="action-cell">
                        <button className="btn-small">View</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {selectedCard && (
        <div className="card-detail-panel">
          <div className="detail-header">
            <h2>Card Details</h2>
            <button className="btn-close" onClick={() => setSelectedCard(null)}>✕</button>
          </div>

          <div className="detail-content">
            <div className="detail-image">
              <div className="image-placeholder">{selectedCard.image}</div>
            </div>

            <div className="detail-info">
              <h3>{selectedCard.player}</h3>
              
              <div className="info-grid">
                <div className="info-item">
                  <span className="label">Sport</span>
                  <span className="value">{selectedCard.sport}</span>
                </div>
                <div className="info-item">
                  <span className="label">Year</span>
                  <span className="value">{selectedCard.year}</span>
                </div>
                <div className="info-item">
                  <span className="label">Set</span>
                  <span className="value">{selectedCard.set}</span>
                </div>
                <div className="info-item">
                  <span className="label">Grade</span>
                  <span className="value">{selectedCard.grade}</span>
                </div>
                <div className="info-item">
                  <span className="label">Parallel</span>
                  <span className="value">{selectedCard.parallel}</span>
                </div>
                <div className="info-item">
                  <span className="label">Serial Number</span>
                  <span className="value">{selectedCard.serialNumber}</span>
                </div>
              </div>

              <div className="price-section">
                <span className="label">Current Market Price</span>
                <span className="price">${selectedCard.price.toLocaleString()}</span>
              </div>

              <div className="action-buttons">
                <button className="btn btn-primary">Add to Portfolio</button>
                <button className="btn btn-secondary">Track Price</button>
                <button className="btn btn-secondary">Save Search</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="database-tips">
        <h3>💡 Search Tips</h3>
        <ul>
          <li><strong>Advanced Filters:</strong> Combine multiple filters to narrow down results.</li>
          <li><strong>Serial Numbers:</strong> Search for specific serial numbers to find rare parallels.</li>
          <li><strong>Saved Searches:</strong> Save your favorite searches for quick access later.</li>
          <li><strong>Price Tracking:</strong> Track cards you're interested in to monitor price changes.</li>
          <li><strong>Portfolio Integration:</strong> Add cards directly to your portfolio from search results.</li>
          <li><strong>Export Results:</strong> Export search results to CSV for analysis.</li>
        </ul>
      </div>
    </div>
  );
}
