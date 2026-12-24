/**
 * CardSparky Marketplace (native C2C) — foundation UI.
 * Project #112: seller profile (#2419), listings (#2420), browse + add to cart
 * (#2421), seller reputation (#2424). Payments/shipping are gated (#110).
 */
import { useState, useEffect, useCallback } from 'react';
import { API } from '../config/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { track } from '../utils/track';
import '../styles/marketplace.css';

const fcur = n => '$' + Number(n ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const mkt = p => `${API.BASE}/api/marketplace${p}`;

// Human countdown to a UTC end time (the API returns UTC datetime strings).
function timeLeft(endsAtUtc, now = Date.now()) {
  if (!endsAtUtc) return null;
  const end = new Date(String(endsAtUtc).replace(' ', 'T') + 'Z').getTime();
  let ms = end - now;
  if (!Number.isFinite(ms)) return null;
  if (ms <= 0) return 'Ended';
  const d = Math.floor(ms / 86400000); ms -= d * 86400000;
  const h = Math.floor(ms / 3600000); ms -= h * 3600000;
  const m = Math.floor(ms / 60000); ms -= m * 60000;
  const s = Math.floor(ms / 1000);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}
// Minimum acceptable next bid for an auction listing row.
const minNextBid = l => Number(l.bid_count) === 0
  ? Number(l.starting_bid)
  : Number(l.current_bid) + Number(l.min_increment);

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
  const [newListing, setNewListing] = useState(null); // { card, type, price, quantity, condition, startingBid, minIncrement, endsAt }

  // Auction detail modal + live countdown tick
  const [now, setNow] = useState(Date.now());
  const [detail, setDetail] = useState(null);
  const [detailBids, setDetailBids] = useState([]);
  const [bidAmount, setBidAmount] = useState('');

  // Best Offer
  const [offerAmount, setOfferAmount] = useState('');
  const [offersSeller, setOffersSeller] = useState([]);
  const [offersBuyer, setOffersBuyer] = useState([]);
  const [counterInputs, setCounterInputs] = useState({});

  // Notifications
  const [notifs, setNotifs] = useState([]);
  const [notifUnread, setNotifUnread] = useState(0);
  const [showNotifs, setShowNotifs] = useState(false);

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

  const loadOffers = useCallback(async () => {
    try {
      const [s, b] = await Promise.all([getJson('/offers?role=seller'), getJson('/offers?role=buyer')]);
      setOffersSeller(s.offers || []); setOffersBuyer(b.offers || []);
    } catch (err) { showToast(err.message, 'error'); }
  }, [showToast]);

  const loadNotifs = useCallback(async () => {
    try { const d = await getJson('/notifications'); setNotifs(d.notifications || []); setNotifUnread(d.unread || 0); }
    catch { /* non-critical */ }
  }, []);
  async function markNotif(id) { try { await sendJson(`/notifications/${id}/read`, 'POST'); loadNotifs(); } catch { /* ignore */ } }
  async function markAllNotifs() { try { await sendJson('/notifications/read-all', 'POST'); loadNotifs(); } catch { /* ignore */ } }

  useEffect(() => { loadSeller(); loadNotifs(); }, [loadSeller, loadNotifs]);
  useEffect(() => {
    if (tab === 'listings') loadListings();
    if (tab === 'browse') loadBrowse();
    if (tab === 'offers') loadOffers();
  }, [tab, loadListings, loadBrowse, loadOffers]);
  // 1s tick drives auction countdowns while this page is open.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // ── Auction detail + bidding ──────────────────────────────────────────────
  async function openDetail(id) {
    try {
      const [{ listing }, { bids }] = await Promise.all([
        getJson(`/listings/${id}`), getJson(`/listings/${id}/bids`),
      ]);
      setDetail(listing); setDetailBids(bids || []); setBidAmount('');
    } catch (err) { showToast(err.message, 'error'); }
  }
  async function placeBid() {
    if (!detail) return;
    const amount = parseFloat(bidAmount);
    if (!amount || amount <= 0) { showToast('Enter a bid amount', 'error'); return; }
    try {
      await sendJson(`/listings/${detail.id}/bids`, 'POST', { amount });
      showToast('Bid placed — you are the high bidder', 'success');
      track('place_bid', { listing_id: detail.id, amount });
      await openDetail(detail.id);
      loadBrowse();
    } catch (err) { showToast(err.message, 'error'); }
  }
  async function makeOffer() {
    if (!detail) return;
    const amount = parseFloat(offerAmount);
    if (!amount || amount <= 0) { showToast('Enter an offer amount', 'error'); return; }
    try {
      await sendJson(`/listings/${detail.id}/offers`, 'POST', { amount });
      showToast('Offer sent to the seller', 'success');
      track('make_offer', { listing_id: detail.id, amount });
      setOfferAmount(''); setDetail(null);
    } catch (err) { showToast(err.message, 'error'); }
  }
  async function offerAction(id, action, body) {
    try {
      await sendJson(`/offers/${id}/${action}`, 'POST', body);
      const verb = action === 'accept' ? 'accepted' : action === 'counter' ? 'countered' : action === 'decline' ? 'updated' : action;
      showToast(`Offer ${verb}`, 'success');
      loadOffers();
    } catch (err) { showToast(err.message, 'error'); }
  }

  // ── Seller profile ──────────────────────────────────────────────────────
  async function saveProfile(e) {
    e.preventDefault();
    if (!profileForm.sellerName.trim()) { showToast('Seller name is required', 'error'); return; }
    const wasSeller = Boolean(seller);
    try {
      const { seller } = await sendJson('/seller', 'POST', profileForm);
      setSeller(seller);
      showToast('Seller profile saved', 'success');
      if (!wasSeller) track('become_seller');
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
    try {
      if (newListing.type === 'auction') {
        const startingBid = parseFloat(newListing.startingBid);
        const minIncrement = parseFloat(newListing.minIncrement) || 1;
        if (!startingBid || startingBid <= 0) { showToast('Enter a starting bid greater than 0', 'error'); return; }
        if (minIncrement <= 0) { showToast('Minimum increment must be greater than 0', 'error'); return; }
        if (!newListing.endsAt) { showToast('Choose an auction end date and time', 'error'); return; }
        if (new Date(newListing.endsAt).getTime() <= Date.now()) { showToast('Auction end must be in the future', 'error'); return; }
        await sendJson('/listings', 'POST', {
          cardId: newListing.card.ID,
          listingType: 'auction',
          startingBid, minIncrement,
          auctionEndsAt: new Date(newListing.endsAt).toISOString(),
          condition: newListing.condition || null,
        });
      } else {
        const price = parseFloat(newListing.price);
        if (!price || price <= 0) { showToast('Enter a price greater than 0', 'error'); return; }
        await sendJson('/listings', 'POST', {
          cardId: newListing.card.ID,
          price,
          quantity: parseInt(newListing.quantity) || 1,
          condition: newListing.condition || null,
          acceptsOffers: !!newListing.acceptsOffers,
        });
      }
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
      if (action === 'publish') track('publish_listing', { listing_id: id });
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
        <div>
          <h1>🏪 Marketplace</h1>
          <p>Buy and sell cards with other CardSparky collectors.</p>
        </div>
        <div className="mkt-notif-wrap">
          <button className="mkt-notif-bell" onClick={() => { const s = !showNotifs; setShowNotifs(s); if (s) loadNotifs(); }} aria-label="Notifications">
            🔔{notifUnread > 0 && <span className="mkt-notif-count">{notifUnread}</span>}
          </button>
          {showNotifs && (
            <div className="mkt-notif-panel">
              <div className="mkt-notif-head">
                <strong>Notifications</strong>
                {notifs.some(n => !n.is_read) && <button className="mkt-link" onClick={markAllNotifs}>Mark all read</button>}
              </div>
              {notifs.length === 0 ? <p className="mkt-muted">No notifications.</p>
                : notifs.map(n => (
                  <div key={n.id} className={`mkt-notif-item ${n.is_read ? '' : 'unread'}`}
                    onClick={() => !n.is_read && markNotif(n.id)}>
                    {n.message}
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>

      <nav className="mkt-tabs">
        {[['browse', '🔎 Browse'], ['listings', '🏷 My Listings'], ['offers', '🤝 Offers'], ['profile', '👤 Seller Profile']].map(([k, label]) => (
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
                    <div className="mkt-card-img">
                      {l.listing_type === 'auction' && <span className="mkt-auction-badge">🔨 Auction</span>}
                      {l.image_url ? <img src={l.image_url} alt={l.title} /> : <span>📷</span>}
                    </div>
                    <div className="mkt-card-body">
                      <h4>{l.title}</h4>
                      <div className="mkt-card-seller">{l.seller_name || 'Seller'}{l.verified ? ' ✓' : ''}</div>
                      {l.listing_type === 'auction' ? (
                        <>
                          <div className="mkt-card-price">{fcur(l.current_bid)} <span className="mkt-muted">· {l.bid_count} bid{Number(l.bid_count) === 1 ? '' : 's'}</span></div>
                          <div className="mkt-auction-timer">⏱ {timeLeft(l.auction_ends_at, now)}</div>
                          {l.condition && <div className="mkt-muted">{l.condition}</div>}
                          <button className="mkt-btn mkt-btn-primary" onClick={() => openDetail(l.id)}>View &amp; Bid</button>
                        </>
                      ) : (
                        <>
                          <div className="mkt-card-price">{fcur(l.price)}</div>
                          {l.condition && <div className="mkt-muted">{l.condition}</div>}
                          <button className="mkt-btn mkt-btn-primary" onClick={() => addToCart(l)}>Add to Cart</button>
                          {l.accepts_offers ? <button className="mkt-btn" onClick={() => { setOfferAmount(''); openDetail(l.id); }}>Make Offer</button> : null}
                        </>
                      )}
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
                            onClick={() => setNewListing({ card: c, type: 'fixed', price: c.UngradedPrice || '', quantity: 1, condition: c.GradingCompany ? `${c.GradingCompany} ${c.Grade}` : 'Raw', startingBid: c.UngradedPrice || '', minIncrement: 1, endsAt: '' })}>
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
                    <div className="mkt-type-toggle">
                      <button type="button" className={`mkt-btn mkt-btn-sm ${newListing.type === 'fixed' ? 'mkt-btn-primary' : ''}`}
                        onClick={() => setNewListing({ ...newListing, type: 'fixed' })}>Fixed price</button>
                      <button type="button" className={`mkt-btn mkt-btn-sm ${newListing.type === 'auction' ? 'mkt-btn-primary' : ''}`}
                        onClick={() => setNewListing({ ...newListing, type: 'auction' })}>🔨 Auction</button>
                    </div>
                    {newListing.type === 'auction' ? (
                      <div className="mkt-newlisting-fields">
                        <label>Starting bid<input type="number" min="0" step="0.01" value={newListing.startingBid}
                          onChange={e => setNewListing({ ...newListing, startingBid: e.target.value })} /></label>
                        <label>Min increment<input type="number" min="0" step="0.01" value={newListing.minIncrement}
                          onChange={e => setNewListing({ ...newListing, minIncrement: e.target.value })} /></label>
                        <label>Ends at<input type="datetime-local" value={newListing.endsAt}
                          onChange={e => setNewListing({ ...newListing, endsAt: e.target.value })} /></label>
                        <label>Condition<input value={newListing.condition}
                          onChange={e => setNewListing({ ...newListing, condition: e.target.value })} /></label>
                      </div>
                    ) : (
                      <div className="mkt-newlisting-fields">
                        <label>Price<input type="number" min="0" step="0.01" value={newListing.price}
                          onChange={e => setNewListing({ ...newListing, price: e.target.value })} /></label>
                        <label>Qty<input type="number" min="1" value={newListing.quantity}
                          onChange={e => setNewListing({ ...newListing, quantity: e.target.value })} /></label>
                        <label>Condition<input value={newListing.condition}
                          onChange={e => setNewListing({ ...newListing, condition: e.target.value })} /></label>
                        <label className="mkt-checkbox"><input type="checkbox" checked={!!newListing.acceptsOffers}
                          onChange={e => setNewListing({ ...newListing, acceptsOffers: e.target.checked })} /> Accept offers</label>
                      </div>
                    )}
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
                          <td>{l.title}{l.listing_type === 'auction' ? ' 🔨' : ''}</td>
                          <td>{l.listing_type === 'auction' ? `${fcur(l.current_bid)} (${l.bid_count} bid${Number(l.bid_count) === 1 ? '' : 's'})` : fcur(l.price)}</td>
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

      {/* ── Offers ──────────────────────────────────────────── */}
      {tab === 'offers' && (
        <div className="mkt-section">
          <h3>Offers received</h3>
          {offersSeller.length === 0 ? <p className="mkt-muted">No incoming offers.</p> : (
            <table className="mkt-table">
              <thead><tr><th>Item</th><th>Buyer</th><th>Offer</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {offersSeller.map(o => (
                  <tr key={o.id}>
                    <td>{o.title}</td>
                    <td>{o.buyer}</td>
                    <td>{fcur(o.amount)}{o.counterAmount != null && <> → <strong>{fcur(o.counterAmount)}</strong></>}</td>
                    <td><span className={`mkt-status mkt-status-${o.status}`}>{o.status}</span></td>
                    <td className="mkt-row-actions">
                      {o.status === 'pending' && (
                        <>
                          <button className="mkt-btn mkt-btn-sm mkt-btn-primary" onClick={() => offerAction(o.id, 'accept')}>Accept</button>
                          <input className="mkt-counter-input" type="number" min="0" step="0.01" placeholder="$"
                            value={counterInputs[o.id] || ''} onChange={e => setCounterInputs({ ...counterInputs, [o.id]: e.target.value })} />
                          <button className="mkt-btn mkt-btn-sm" onClick={() => {
                            const amt = parseFloat(counterInputs[o.id]);
                            if (!amt || amt <= 0) { showToast('Enter a counter amount', 'error'); return; }
                            offerAction(o.id, 'counter', { counterAmount: amt });
                          }}>Counter</button>
                          <button className="mkt-btn mkt-btn-sm mkt-btn-danger" onClick={() => offerAction(o.id, 'decline')}>Decline</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <h3 style={{ marginTop: '1.5rem' }}>Offers I've made</h3>
          {offersBuyer.length === 0 ? <p className="mkt-muted">You haven't made any offers.</p> : (
            <table className="mkt-table">
              <thead><tr><th>Item</th><th>Your offer</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {offersBuyer.map(o => (
                  <tr key={o.id}>
                    <td>{o.title}</td>
                    <td>{fcur(o.amount)}{o.counterAmount != null && <> · counter <strong>{fcur(o.counterAmount)}</strong></>}</td>
                    <td><span className={`mkt-status mkt-status-${o.status}`}>{o.status}</span></td>
                    <td className="mkt-row-actions">
                      {o.status === 'countered' && <button className="mkt-btn mkt-btn-sm mkt-btn-primary" onClick={() => offerAction(o.id, 'accept')}>Accept counter</button>}
                      {(o.status === 'pending' || o.status === 'countered') && <button className="mkt-btn mkt-btn-sm" onClick={() => offerAction(o.id, 'decline')}>Withdraw</button>}
                      {o.status === 'accepted' && <span className="mkt-muted">In your cart</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ── Auction detail modal ────────────────────────────── */}
      {detail && (
        <div className="mkt-modal-overlay" onClick={() => setDetail(null)}>
          <div className="mkt-modal" onClick={e => e.stopPropagation()}>
            <button className="mkt-modal-close" onClick={() => setDetail(null)} aria-label="Close">✕</button>
            <div className="mkt-modal-img">{detail.image_url ? <img src={detail.image_url} alt={detail.title} /> : <span>📷</span>}</div>
            <h3>{detail.title}</h3>
            <div className="mkt-muted">{detail.seller_name || 'Seller'}{detail.verified ? ' ✓' : ''}</div>

            {detail.listing_type === 'auction' ? (
              <>
                {detail.status === 'active' ? (
                  <>
                    <div className="mkt-modal-bid">
                      <div className="mkt-card-price">{fcur(detail.current_bid)}</div>
                      <div className="mkt-muted">{detail.bid_count} bid{Number(detail.bid_count) === 1 ? '' : 's'} · ⏱ {timeLeft(detail.auction_ends_at, now)}</div>
                    </div>
                    {detail.is_owner ? (
                      <p className="mkt-muted">This is your auction — you can't bid on it.</p>
                    ) : (
                      <div className="mkt-bid-form">
                        <label>Your bid (min {fcur(minNextBid(detail))})
                          <input type="number" min={minNextBid(detail)} step="0.01" value={bidAmount}
                            onChange={e => setBidAmount(e.target.value)} placeholder={String(minNextBid(detail))} />
                        </label>
                        <button className="mkt-btn mkt-btn-primary" onClick={placeBid}>Place Bid</button>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="mkt-auction-result">
                    {detail.you_won
                      ? <p className="mkt-won">🎉 You won this auction at {fcur(detail.current_bid)} — it's in your cart.</p>
                      : detail.winner
                        ? <p>Auction ended. Winning bid {fcur(detail.current_bid)} by {detail.winner}.</p>
                        : <p>Auction ended with no bids.</p>}
                  </div>
                )}
                <div className="mkt-bid-history">
                  <h4>Bid history</h4>
                  {detailBids.length === 0 ? <p className="mkt-muted">No bids yet.</p>
                    : <ul>{detailBids.map((b, i) => <li key={i}><span>{b.bidder}</span><span>{fcur(b.amount)}</span></li>)}</ul>}
                </div>
              </>
            ) : (
              <>
                <div className="mkt-card-price">{fcur(detail.price)}</div>
                {!detail.is_owner && <button className="mkt-btn mkt-btn-primary" onClick={() => { addToCart(detail); setDetail(null); }}>Add to Cart</button>}
                {detail.accepts_offers && !detail.is_owner && (
                  <div className="mkt-bid-form">
                    <label>Your offer
                      <input type="number" min="0" step="0.01" value={offerAmount}
                        onChange={e => setOfferAmount(e.target.value)} placeholder="Make an offer" />
                    </label>
                    <button className="mkt-btn" onClick={makeOffer}>Make Offer</button>
                  </div>
                )}
              </>
            )}
          </div>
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
