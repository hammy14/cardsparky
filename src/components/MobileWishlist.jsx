/**
 * Mobile Wishlist Component
 * Optimized wishlist view for mobile devices
 * Task 1317: Mobile Components
 */

import { useState } from 'react';
import '../styles/mobile.css';

export default function MobileWishlist({ items = [], onAddToCart = () => {}, onRemove = () => {} }) {
  const [sortBy, setSortBy] = useState('date'); // 'date', 'price', 'name'
  const [filterPrice, setFilterPrice] = useState('all'); // 'all', 'under50', 'under100', 'over100'

  const sortedItems = [...items].sort((a, b) => {
    if (sortBy === 'price') return a.price - b.price;
    if (sortBy === 'name') return a.name.localeCompare(b.name);
    return new Date(b.dateAdded) - new Date(a.dateAdded);
  });

  const filteredItems = sortedItems.filter(item => {
    if (filterPrice === 'under50') return item.price < 50;
    if (filterPrice === 'under100') return item.price < 100;
    if (filterPrice === 'over100') return item.price >= 100;
    return true;
  });

  const totalValue = filteredItems.reduce((sum, item) => sum + item.price, 0);

  if (filteredItems.length === 0) {
    return (
      <div className="mobile-empty-state">
        <div className="mobile-empty-state-icon">❤️</div>
        <h3 className="mobile-empty-state-title">No Items in Wishlist</h3>
        <p className="mobile-empty-state-text">
          {items.length === 0
            ? 'Start adding cards to your wishlist'
            : 'No items match your filters'}
        </p>
      </div>
    );
  }

  return (
    <div style={{ paddingBottom: '60px' }}>
      {/* Header */}
      <div className="mobile-card" style={{ marginBottom: '1.5rem' }}>
        <div className="mobile-card-header">
          <h2 className="mobile-card-title">My Wishlist</h2>
          <span className="mobile-badge mobile-badge-primary">
            {filteredItems.length}
          </span>
        </div>
        <div style={{ fontSize: '14px', color: 'var(--text-muted, #6b7280)' }}>
          Total Value: <strong>${totalValue.toFixed(2)}</strong>
        </div>
      </div>

      {/* Filters and Sort */}
      <div className="mobile-form" style={{ marginBottom: '1.5rem', gap: '0.75rem' }}>
        <div className="mobile-form-group">
          <label className="mobile-form-label">Sort By</label>
          <select
            className="mobile-form-input"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="date">Recently Added</option>
            <option value="price">Price: Low to High</option>
            <option value="name">Name: A to Z</option>
          </select>
        </div>

        <div className="mobile-form-group">
          <label className="mobile-form-label">Filter by Price</label>
          <select
            className="mobile-form-input"
            value={filterPrice}
            onChange={(e) => setFilterPrice(e.target.value)}
          >
            <option value="all">All Prices</option>
            <option value="under50">Under $50</option>
            <option value="under100">Under $100</option>
            <option value="over100">$100+</option>
          </select>
        </div>
      </div>

      {/* Wishlist Items */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {filteredItems.map((item) => (
          <div key={item.id} className="mobile-card">
            <div style={{ display: 'flex', gap: '1rem' }}>
              {/* Item Image */}
              {item.image && (
                <img
                  src={item.image}
                  alt={item.name}
                  style={{
                    width: '80px',
                    height: '120px',
                    borderRadius: '8px',
                    objectFit: 'cover',
                    flexShrink: 0
                  }}
                />
              )}

              {/* Item Details */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '15px', fontWeight: 600 }}>
                    {item.name}
                  </h4>
                  {item.player && (
                    <p style={{ margin: '0 0 0.5rem 0', fontSize: '13px', color: 'var(--text-muted, #6b7280)' }}>
                      {item.player}
                    </p>
                  )}
                  {item.condition && (
                    <span className="mobile-badge" style={{ fontSize: '12px' }}>
                      {item.condition}
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontWeight: 600, fontSize: '16px' }}>
                    ${item.price.toFixed(2)}
                  </div>
                  {item.priceChange && (
                    <span
                      style={{
                        fontSize: '12px',
                        color: item.priceChange > 0 ? '#10b981' : '#ef4444'
                      }}
                    >
                      {item.priceChange > 0 ? '↑' : '↓'} {Math.abs(item.priceChange).toFixed(2)}%
                    </span>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', justifyContent: 'space-between' }}>
                <button
                  className="mobile-btn mobile-btn-primary"
                  onClick={() => onAddToCart(item)}
                  style={{ padding: '0.5rem', fontSize: '12px', minHeight: 'auto' }}
                  title="Add to cart"
                >
                  🛒
                </button>
                <button
                  className="mobile-btn mobile-btn-secondary"
                  onClick={() => onRemove(item.id)}
                  style={{ padding: '0.5rem', fontSize: '12px', minHeight: 'auto' }}
                  title="Remove from wishlist"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Additional Info */}
            {item.dateAdded && (
              <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-color, #e5e7eb)', fontSize: '12px', color: 'var(--text-muted, #6b7280)' }}>
                Added {new Date(item.dateAdded).toLocaleDateString()}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
