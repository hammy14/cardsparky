/**
 * CardSparky Marketplace (native C2C) — foundation UI.
 * Project #112: seller profile (#2419), listings (#2420), browse + add to cart
 * (#2421), seller reputation (#2424). Payments/shipping are gated (#110).
 */
import { useState, useEffect, useCallback } from 'react';
import { API } from '../config/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import '../styles/marketplace.css';

const fcur = n => '$' + Number(n ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const mkt = p => `${API.BASE}/api/marketplace${p}`;

async function getJson(path) {
  const r = await fetch(mkt(path));
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || `Request failed (${r.status})`);
  return r.json();
}
async function sendJson(path, method, body) {
  const r = await fetch(mkt(path), {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || `Request failed (${r.status})`);
  return r.json();
}

export default function MarketplacePage({ onNavigateToTab } = {}) {
  const { currentUser } = useAuth();
  const owner = currentUser?.owner ?? currentUser?.name ?? '';
  const showToast = useToast();

  const [tab, setTab] = useState('browse');
  const [loading, setLoading] = useState(false);

  // Seller profile
  const [seller, setSeller] = useState(null);
  const [profileForm, setProfileForm] = useState({ sellerName: '', bio: '', policies: '' });

  // Listings
  const [listings, setListings] = useState([]);
  const [browseListings, setBrowseListings] = useState([]);

  // Create-listing card picker
  const [cardQuery, setCardQuery] = useState('');
  const [cardResults, setCardResults] = useState([]);
  const [newListing, setNewListing] = useState(null); // { card, price, quantity, condition }

  const loadSeller = useCallback(async () => {
    try {
      const { seller } = await getJson('/seller');
      setSeller(seller);
      if (seller) setProfileForm({ sellerName: seller.seller_name || '', bio: seller.bio || '', policies: seller.policies || '' });
    } catch (err) { showToast(err.message, 'error'); }
  }, [showToast]);

  const loadListings = useCallback(async () => {
    setLoading(true);
    try { setListings((await getJson('/listings')).listings || []); }
    catch (err) { showToast(err.message, 'error'); }
    finally { setLoading(false); }
  }, [showToast]);

  const loadBrowse = useCallback(async () => {
    setLoading(true);
    try { setBrowseListings((await getJson('/browse')).listings || []); }
    catch (err) { showToast(err.message, 'error'); }
    finally { setLoading(false); }
  }, [showToast]);

  useEffect(() => { loadSeller(); }, [loadSeller]);
  useEffect(() => {
    if (tab === 'listings') loadListings();
    if (tab === 'browse') loadBrowse();
  }, [tab, loadListings, loadBrowse]);

  // ── Seller profile ──────────────────────────────────────────────────────
  async function saveProfile(e) {
    e.preventDefault();
    if (!profileForm.sellerName.trim()) { showToast('Seller name is required', 'error'); return; }
    try {
      const { seller } = await sendJson('/seller', 'POST', profileForm);
      setSeller(seller);
      showToast('Seller profile saved', 'success');
    } catch (err) { showToast(err.message, 'error'); }
  }

  // ── Create listing (card picker) ────────────────────────────────────────
  async function searchCards() {
    if (!cardQuery.trim()) { setCardResults([]); return; }
    try {
      const r = await fetch(`${API.MYCARDS}/individual?owner=${encodeURIComponent(owner)}&name=${encodeURIComponent(cardQuery)}&perpage=20`);
      const data = await r.json();
      setCardResults(data.rows || []);
    } catch { showToast('Card search failed', 'error'); }
  }

  async function createListing() {
    if (!newListing?.card) return;
    const price = parseFloat(newListing.price);
    if (!price || price <= 0) { showToast('Enter a price greater than 0', 'error'); return; }
    try {
      await sendJson('/listings', 'POST', {
        cardId: newListing.card.ID,
        price,
        quantity: parseInt(newListing.quantity) || 1,
        condition: newListing.condition || null,
      });
      showToast('Listing created as a draft', 'success');
      setNewListing(null); setCardQuery(''); setCardResults([]);
      loadListings();
    } catch (err) { showToast(err.message, 'error'); }
  }

  async function listingAction(id, action) {
    try {
      if (action === 'delete') await sendJson(`/listings/${id}`, 'DELETE');
      else await sendJson(`/listings/${id}/${action}`, 'POST');
      showToast(`Listing ${action === 'delete' ? 'deleted' : action + 'ed'}`, 'success');
      loadListings();
    } catch (err) { showToast(err.message, 'error'); }
  }

  async function addToCart(listing) {
    try {
      await sendJson('/cart', 'POST', { listingId: listing.id, quantity: 1 });
      showToast('Added to cart', 'success');
    } catch (err) { showToast(err.message, 'error'); }
  }

  const isSeller = Boolean(seller);

  return (
    <div className="marketplace-page">
      <div className="mkt-header">
        <h1>🏪 Marketplace</h1>
        <p>Buy and sell cards with other CardSparky collectors.</p>
      </div>

      <nav className="mkt-tabs">
        {[['browse', '🔎 Browse'], ['listings', '🏷 My Listings'], ['profile', '👤 Seller Profile']].map(([k, label]) => (
          <button key={k} className={`mkt-tab ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>{label}</button>
        ))}
        {onNavigateToTab && (
          <button className="mkt-tab mkt-tab-cart" onClick={() => onNavigateToTab('cart')}>🛒 Cart</button>
        )}
      </nav>

      {/* ── Browse ──────────────────────────────────────────── */}
      {tab === 'browse' && (
        <div className="mkt-section">
          {loading ? <p className="mkt-muted">Loading listings…</p>
            : browseListings.length === 0 ? (
              <div className="mkt-empty"><div className="mkt-empty-icon">🔎</div><h3>No listings yet</h3>
                <p>No one has cards listed for sale right now. Check back soon.</p></div>
            ) : (
              <div className="mkt-grid">
                {browseListings.map(l => (
                  <div key={l.id} className="mkt-card">
                    <div className="mkt-card-img">{l.image_url ? <img src={l.image_url} alt={l.title} /> : <span>📷</span>}</div>
                    <div className="mkt-card-body">
                      <h4>{l.title}</h4>
                      <div className="mkt-card-seller">{l.seller_name || 'Seller'}{l.verified ? ' ✓' : ''}</div>
                      <div className="mkt-card-price">{fcur(l.price)}</div>
                      {l.condition && <div className="mkt-muted">{l.condition}</div>}
                      <button className="mkt-btn mkt-btn-primary" onClick={() => addToCart(l)}>Add to Cart</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
        </div>
      )}

      {/* ── My Listings ─────────────────────────────────────── */}
      {tab === 'listings' && (
        <div className="mkt-section">
          {!isSeller ? (
            <div className="mkt-empty">
              <div className="mkt-empty-icon">👤</div><h3>Become a seller first</h3>
              <p>Set up your seller profile before listing cards.</p>
              <button className="mkt-btn mkt-btn-primary" onClick={() => setTab('profile')}>Go to Seller Profile</button>
            </div>
          ) : (
            <>
              {/* Create listing */}
              <div className="mkt-create">
                <h3>List a card for sale</h3>
                {!newListing ? (
                  <div className="mkt-picker">
                    <div className="mkt-picker-row">
                      <input value={cardQuery} onChange={e => setCardQuery(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && searchCards()}
                        placeholder="Search your cards by player name…" />
                      <button className="mkt-btn" onClick={searchCards}>Search</button>
                    </div>
                    {cardResults.length > 0 && (
                      <div className="mkt-picker-results">
                        {cardResults.map(c => (
                          <div key={c.ID} className="mkt-picker-item"
                            onClick={() => setNewListing({ card: c, price: c.UngradedPrice || '', quantity: 1, condition: c.GradingCompany ? `${c.GradingCompany} ${c.Grade}` : 'Raw' })}>
                            <span>{[c.Year, c.Card, c.Name, c.Number && `#${c.Number}`].filter(Boolean).join(' ')}</span>
                            <span className="mkt-muted">{fcur(c.UngradedPrice)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="mkt-newlisting">
                    <div className="mkt-newlisting-title">
                      {[newListing.card.Year, newListing.card.Card, newListing.card.Name, newListing.card.Number && `#${newListing.card.Number}`].filter(Boolean).join(' ')}
                    </div>
                    <div className="mkt-newlisting-fields">
                      <label>Price<input type="number" min="0" step="0.01" value={newListing.price}
                        onChange={e => setNewListing({ ...newListing, price: e.target.value })} /></label>
                      <label>Qty<input type="number" min="1" value={newListing.quantity}
                        onChange={e => setNewListing({ ...newListing, quantity: e.target.value })} /></label>
                      <label>Condition<input value={newListing.condition}
                        onChange={e => setNewListing({ ...newListing, condition: e.target.value })} /></label>
                    </div>
                    <div className="mkt-newlisting-actions">
                      <button className="mkt-btn" onClick={() => setNewListing(null)}>Cancel</button>
                      <button className="mkt-btn mkt-btn-primary" onClick={createListing}>Create Draft</button>
                    </div>
                  </div>
                )}
              </div>

              {/* Existing listings */}
              {loading ? <p className="mkt-muted">Loading…</p>
                : listings.length === 0 ? <p className="mkt-muted">You have no listings yet.</p>
                : (
                  <table className="mkt-table">
                    <thead><tr><th>Card</th><th>Price</th><th>Qty</th><th>Status</th><th></th></tr></thead>
                    <tbody>
                      {listings.map(l => (
                        <tr key={l.id}>
                          <td>{l.title}</td>
                          <td>{fcur(l.price)}</td>
                          <td>{l.quantity}</td>
                          <td><span className={`mkt-status mkt-status-${l.status}`}>{l.status}</span></td>
                          <td className="mkt-row-actions">
                            {l.status === 'active'
                              ? <button className="mkt-btn mkt-btn-sm" onClick={() => listingAction(l.id, 'unpublish')}>Unpublish</button>
                              : <button className="mkt-btn mkt-btn-sm mkt-btn-primary" onClick={() => listingAction(l.id, 'publish')}>Publish</button>}
                            <button className="mkt-btn mkt-btn-sm mkt-btn-danger" onClick={() => listingAction(l.id, 'delete')}>Delete</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
            </>
          )}
        </div>
      )}

      {/* ── Seller Profile ──────────────────────────────────── */}
      {tab === 'profile' && (
        <div className="mkt-section mkt-profile">
          <h3>{isSeller ? 'Your seller profile' : 'Become a seller'}</h3>
          {isSeller && seller.verified ? <div className="mkt-badge">✓ Verified seller</div> : null}
          <form onSubmit={saveProfile} className="mkt-form">
            <label>Seller name *
              <input value={profileForm.sellerName} onChange={e => setProfileForm({ ...profileForm, sellerName: e.target.value })} placeholder="Your storefront name" />
            </label>
            <label>Bio
              <textarea value={profileForm.bio} onChange={e => setProfileForm({ ...profileForm, bio: e.target.value })} rows={3} placeholder="Tell buyers about yourself" />
            </label>
            <label>Return / shipping policy
              <textarea value={profileForm.policies} onChange={e => setProfileForm({ ...profileForm, policies: e.target.value })} rows={3} placeholder="e.g. Ships within 2 business days. Returns accepted within 7 days." />
            </label>
            <button type="submit" className="mkt-btn mkt-btn-primary">{isSeller ? 'Save profile' : 'Become a seller'}</button>
          </form>
        </div>
      )}
    </div>
  );
}
