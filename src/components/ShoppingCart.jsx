/**
 * Shopping Cart Component
 * Task 1194: Multi-seller shopping cart with localStorage persistence
 */

import { useState, useEffect } from 'react';
import '../styles/shoppingCart.css';

export default function ShoppingCart() {
  const [cartItems, setCartItems] = useState([]);
  const [expandedSellers, setExpandedSellers] = useState({});

  // Load cart from localStorage on mount
  useEffect(() => {
    const savedCart = localStorage.getItem('cardsparky_cart');
    if (savedCart) {
      try {
        setCartItems(JSON.parse(savedCart));
      } catch (error) {
        console.error('Error loading cart:', error);
      }
    }
  }, []);

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('cardsparky_cart', JSON.stringify(cartItems));
  }, [cartItems]);

  // Group items by seller
  const groupedBySeller = cartItems.reduce((acc, item) => {
    const sellerId = item.sellerId || 'unknown';
    if (!acc[sellerId]) {
      acc[sellerId] = {
        sellerId,
        sellerName: item.sellerName || 'Unknown Seller',
        items: [],
        shippingCost: item.shippingCost || 0
      };
    }
    acc[sellerId].items.push(item);
    return acc;
  }, {});

  const sellers = Object.values(groupedBySeller);

  // Calculate totals
  const calculateSellerTotal = (seller) => {
    const itemsTotal = seller.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    return itemsTotal + seller.shippingCost;
  };

  const cartTotal = sellers.reduce((sum, seller) => sum + calculateSellerTotal(seller), 0);
  const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  // Remove item from cart
  const removeItem = (itemId) => {
    setCartItems(cartItems.filter(item => item.id !== itemId));
  };

  // Update item quantity
  const updateQuantity = (itemId, newQuantity) => {
    if (newQuantity <= 0) {
      removeItem(itemId);
    } else {
      setCartItems(cartItems.map(item =>
        item.id === itemId ? { ...item, quantity: newQuantity } : item
      ));
    }
  };

  // Toggle seller expansion
  const toggleSeller = (sellerId) => {
    setExpandedSellers(prev => ({
      ...prev,
      [sellerId]: !prev[sellerId]
    }));
  };

  // Clear entire cart
  const clearCart = () => {
    if (window.confirm('Are you sure you want to clear your cart?')) {
      setCartItems([]);
    }
  };

  if (cartItems.length === 0) {
    return (
      <div className="shopping-cart">
        <div className="cart-header">
          <h1>Shopping Cart</h1>
        </div>
        <div className="empty-cart">
          <div className="empty-cart-icon">🛒</div>
          <h3>Your cart is empty</h3>
          <p>Start adding cards to your cart to get started</p>
        </div>
      </div>
    );
  }

  return (
    <div className="shopping-cart">
      <div className="cart-header">
        <h1>Shopping Cart</h1>
        <p className="cart-subtitle">{itemCount} item{itemCount !== 1 ? 's' : ''} from {sellers.length} seller{sellers.length !== 1 ? 's' : ''}</p>
      </div>

      <div className="cart-container">
        {/* Cart Items by Seller */}
        <div className="cart-items-section">
          {sellers.map(seller => (
            <div key={seller.sellerId} className="seller-group">
              <div className="seller-header" onClick={() => toggleSeller(seller.sellerId)}>
                <div className="seller-info">
                  <span className="seller-toggle">
                    {expandedSellers[seller.sellerId] ? '▼' : '▶'}
                  </span>
                  <div className="seller-details">
                    <h3>{seller.sellerName}</h3>
                    <p className="seller-item-count">{seller.items.length} item{seller.items.length !== 1 ? 's' : ''}</p>
                  </div>
                </div>
                <div className="seller-total">
                  ${calculateSellerTotal(seller).toFixed(2)}
                </div>
              </div>

              {expandedSellers[seller.sellerId] && (
                <div className="seller-items">
                  {seller.items.map(item => (
                    <div key={item.id} className="cart-item">
                      <div className="item-image">
                        {item.imageUrl ? (
                          <img src={item.imageUrl} alt={item.name} />
                        ) : (
                          <div className="image-placeholder">📷</div>
                        )}
                      </div>

                      <div className="item-details">
                        <h4>{item.name}</h4>
                        <p className="item-meta">
                          {item.year && <span>{item.year}</span>}
                          {item.set && <span>{item.set}</span>}
                          {item.cardNumber && <span>#{item.cardNumber}</span>}
                        </p>
                        <p className="item-condition">
                          Condition: <span className="condition-badge">{item.condition}</span>
                        </p>
                      </div>

                      <div className="item-quantity">
                        <button
                          className="qty-btn"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        >
                          −
                        </button>
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => updateQuantity(item.id, parseInt(e.target.value) || 1)}
                          className="qty-input"
                        />
                        <button
                          className="qty-btn"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        >
                          +
                        </button>
                      </div>

                      <div className="item-price">
                        <div className="price-per-unit">${item.price.toFixed(2)}</div>
                        <div className="price-total">${(item.price * item.quantity).toFixed(2)}</div>
                      </div>

                      <button
                        className="item-remove"
                        onClick={() => removeItem(item.id)}
                        title="Remove item"
                      >
                        ✕
                      </button>
                    </div>
                  ))}

                  {/* Seller Shipping */}
                  <div className="seller-shipping">
                    <div className="shipping-label">Shipping</div>
                    <div className="shipping-cost">${seller.shippingCost.toFixed(2)}</div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Cart Summary */}
        <div className="cart-summary">
          <div className="summary-card">
            <h3>Order Summary</h3>

            <div className="summary-row">
              <span>Subtotal</span>
              <span>${(cartTotal - sellers.reduce((sum, s) => sum + s.shippingCost, 0)).toFixed(2)}</span>
            </div>

            <div className="summary-row">
              <span>Shipping</span>
              <span>${sellers.reduce((sum, s) => sum + s.shippingCost, 0).toFixed(2)}</span>
            </div>

            <div className="summary-divider"></div>

            <div className="summary-row total">
              <span>Total</span>
              <span>${cartTotal.toFixed(2)}</span>
            </div>

            <button className="btn-checkout">
              Proceed to Checkout
            </button>

            <button className="btn-continue-shopping">
              Continue Shopping
            </button>

            <button className="btn-clear-cart" onClick={clearCart}>
              Clear Cart
            </button>
          </div>

          {/* Seller Breakdown */}
          <div className="seller-breakdown">
            <h4>Seller Breakdown</h4>
            <div className="breakdown-list">
              {sellers.map(seller => (
                <div key={seller.sellerId} className="breakdown-item">
                  <div className="breakdown-seller">{seller.sellerName}</div>
                  <div className="breakdown-amount">${calculateSellerTotal(seller).toFixed(2)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Cart Tips */}
      <div className="cart-tips">
        <div className="tip">
          <span className="tip-icon">💡</span>
          <p>Items are grouped by seller. Each seller has separate shipping costs.</p>
        </div>
        <div className="tip">
          <span className="tip-icon">📦</span>
          <p>You can proceed to checkout and pay for each seller separately.</p>
        </div>
      </div>
    </div>
  );
}
