/**
 * Wishlist Component
 * Task 1330: Manage wishlists and track cards
 */

import { useState, useEffect } from 'react';
import '../styles/wishlist.css';

export default function Wishlist({ userId }) {
  const [wishlists, setWishlists] = useState([]);
  const [selectedWishlist, setSelectedWishlist] = useState(null);
  const [wishlistItems, setWishlistItems] = useState([]);
  const [newWishlistName, setNewWishlistName] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [editingItem, setEditingItem] = useState(null);

  // Fetch wishlists on mount
  useEffect(() => {
    fetchWishlists();
  }, [userId]);

  // Fetch wishlist items when selected wishlist changes
  useEffect(() => {
    if (selectedWishlist) {
      fetchWishlistItems(selectedWishlist);
    }
  }, [selectedWishlist]);

  const fetchWishlists = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/wishlist?userId=${userId}`);
      const data = await response.json();
      setWishlists(data);
      if (data.length > 0 && !selectedWishlist) {
        setSelectedWishlist(data[0].id);
      }
    } catch (err) {
      setError('Failed to load wishlists');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchWishlistItems = async (wishlistId) => {
    try {
      const response = await fetch(`/api/wishlist/${wishlistId}`);
      const data = await response.json();
      setWishlistItems(data.items || []);
    } catch (err) {
      setError('Failed to load wishlist items');
      console.error(err);
    }
  };

  const handleCreateWishlist = async (e) => {
    e.preventDefault();
    if (!newWishlistName.trim()) {
      setError('Please enter a wishlist name');
      return;
    }

    try {
      setLoading(true);
      const response = await fetch('/api/wishlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          wishlistName: newWishlistName
        })
      });

      if (!response.ok) {
        throw new Error('Failed to create wishlist');
      }

      setNewWishlistName('');
      setShowCreateForm(false);
      fetchWishlists();
    } catch (err) {
      setError(err.message);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveItem = async (itemId) => {
    if (!window.confirm('Remove this item from wishlist?')) {
      return;
    }

    try {
      const response = await fetch(`/api/wishlist/items/${itemId}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error('Failed to remove item');
      }

      setWishlistItems(wishlistItems.filter(item => item.id !== itemId));
    } catch (err) {
      setError(err.message);
      console.error(err);
    }
  };

  const handleUpdateTargetPrice = async (itemId, newPrice) => {
    try {
      const response = await fetch(`/api/wishlist/items/${itemId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetPrice: newPrice })
      });

      if (!response.ok) {
        throw new Error('Failed to update target price');
      }

      setWishlistItems(wishlistItems.map(item =>
        item.id === itemId ? { ...item, target_price: newPrice } : item
      ));
      setEditingItem(null);
    } catch (err) {
      setError(err.message);
      console.error(err);
    }
  };

  const currentWishlist = wishlists.find(w => w.id === selectedWishlist);
  const totalValue = wishlistItems.reduce((sum, item) => sum + (item.current_price || 0), 0);
  const targetValue = wishlistItems.reduce((sum, item) => sum + (item.target_price || 0), 0);

  return (
    <div className="wishlist-container">
      <div className="wishlist-header">
        <h2>My Wishlists</h2>
        <button
          className="btn-create-wishlist"
          onClick={() => setShowCreateForm(!showCreateForm)}
        >
          + New Wishlist
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      {/* Create Wishlist Form */}
      {showCreateForm && (
        <div className="create-wishlist-form">
          <form onSubmit={handleCreateWishlist}>
            <input
              type="text"
              value={newWishlistName}
              onChange={(e) => setNewWishlistName(e.target.value)}
              placeholder="Enter wishlist name..."
              autoFocus
            />
            <div className="form-actions">
              <button type="submit" className="btn-save" disabled={loading}>
                {loading ? 'Creating...' : 'Create'}
              </button>
              <button
                type="button"
                className="btn-cancel"
                onClick={() => setShowCreateForm(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="wishlist-content">
        {/* Wishlist Sidebar */}
        <div className="wishlist-sidebar">
          <h3>Your Wishlists</h3>
          <div className="wishlists-list">
            {wishlists.map(wishlist => (
              <div
                key={wishlist.id}
                className={`wishlist-item ${selectedWishlist === wishlist.id ? 'active' : ''}`}
                onClick={() => setSelectedWishlist(wishlist.id)}
              >
                <div className="wishlist-name">{wishlist.wishlist_name}</div>
                <div className="wishlist-count">{wishlist.item_count} items</div>
              </div>
            ))}
          </div>
        </div>

        {/* Wishlist Items */}
        <div className="wishlist-main">
          {currentWishlist ? (
            <>
              <div className="wishlist-title">
                <h3>{currentWishlist.wishlist_name}</h3>
                {currentWishlist.description && (
                  <p className="wishlist-description">{currentWishlist.description}</p>
                )}
              </div>

              {/* Summary Stats */}
              <div className="wishlist-stats">
                <div className="stat-card">
                  <div className="stat-label">Total Items</div>
                  <div className="stat-value">{wishlistItems.length}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Current Value</div>
                  <div className="stat-value">${totalValue.toFixed(2)}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Target Value</div>
                  <div className="stat-value">${targetValue.toFixed(2)}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Potential Savings</div>
                  <div className="stat-value">${(totalValue - targetValue).toFixed(2)}</div>
                </div>
              </div>

              {/* Items List */}
              {wishlistItems.length > 0 ? (
                <div className="wishlist-items">
                  {wishlistItems.map(item => (
                    <div key={item.id} className="wishlist-item-card">
                      <div className="item-image">
                        {item.image_url ? (
                          <img src={item.image_url} alt={item.name} />
                        ) : (
                          <div className="no-image">📷</div>
                        )}
                      </div>

                      <div className="item-details">
                        <h4>{item.name}</h4>
                        <div className="item-meta">
                          <span className="brand">{item.brand}</span>
                          <span className="year">{item.year}</span>
                        </div>
                        {item.notes && (
                          <p className="item-notes">{item.notes}</p>
                        )}
                      </div>

                      <div className="item-pricing">
                        <div className="price-row">
                          <span className="label">Current:</span>
                          <span className="current-price">${item.current_price?.toFixed(2) || 'N/A'}</span>
                        </div>
                        <div className="price-row">
                          <span className="label">Target:</span>
                          {editingItem === item.id ? (
                            <input
                              type="number"
                              value={item.target_price || ''}
                              onChange={(e) => handleUpdateTargetPrice(item.id, parseFloat(e.target.value))}
                              onBlur={() => setEditingItem(null)}
                              autoFocus
                              step="0.01"
                            />
                          ) : (
                            <span
                              className="target-price"
                              onClick={() => setEditingItem(item.id)}
                            >
                              ${item.target_price?.toFixed(2) || 'Set'}
                            </span>
                          )}
                        </div>
                        {item.current_price && item.target_price && (
                          <div className={`price-row ${item.current_price <= item.target_price ? 'good-price' : 'high-price'}`}>
                            <span className="label">Status:</span>
                            <span className="status">
                              {item.current_price <= item.target_price ? '✓ Good Price' : '↑ Above Target'}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="item-actions">
                        <button className="btn-alert">🔔 Alert</button>
                        <button
                          className="btn-remove"
                          onClick={() => handleRemoveItem(item.id)}
                        >
                          ✕ Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <div className="empty-icon">📭</div>
                  <h4>No items in this wishlist</h4>
                  <p>Add cards to track their prices and get alerts</p>
                </div>
              )}
            </>
          ) : (
            <div className="empty-state">
              <div className="empty-icon">📋</div>
              <h4>No wishlists yet</h4>
              <p>Create your first wishlist to start tracking cards</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
