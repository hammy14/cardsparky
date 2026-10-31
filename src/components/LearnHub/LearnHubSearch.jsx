import React, { useState } from 'react';
import './LearnHubSearch.css';

const LearnHubSearch = ({ onSearch, onFilterChange }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    difficulty: ''
  });
  const [recentSearches, setRecentSearches] = useState([
    'card grading',
    'pricing',
    'storage'
  ]);

  const handleSearchChange = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    if (onSearch) {
      onSearch(query, filters);
    }
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
    if (onSearch) {
      onSearch(query, filters);
    }
    // Add to recent searches
    if (query && !recentSearches.includes(query)) {
      setRecentSearches([query, ...recentSearches.slice(0, 4)]);
    }
  };

  const handleFilterChange = (filterName, value) => {
    const newFilters = {
      ...filters,
      [filterName]: value
    };
    setFilters(newFilters);
    if (onFilterChange) {
      onFilterChange(newFilters);
    }
    if (onSearch) {
      onSearch(searchQuery, newFilters);
    }
  };

  const handleClearFilters = () => {
    setFilters({ difficulty: '' });
    setSearchQuery('');
    if (onSearch) {
      onSearch('', { difficulty: '' });
    }
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    if (onSearch) {
      onSearch('', filters);
    }
  };

  return (
    <div className="learn-hub-search-container">
      <div className="search-box">
        <span className="search-icon">🔍</span>
        <input
          type="text"
          placeholder="Search lessons, topics, or guides..."
          value={searchQuery}
          onChange={handleSearchChange}
          className="search-input"
        />
        {searchQuery && (
          <button 
            className="clear-btn"
            onClick={handleClearSearch}
            title="Clear search"
          >
            ✕
          </button>
        )}
        <button 
          className={`filter-btn ${showFilters ? 'active' : ''}`}
          onClick={() => setShowFilters(!showFilters)}
          title="Toggle filters"
        >
          ⚙️
        </button>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="filters-panel">
          <div className="filter-group">
            <label className="filter-label">Difficulty Level</label>
            <div className="filter-options">
              <label className="filter-option">
                <input
                  type="radio"
                  name="difficulty"
                  value=""
                  checked={filters.difficulty === ''}
                  onChange={(e) => handleFilterChange('difficulty', e.target.value)}
                />
                <span>All Levels</span>
              </label>
              <label className="filter-option">
                <input
                  type="radio"
                  name="difficulty"
                  value="beginner"
                  checked={filters.difficulty === 'beginner'}
                  onChange={(e) => handleFilterChange('difficulty', e.target.value)}
                />
                <span>🟢 Beginner</span>
              </label>
              <label className="filter-option">
                <input
                  type="radio"
                  name="difficulty"
                  value="intermediate"
                  checked={filters.difficulty === 'intermediate'}
                  onChange={(e) => handleFilterChange('difficulty', e.target.value)}
                />
                <span>🟡 Intermediate</span>
              </label>
              <label className="filter-option">
                <input
                  type="radio"
                  name="difficulty"
                  value="advanced"
                  checked={filters.difficulty === 'advanced'}
                  onChange={(e) => handleFilterChange('difficulty', e.target.value)}
                />
                <span>🔴 Advanced</span>
              </label>
            </div>
          </div>

          <div className="filter-actions">
            <button 
              className="btn-clear-filters"
              onClick={handleClearFilters}
            >
              Clear Filters
            </button>
          </div>
        </div>
      )}

      {/* Recent Searches */}
      {!searchQuery && !showFilters && (
        <div className="recent-searches">
          <p className="recent-label">Recent Searches</p>
          <div className="recent-list">
            {recentSearches.map((search, idx) => (
              <button
                key={idx}
                className="recent-item"
                onClick={() => handleSearch(search)}
              >
                🕐 {search}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Search Tips */}
      {!searchQuery && !showFilters && (
        <div className="search-tips">
          <p className="tips-label">💡 Search Tips</p>
          <ul className="tips-list">
            <li>Search by topic: "grading", "pricing", "storage"</li>
            <li>Search by difficulty: "beginner", "advanced"</li>
            <li>Search by card type: "sports", "trading", "vintage"</li>
          </ul>
        </div>
      )}
    </div>
  );
};

export default LearnHubSearch;
