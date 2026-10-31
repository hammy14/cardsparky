/**
 * Mobile Search Component
 * Optimized search interface for mobile devices
 * Task 1317: Mobile Components
 */

import { useState, useRef, useEffect } from 'react';
import '../styles/mobile.css';

export default function MobileSearch({ onSearch = () => {}, onResultSelect = () => {} }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [recentSearches, setRecentSearches] = useState([]);
  const [filters, setFilters] = useState({
    sport: 'all',
    year: 'all',
    condition: 'all',
    priceRange: 'all'
  });
  const searchInputRef = useRef(null);
  const searchTimeoutRef = useRef(null);

  // Load recent searches from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('recentSearches');
    if (saved) {
      setRecentSearches(JSON.parse(saved));
    }
  }, []);

  // Handle search input
  const handleSearchInput = (e) => {
    const value = e.target.value;
    setQuery(value);

    // Clear previous timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (value.trim().length > 0) {
      setIsSearching(true);

      // Debounce search
      searchTimeoutRef.current = setTimeout(() => {
        performSearch(value);
      }, 300);
    } else {
      setResults([]);
      setIsSearching(false);
    }
  };

  // Perform search
  const performSearch = async (searchQuery) => {
    try {
      // Simulate API call
      const mockResults = [
        {
          id: 1,
          name: 'Tom Brady Rookie Card',
          player: 'Tom Brady',
          sport: 'Football',
          year: 2000,
          price: 150,
          condition: 'Mint',
          image: '/images/card-1.jpg'
        },
        {
          id: 2,
          name: 'Patrick Mahomes Rookie Card',
          player: 'Patrick Mahomes',
          sport: 'Football',
          year: 2017,
          price: 200,
          condition: 'Near Mint',
          image: '/images/card-2.jpg'
        },
        {
          id: 3,
          name: 'LeBron James Rookie Card',
          player: 'LeBron James',
          sport: 'Basketball',
          year: 2003,
          price: 500,
          condition: 'Excellent',
          image: '/images/card-3.jpg'
        }
      ];

      // Filter results based on query and filters
      const filtered = mockResults.filter(result => {
        const matchesQuery = result.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            result.player.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesSport = filters.sport === 'all' || result.sport === filters.sport;
        const matchesYear = filters.year === 'all' || result.year.toString() === filters.year;
        const matchesCondition = filters.condition === 'all' || result.condition === filters.condition;

        return matchesQuery && matchesSport && matchesYear && matchesCondition;
      });

      setResults(filtered);
      onSearch?.(searchQuery, filtered);
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setIsSearching(false);
    }
  };

  // Handle search submission
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (query.trim()) {
      addToRecentSearches(query);
      performSearch(query);
    }
  };

  // Add to recent searches
  const addToRecentSearches = (search) => {
    const updated = [search, ...recentSearches.filter(s => s !== search)].slice(0, 5);
    setRecentSearches(updated);
    localStorage.setItem('recentSearches', JSON.stringify(updated));
  };

  // Handle result selection
  const handleResultSelect = (result) => {
    onResultSelect?.(result);
    setQuery('');
    setResults([]);
  };

  // Handle filter change
  const handleFilterChange = (filterName, value) => {
    setFilters(prev => ({ ...prev, [filterName]: value }));
    if (query.trim()) {
      performSearch(query);
    }
  };

  // Clear search
  const clearSearch = () => {
    setQuery('');
    setResults([]);
    searchInputRef.current?.focus();
  };

  return (
    <div style={{ paddingBottom: '60px' }}>
      {/* Search Bar */}
      <form onSubmit={handleSearchSubmit} style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <input
              ref={searchInputRef}
              type="text"
              className="mobile-form-input"
              placeholder="Search cards, players..."
              value={query}
              onChange={handleSearchInput}
              style={{ paddingLeft: '2.5rem' }}
            />
            <span style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', fontSize: '18px' }}>
              🔍
            </span>
            {query && (
              <button
                type="button"
                onClick={clearSearch}
                style={{
                  position: 'absolute',
                  right: '0.75rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '18px',
                  padding: 0,
                  minWidth: 'auto',
                  minHeight: 'auto'
                }}
              >
                ✕
              </button>
            )}
          </div>
          <button
            type="submit"
            className="mobile-btn mobile-btn-primary"
            style={{ padding: '0.75rem 1rem', minHeight: 'auto' }}
          >
            Search
          </button>
        </div>
      </form>

      {/* Filters */}
      <div className="mobile-form" style={{ marginBottom: '1.5rem', gap: '0.75rem' }}>
        <div className="mobile-form-group">
          <label className="mobile-form-label">Sport</label>
          <select
            className="mobile-form-input"
            value={filters.sport}
            onChange={(e) => handleFilterChange('sport', e.target.value)}
          >
            <option value="all">All Sports</option>
            <option value="Football">Football</option>
            <option value="Basketball">Basketball</option>
            <option value="Baseball">Baseball</option>
            <option value="Hockey">Hockey</option>
          </select>
        </div>

        <div className="mobile-grid-2">
          <div className="mobile-form-group">
            <label className="mobile-form-label">Year</label>
            <select
              className="mobile-form-input"
              value={filters.year}
              onChange={(e) => handleFilterChange('year', e.target.value)}
            >
              <option value="all">All Years</option>
              <option value="2024">2024</option>
              <option value="2023">2023</option>
              <option value="2022">2022</option>
              <option value="2000">2000</option>
            </select>
          </div>

          <div className="mobile-form-group">
            <label className="mobile-form-label">Condition</label>
            <select
              className="mobile-form-input"
              value={filters.condition}
              onChange={(e) => handleFilterChange('condition', e.target.value)}
            >
              <option value="all">All Conditions</option>
              <option value="Mint">Mint</option>
              <option value="Near Mint">Near Mint</option>
              <option value="Excellent">Excellent</option>
              <option value="Good">Good</option>
            </select>
          </div>
        </div>
      </div>

      {/* Search Results */}
      {results.length > 0 && (
        <div>
          <h3 style={{ marginBottom: '1rem' }}>
            Results ({results.length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {results.map((result) => (
              <div
                key={result.id}
                className="mobile-card"
                onClick={() => handleResultSelect(result)}
                style={{ cursor: 'pointer' }}
              >
                <div style={{ display: 'flex', gap: '1rem' }}>
                  {result.image && (
                    <img
                      src={result.image}
                      alt={result.name}
                      style={{
                        width: '80px',
                        height: '120px',
                        borderRadius: '8px',
                        objectFit: 'cover',
                        flexShrink: 0
                      }}
                    />
                  )}
                  <div style={{ flex: 1 }}>
                    <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '15px', fontWeight: 600 }}>
                      {result.name}
                    </h4>
                    <p style={{ margin: '0 0 0.5rem 0', fontSize: '13px', color: 'var(--text-muted, #6b7280)' }}>
                      {result.player} • {result.year}
                    </p>
                    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                      <span className="mobile-badge">{result.sport}</span>
                      <span className="mobile-badge">{result.condition}</span>
                    </div>
                    <div style={{ fontWeight: 600, fontSize: '16px' }}>
                      ${result.price.toFixed(2)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Searches */}
      {!query && results.length === 0 && recentSearches.length > 0 && (
        <div>
          <h3 style={{ marginBottom: '1rem' }}>Recent Searches</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {recentSearches.map((search, idx) => (
              <button
                key={idx}
                className="mobile-badge"
                onClick={() => {
                  setQuery(search);
                  performSearch(search);
                }}
                style={{
                  cursor: 'pointer',
                  border: '1px solid var(--border-color, #e5e7eb)',
                  background: 'var(--bg-secondary, #f3f4f6)',
                  padding: '0.5rem 1rem',
                  borderRadius: '20px'
                }}
              >
                {search}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {query && results.length === 0 && !isSearching && (
        <div className="mobile-empty-state">
          <div className="mobile-empty-state-icon">🔍</div>
          <h3 className="mobile-empty-state-title">No Results Found</h3>
          <p className="mobile-empty-state-text">
            Try adjusting your search or filters
          </p>
        </div>
      )}

      {/* Loading State */}
      {isSearching && (
        <div className="mobile-loading">
          <div className="mobile-spinner" />
        </div>
      )}
    </div>
  );
}
