/**
 * Tools > Deal Finder (task #2490) — scans the caller's Wishlist against active
 * eBay listings and surfaces ones priced below market, ranked by discount.
 */
import { useState, useEffect } from 'react';
import { API } from '../../config/api';
import { ebayAffiliateUrl } from '../../config/affiliate';

const fcur = n => '$' + Number(n ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function ToolsDealFinder({ onNavigateToTab }) {
  const [state, setState] = useState({ loading: true, error: null, deals: [], scanned: 0, hint: null });

  useEffect(() => {
    let active = true;
    fetch(`${API.BASE}/api/tools/deal-finder`, { credentials: 'include' })
      .then(r => r.json().then(d => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (!active) return;
        if (!ok || d.error) setState({ loading: false, error: d.error || 'Deal scan failed', deals: [], scanned: 0, hint: null });
        else setState({ loading: false, error: null, deals: d.deals || [], scanned: d.scanned || 0, hint: d.hint || null });
      })
      .catch(e => { if (active) setState({ loading: false, error: e.message, deals: [], scanned: 0, hint: null }); });
    return () => { active = false; };
  }, []);

  const { loading, error, deals, scanned, hint } = state;

  return (
    <div className="tools-section">
      <h2>Deal Finder</h2>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '-0.5rem' }}>
        We scan your Wishlist against active eBay listings and surface ones priced below market value.
      </p>

      {loading ? (
        <p>⏳ Scanning your wishlist against eBay…</p>
      ) : error ? (
        <div className="opp-error">⚠️ {error}</div>
      ) : hint ? (
        <div className="tools-redirect">
          <p>{hint}</p>
          {onNavigateToTab && <button className="btn-primary" onClick={() => onNavigateToTab('wishlist')}>Go to Wishlist →</button>}
        </div>
      ) : deals.length === 0 ? (
        <p className="opp-empty">No deals right now — none of your {scanned} watched card{scanned !== 1 ? 's' : ''} are listed below market value. Check back later.</p>
      ) : (
        <div className="deals-grid">
          {deals.map(d => (
            <div key={d.wishlistId} className="deal-card">
              <h3>{d.card}</h3>
              <p className="deal-price">{fcur(d.listingPrice)}</p>
              <p className="deal-market">Market: {fcur(d.marketPrice)}</p>
              <p className="deal-savings">💰 {d.discountPct}% below market</p>
              <a className="btn-secondary" href={ebayAffiliateUrl(d.url, 'DealFinder')} target="_blank" rel="noopener noreferrer sponsored">View on eBay →</a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
