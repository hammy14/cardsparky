/**
 * Wishlist
 *
 * One owner-scoped list of cards a collector wants. The signed-in owner is
 * derived server-side from the session token, so this component never sends a
 * user id. Money values arrive as strings (MySQL DECIMAL) and are coerced with
 * Number() before any arithmetic.
 *
 *  - Add from browsing: search the PriceCharting catalog and ♡ a real,
 *    price-mapped card straight onto the list (or enter one manually).
 *  - Price alerts: a drop to/through a card's target raises an in-app
 *    notification (surfaced here); the check runs on a server-side cron.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { API } from '../config/api';
import { track } from '../utils/track';
import { SPORTS_CARDPRO } from '../constants/cardFields';
import { SPORTS_LIST } from '../config/sports';
import ToolsDealFinder from '../pages/tools/ToolsDealFinder';
import '../styles/wishlist.css';

const money = v => Number(v ?? 0);
const fmt = v => `$${money(v).toFixed(2)}`;
// Mirror My Cards: sports in SPORTS_CARDPRO price via SportsCardPro; everything
// else (TCG, non-sports) via PriceCharting. No manual toggle — routed by sport.
const catalogFor = sport => (sport && SPORTS_CARDPRO.includes(sport)) ? 'sportscardspro' : 'pricecharting';
const EMPTY_ADD = { name: '', card: '', year: '', sport: '', targetPrice: '', pricecharting_id: null, sportscardspro_id: null, currentPrice: null, linkedName: '' };

export default function Wishlist() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editPrice, setEditPrice] = useState('');

  // Add panel (search + manual)
  const [showAdd, setShowAdd] = useState(false);
  const [mode, setMode] = useState('search'); // 'search' | 'manual'
  const [query, setQuery] = useState('');
  const [searchSport, setSearchSport] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [form, setForm] = useState(EMPTY_ADD);
  const [adding, setAdding] = useState(false);
  const searchSeq = useRef(0);

  // Optional catalog link for manual entries (so they qualify for price alerts)
  const [linkQuery, setLinkQuery] = useState('');
  const [linkResults, setLinkResults] = useState([]);
  const [linkSearching, setLinkSearching] = useState(false);
  const linkSeq = useRef(0);

  // Price-alert notifications
  const [notifs, setNotifs] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  // Deal Finder (merged in from Tools): scans this wishlist against eBay.
  const [showDeals, setShowDeals] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(API.WISHLIST);
      if (!res.ok) throw new Error('Failed to load your wishlist');
      const data = await res.json();
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Failed to load your wishlist');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadNotifs = useCallback(async () => {
    try {
      const res = await fetch(`${API.WISHLIST}/notifications`);
      if (!res.ok) return;
      const data = await res.json();
      setNotifs((Array.isArray(data) ? data : []).filter(n => !n.is_read));
    } catch { /* non-critical */ }
  }, []);

  useEffect(() => { load(); loadNotifs(); }, [load, loadNotifs]);

  // Debounced catalog search.
  useEffect(() => {
    if (mode !== 'search' || !showAdd) return;
    const q = query.trim();
    if (q.length < 3) { setResults([]); return; }
    const seq = ++searchSeq.current;
    setSearching(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`${API.BASE}/api/${catalogFor(searchSport)}/search?q=${encodeURIComponent(q)}`);
        const data = await res.json().catch(() => []);
        if (seq === searchSeq.current) setResults(Array.isArray(data) ? data.slice(0, 15) : []);
      } catch {
        if (seq === searchSeq.current) setResults([]);
      } finally {
        if (seq === searchSeq.current) setSearching(false);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [query, mode, showAdd, searchSport]);

  // Debounced catalog search for the optional manual-entry link.
  useEffect(() => {
    if (mode !== 'manual' || !showAdd) return;
    const q = linkQuery.trim();
    if (q.length < 3) { setLinkResults([]); return; }
    const seq = ++linkSeq.current;
    setLinkSearching(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`${API.BASE}/api/${catalogFor(form.sport)}/search?q=${encodeURIComponent(q)}`);
        const data = await res.json().catch(() => []);
        if (seq === linkSeq.current) setLinkResults(Array.isArray(data) ? data.slice(0, 10) : []);
      } catch {
        if (seq === linkSeq.current) setLinkResults([]);
      } finally {
        if (seq === linkSeq.current) setLinkSearching(false);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [linkQuery, mode, showAdd, form.sport]);

  const prepend = (row) => setItems(prev => [row, ...prev]);

  // Attach a catalog product to the manual entry so it gets price refreshes/alerts.
  const linkCatalogProduct = (p) => {
    setForm(f => {
      const isScp = catalogFor(f.sport) === 'sportscardspro';
      const id = p.id != null ? String(p.id) : null;
      return {
        ...f,
        pricecharting_id: isScp ? null : id,
        sportscardspro_id: isScp ? id : null,
        currentPrice: p['loose-price'] != null ? Number(p['loose-price']) / 100 : null,
        linkedName: `${p['product-name'] || 'Card'}${p['console-name'] ? ` — ${p['console-name']}` : ''}`,
        name: f.name.trim() || (p['product-name'] || ''),
        card: f.card.trim() || (p['console-name'] || ''),
      };
    });
    setLinkQuery('');
    setLinkResults([]);
  };

  const unlinkCatalogProduct = () => {
    setForm(f => ({ ...f, pricecharting_id: null, sportscardspro_id: null, currentPrice: null, linkedName: '' }));
  };

  const addFromSearch = async (p) => {
    setAdding(true);
    setError(null);
    try {
      const res = await fetch(API.WISHLIST, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: p['product-name'] || 'Card',
          card: p['console-name'] || null,
          sport: searchSport || null,
          // Store the id in the column matching the catalog the sport routed to.
          [catalogFor(searchSport) === 'sportscardspro' ? 'sportscardspro_id' : 'pricecharting_id']: p.id != null ? String(p.id) : null,
          currentPrice: p['loose-price'] != null ? Number(p['loose-price']) / 100 : null,
        }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error || 'Failed to add card');
      prepend(await res.json());
      track('add_to_wishlist', { method: 'search', card_name: p['product-name'] || null });
    } catch (err) {
      setError(err.message || 'Failed to add card');
    } finally {
      setAdding(false);
    }
  };

  const addManual = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('Please enter a card name'); return; }
    setAdding(true);
    setError(null);
    try {
      const res = await fetch(API.WISHLIST, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          card: form.card.trim() || null,
          year: form.year.trim() || null,
          sport: form.sport.trim() || null,
          targetPrice: form.targetPrice === '' ? null : Number(form.targetPrice),
          // Optional catalog link: when present the entry qualifies for price alerts.
          // Stored in whichever column the sport routed to (SportsCardPro vs PriceCharting).
          pricecharting_id: form.pricecharting_id || null,
          sportscardspro_id: form.sportscardspro_id || null,
          currentPrice: form.currentPrice != null ? Number(form.currentPrice) : null,
        }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error || 'Failed to add card');
      prepend(await res.json());
      track('add_to_wishlist', { method: 'manual', card_name: form.name.trim(), linked: !!form.pricecharting_id });
      setForm(EMPTY_ADD);
      setLinkQuery('');
      setLinkResults([]);
      setShowAdd(false);
    } catch (err) {
      setError(err.message || 'Failed to add card');
    } finally {
      setAdding(false);
    }
  };

  const handleRemove = async (id) => {
    if (!window.confirm('Remove this card from your wishlist?')) return;
    setBusyId(id);
    try {
      const res = await fetch(`${API.WISHLIST}/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to remove card');
      setItems(prev => prev.filter(i => i.ID !== id));
    } catch (err) {
      setError(err.message || 'Failed to remove card');
    } finally {
      setBusyId(null);
    }
  };

  const saveTargetPrice = async (id) => {
    const value = editPrice === '' ? null : Number(editPrice);
    setBusyId(id);
    try {
      const res = await fetch(`${API.WISHLIST}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetPrice: value }),
      });
      if (!res.ok) throw new Error('Failed to update target price');
      const row = await res.json();
      setItems(prev => prev.map(i => (i.ID === id ? row : i)));
      setEditingId(null);
    } catch (err) {
      setError(err.message || 'Failed to update target price');
    } finally {
      setBusyId(null);
    }
  };

  const toggleAlert = async (item) => {
    setBusyId(item.ID);
    try {
      const res = await fetch(`${API.WISHLIST}/${item.ID}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alertEnabled: !item.alert_enabled }),
      });
      if (!res.ok) throw new Error('Failed to update alert');
      const row = await res.json();
      setItems(prev => prev.map(i => (i.ID === item.ID ? row : i)));
    } catch (err) {
      setError(err.message || 'Failed to update alert');
    } finally {
      setBusyId(null);
    }
  };

  const refreshPrices = async () => {
    setRefreshing(true);
    setError(null);
    try {
      const res = await fetch(`${API.WISHLIST}/refresh-prices`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
      });
      if (!res.ok) throw new Error('Failed to refresh prices');
      await Promise.all([load(), loadNotifs()]);
    } catch (err) {
      setError(err.message || 'Failed to refresh prices');
    } finally {
      setRefreshing(false);
    }
  };

  const dismissNotif = async (id) => {
    setNotifs(prev => prev.filter(n => n.ID !== id));
    try {
      await fetch(`${API.WISHLIST}/notifications/${id}/read`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
      });
    } catch { /* optimistic; ignore */ }
  };

  const totalValue = items.reduce((sum, i) => sum + money(i.current_price), 0);
  const targetValue = items.reduce((sum, i) => sum + money(i.target_price), 0);

  return (
    <div className="wishlist-container">
      <div className="wishlist-header">
        <h2>❤ My Wishlist</h2>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {items.length > 0 && (
            <button className="btn-cancel" onClick={() => setShowDeals(v => !v)} aria-pressed={showDeals}>
              {showDeals ? '✕ Hide deals' : '🔍 Find deals'}
            </button>
          )}
          {items.length > 0 && (
            <button className="btn-cancel" onClick={refreshPrices} disabled={refreshing}>
              {refreshing ? 'Refreshing…' : '↻ Refresh prices'}
            </button>
          )}
          <button className="btn-create-wishlist" onClick={() => setShowAdd(v => !v)}>
            + Add a card
          </button>
        </div>
      </div>

      {/* Deal Finder (merged from Tools): scans this wishlist against active eBay listings */}
      {showDeals && (
        <div className="wishlist-deals-panel" style={{ margin: '0.5rem 0 1rem', padding: '0.5rem 0.75rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)' }}>
          <ToolsDealFinder />
        </div>
      )}

      {error && <div className="error-message">{error}</div>}

      {/* Price-drop alerts */}
      {notifs.length > 0 && (
        <div className="wishlist-alerts">
          {notifs.map(n => (
            <div key={n.ID} className="wishlist-alert">
              <span>
                🔔 <strong>{n.Name}</strong> hit your target — now {fmt(n.new_price)}
                {n.target_price != null && <> (target {fmt(n.target_price)})</>}
              </span>
              <button className="btn-cancel" onClick={() => dismissNotif(n.ID)}>Dismiss</button>
            </div>
          ))}
        </div>
      )}

      {/* Add panel: catalog search or manual entry */}
      {showAdd && (
        <div className="create-wishlist-form">
          <div className="wishlist-add-tabs">
            <button className={mode === 'search' ? 'active' : ''} onClick={() => setMode('search')}>🔍 Search catalog</button>
            <button className={mode === 'manual' ? 'active' : ''} onClick={() => setMode('manual')}>✏️ Enter manually</button>
          </div>

          {mode === 'search' ? (
            <div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <select value={searchSport} onChange={e => setSearchSport(e.target.value)} aria-label="Sport (chooses the pricing catalog)" style={{ flex: '0 0 auto' }}>
                  <option value="">Sport (auto-catalog)…</option>
                  {SPORTS_LIST.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <input
                  type="text" autoFocus value={query} style={{ flex: '1 1 220px' }}
                  placeholder="Search a card (e.g. 2023 Victor Wembanyama Prizm)"
                  onChange={e => setQuery(e.target.value)}
                />
              </div>
              <p className="wishlist-hint">
                {searchSport ? `Searching ${catalogFor(searchSport) === 'sportscardspro' ? 'SportsCardPro (sports)' : 'PriceCharting (TCG/other)'} for ${searchSport}.` : 'Pick a sport to price via SportsCardPro; leave blank to search PriceCharting (TCG / non-sports).'}
              </p>
              {searching && <p className="wishlist-hint">Searching…</p>}
              {!searching && query.trim().length >= 3 && results.length === 0 && (
                <p className="wishlist-hint">No matches. Try a different search, or enter it manually.</p>
              )}
              <div className="wishlist-search-results">
                {results.map(p => (
                  <div key={p.id} className="wishlist-search-row">
                    <div className="wishlist-search-info">
                      <div className="wishlist-search-name">{p['product-name']}</div>
                      <div className="wishlist-search-set">{p['console-name']}</div>
                    </div>
                    <div className="wishlist-search-price">
                      {p['loose-price'] != null ? fmt(Number(p['loose-price']) / 100) : '—'}
                    </div>
                    <button className="btn-save" disabled={adding} onClick={() => addFromSearch(p)}>♡ Add</button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <form onSubmit={addManual}>
              <input type="text" value={form.name} autoFocus placeholder="Card / player name (required)"
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              <input type="text" value={form.card} placeholder="Set (e.g. Topps Chrome)"
                onChange={e => setForm(f => ({ ...f, card: e.target.value }))} />
              <input type="text" value={form.year} placeholder="Year"
                onChange={e => setForm(f => ({ ...f, year: e.target.value }))} />
              <input type="number" step="0.01" min="0" value={form.targetPrice} placeholder="Target price"
                onChange={e => setForm(f => ({ ...f, targetPrice: e.target.value }))} />

              {/* Optional catalog link — required for price-drop alerts */}
              {form.pricecharting_id ? (
                <div className="wishlist-linked-badge" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', padding: '0.5rem 0.75rem', background: 'rgba(34, 197, 94, 0.08)', border: '1px solid rgba(34, 197, 94, 0.35)', borderRadius: 'var(--radius)' }}>
                  <span style={{ fontSize: '0.8rem' }}>
                    🔗 Linked to catalog: <strong>{form.linkedName}</strong>
                    {form.currentPrice != null && <span style={{ color: 'var(--text-muted)' }}> · {fmt(form.currentPrice)}</span>}
                  </span>
                  <button type="button" className="btn-cancel" style={{ padding: '0.2rem 0.6rem', fontSize: '0.75rem' }} onClick={unlinkCatalogProduct}>Unlink</button>
                </div>
              ) : (
                <div className="wishlist-link-catalog">
                  <input
                    type="text" value={linkQuery}
                    placeholder="Optional: link to catalog for price alerts"
                    onChange={e => setLinkQuery(e.target.value)}
                  />
                  {linkSearching && <p className="wishlist-hint">Searching…</p>}
                  {!linkSearching && linkQuery.trim().length >= 3 && linkResults.length === 0 && (
                    <p className="wishlist-hint">No catalog matches. You can still add it manually (no price alerts).</p>
                  )}
                  {linkResults.length > 0 && (
                    <div className="wishlist-search-results">
                      {linkResults.map(p => (
                        <div key={p.id} className="wishlist-search-row">
                          <div className="wishlist-search-info">
                            <div className="wishlist-search-name">{p['product-name']}</div>
                            <div className="wishlist-search-set">{p['console-name']}</div>
                          </div>
                          <div className="wishlist-search-price">
                            {p['loose-price'] != null ? fmt(Number(p['loose-price']) / 100) : '—'}
                          </div>
                          <button type="button" className="btn-save" onClick={() => linkCatalogProduct(p)}>🔗 Link</button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="form-actions">
                <button type="submit" className="btn-save" disabled={adding}>{adding ? 'Adding…' : 'Add to wishlist'}</button>
                <button type="button" className="btn-cancel" onClick={() => { setShowAdd(false); setForm(EMPTY_ADD); setLinkQuery(''); setLinkResults([]); }}>Cancel</button>
              </div>
            </form>
          )}
        </div>
      )}

      {!loading && items.length > 0 && (
        <div className="wishlist-stats">
          <div className="stat-card"><div className="stat-label">Total Cards</div><div className="stat-value">{items.length}</div></div>
          <div className="stat-card"><div className="stat-label">Current Value</div><div className="stat-value">{fmt(totalValue)}</div></div>
          <div className="stat-card"><div className="stat-label">Target Value</div><div className="stat-value">{fmt(targetValue)}</div></div>
          <div className="stat-card"><div className="stat-label">Potential Savings</div><div className="stat-value">{fmt(Math.max(0, totalValue - targetValue))}</div></div>
        </div>
      )}

      {loading ? (
        <div className="empty-state"><div className="empty-icon">⏳</div><h4>Loading your wishlist…</h4></div>
      ) : items.length > 0 ? (
        <div className="wishlist-matrix-wrap">
          <table className="wishlist-matrix">
            <thead>
              <tr>
                <th>Card</th>
                <th>Sport</th>
                <th className="wm-num">Current</th>
                <th className="wm-num">Target</th>
                <th>Status</th>
                <th className="wm-center">Alert</th>
                <th className="wm-center"></th>
              </tr>
            </thead>
            <tbody>
              {items.map(item => {
                const current = item.current_price == null ? null : money(item.current_price);
                const target = item.target_price == null ? null : money(item.target_price);
                const atOrBelow = current != null && target != null && current <= target;
                const delta = (current != null && target != null && target > 0) ? ((current - target) / target) * 100 : null;
                return (
                  <tr key={item.ID} style={{ opacity: busyId === item.ID ? 0.5 : 1 }}>
                    <td className="wm-card">
                      <div className="wm-thumb">
                        {item.ImageUrl ? <img src={item.ImageUrl} alt={item.Name} /> : <span className="no-image">📷</span>}
                      </div>
                      <div className="wm-info">
                        <div className="wm-name">{item.Name}</div>
                        {(item.Year || item.Card) && <div className="wm-meta">{[item.Year, item.Card].filter(Boolean).join(' · ')}</div>}
                      </div>
                    </td>
                    <td>{item.Sport || '—'}</td>
                    <td className="wm-num">{current == null ? 'N/A' : fmt(current)}</td>
                    <td className="wm-num">
                      {editingId === item.ID ? (
                        <input
                          type="number" step="0.01" min="0" autoFocus defaultValue={target ?? ''}
                          onChange={e => setEditPrice(e.target.value)}
                          onBlur={() => saveTargetPrice(item.ID)}
                          onKeyDown={e => { if (e.key === 'Enter') saveTargetPrice(item.ID); if (e.key === 'Escape') setEditingId(null); }}
                          style={{ width: 80 }}
                        />
                      ) : (
                        <span className="wm-target" title="Click to set a target price"
                          onClick={() => { setEditingId(item.ID); setEditPrice(target ?? ''); }}>
                          {target == null ? 'Set' : fmt(target)}
                        </span>
                      )}
                    </td>
                    <td>
                      {current != null && target != null ? (
                        <span className={atOrBelow ? 'wm-good' : 'wm-high'}>
                          {atOrBelow ? '✓ Good' : '↑ Above'}{delta != null ? ` ${delta > 0 ? '+' : ''}${delta.toFixed(0)}%` : ''}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="wm-center">
                      <button className="btn-alert" aria-pressed={!!item.alert_enabled}
                        onClick={() => toggleAlert(item)} disabled={busyId === item.ID}
                        title={item.alert_enabled ? 'Price alert on' : 'Get a price-drop alert'}>
                        {item.alert_enabled ? '🔔' : '🔕'}
                      </button>
                    </td>
                    <td className="wm-center">
                      <button className="btn-remove" onClick={() => handleRemove(item.ID)} disabled={busyId === item.ID} title="Remove">✕</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty-state">
          <div className="empty-icon">📭</div>
          <h4>Your wishlist is empty</h4>
          <p>Add cards you're chasing to track their price and get a drop alert. Use “+ Add a card” to search the catalog.</p>
        </div>
      )}
    </div>
  );
}
