/**
 * Shopping Cart — server-backed, multi-seller (task #2423).
 *
 * Reads the cart from the Marketplace API (owner forced from the auth token).
 * On first load it migrates any legacy localStorage cart (from before the
 * server cart existed) then clears that key. Payments/checkout are gated (#110).
 */

import { useState, useEffect, useCallback } from 'react';
import { API } from '../config/api';
import { useToast } from './Toast';
import { track } from '../utils/track';
import '../styles/shoppingCart.css';

const mkt = p => `${API.BASE}/api/marketplace${p}`;
const fcur = n => '$' + Number(n ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

async function send(path, method, body) {
  const r = await fetch(mkt(path), {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || `Request failed (${r.status})`);
  return r.json();
}

export default function ShoppingCart({ onNavigateToTab } = {}) {
  const showToast = useToast();
  const [cart, setCart] = useState({ sellers: [], total: 0, itemCount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(mkt('/cart'));
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Failed to load cart');
      setCart(await r.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // One-time migration of any legacy localStorage cart, then load from server.
  useEffect(() => {
    (async () => {
      const legacy = localStorage.getItem('cardsparky_cart');
      if (legacy) {
        try {
          const items = JSON.parse(legacy);
          for (const it of (Array.isArray(items) ? items : [])) {
            if (it && Number.isFinite(Number(it.listingId))) {
              await send('/cart', 'POST', { listingId: Number(it.listingId), quantity: Number(it.quantity) || 1 }).catch(() => {});
            }
          }
        } catch { /* ignore malformed legacy cart */ }
        localStorage.removeItem('cardsparky_cart');
      }
      load();
    })();
  }, [load]);

  async function updateQty(itemId, quantity) {
    if (quantity <= 0) return removeItem(itemId);
    try { await send(`/cart/${itemId}`, 'PUT', { quantity }); load(); }
    catch (err) { showToast(err.message, 'error'); }
  }
  async function removeItem(itemId) {
    try { await send(`/cart/${itemId}`, 'DELETE'); load(); }
    catch (err) { showToast(err.message, 'error'); }
  }
  async function clearCart() {
    if (!window.confirm('Clear your entire cart?')) return;
    try { await send('/cart', 'DELETE'); load(); showToast('Cart cleared', 'success'); }
    catch (err) { showToast(err.message, 'error'); }
  }

  if (loading) {
    return <div className="shopping-cart"><div className="cart-header"><h1>Shopping Cart</h1></div><p style={{ padding: '1rem', color: 'var(--text-muted)' }}>Loading your cart…</p></div>;
  }
  if (error) {
    return <div className="shopping-cart"><div className="cart-header"><h1>Shopping Cart</h1></div><div className="error-message" style={{ margin: '1rem' }}>⚠️ {error}</div></div>;
  }
  if (!cart.sellers.length) {
    return (
      <div className="shopping-cart">
        <div className="cart-header"><h1>Shopping Cart</h1></div>
        <div className="empty-cart">
          <div className="empty-cart-icon">🛒</div>
          <h3>Your cart is empty</h3>
          <p>Browse the Marketplace to find cards from other collectors.</p>
          {onNavigateToTab && <button className="btn-primary" onClick={() => onNavigateToTab('marketplace')}>Browse Marketplace</button>}
        </div>
      </div>
    );
  }

  const shippingNote = 'Shipping is calculated at checkout.';

  return (
    <div className="shopping-cart">
      <div className="cart-header">
        <h1>Shopping Cart</h1>
        <p className="cart-subtitle">{cart.itemCount} item{cart.itemCount !== 1 ? 's' : ''} from {cart.sellers.length} seller{cart.sellers.length !== 1 ? 's' : ''}</p>
      </div>

      <div className="cart-container">
        <div className="cart-items-section">
          {cart.sellers.map(seller => (
            <div key={seller.sellerOwner} className="seller-group">
              <div className="seller-header">
                <div className="seller-info">
                  <div className="seller-details">
                    <h3>{seller.sellerName}</h3>
                    <p className="seller-item-count">{seller.items.length} item{seller.items.length !== 1 ? 's' : ''}</p>
                  </div>
                </div>
                <div className="seller-total">{fcur(seller.subtotal)}</div>
              </div>

              <div className="seller-items">
                {seller.items.map(item => (
                  <div key={item.cart_item_id} className="cart-item">
                    <div className="item-image">
                      {item.image_url ? <img src={item.image_url} alt={item.title} /> : <div className="image-placeholder">📷</div>}
                    </div>
                    <div className="item-details">
                      <h4>{item.title}</h4>
                      {item.condition && <p className="item-condition">Condition: <span className="condition-badge">{item.condition}</span></p>}
                    </div>
                    <div className="item-quantity">
                      <button className="qty-btn" onClick={() => updateQty(item.cart_item_id, item.quantity - 1)}>−</button>
                      <input type="number" min="1" max={item.available} value={item.quantity}
                        onChange={e => updateQty(item.cart_item_id, parseInt(e.target.value) || 1)} className="qty-input" />
                      <button className="qty-btn" onClick={() => updateQty(item.cart_item_id, item.quantity + 1)}>+</button>
                    </div>
                    <div className="item-price">
                      <div className="price-per-unit">{fcur(item.price)}</div>
                      <div className="price-total">{fcur(item.lineTotal)}</div>
                    </div>
                    <button className="item-remove" onClick={() => removeItem(item.cart_item_id)} title="Remove item">✕</button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="cart-summary">
          <div className="summary-card">
            <h3>Order Summary</h3>
            <div className="summary-row"><span>Subtotal</span><span>{fcur(cart.total)}</span></div>
            <div className="summary-row"><span>Shipping</span><span>—</span></div>
            <div className="summary-divider"></div>
            <div className="summary-row total"><span>Total</span><span>{fcur(cart.total)}</span></div>
            <button className="btn-checkout" onClick={() => { track('begin_checkout', { value: cart.total, item_count: cart.itemCount }); onNavigateToTab?.('checkout'); }}>Proceed to Checkout</button>
            {onNavigateToTab && <button className="btn-continue-shopping" onClick={() => onNavigateToTab('marketplace')}>Continue Shopping</button>}
            <button className="btn-clear-cart" onClick={clearCart}>Clear Cart</button>
          </div>

          <div className="seller-breakdown">
            <h4>Seller Breakdown</h4>
            <div className="breakdown-list">
              {cart.sellers.map(s => (
                <div key={s.sellerOwner} className="breakdown-item">
                  <div className="breakdown-seller">{s.sellerName}</div>
                  <div className="breakdown-amount">{fcur(s.subtotal)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="cart-tips">
        <div className="tip"><span className="tip-icon">💡</span><p>Items are grouped by seller. {shippingNote}</p></div>
      </div>
    </div>
  );
}
