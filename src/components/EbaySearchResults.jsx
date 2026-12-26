import { useState, useEffect, useCallback } from 'react'
import { API } from '../config/api'
import { ebayAffiliateUrl } from '../config/affiliate'

/**
 * Card market panel with two tabs:
 *  - "Active listings": current eBay listings (Browse API) — real asking
 *    prices, avg/median/range, and links to each listing.
 *  - "Market value": real sales-derived graded values from PriceCharting /
 *    SportsCardsPro (the card's linked product), plus the eBay active summary,
 *    with a one-click "apply price to card" action.
 *
 * (Replaces the earlier eBay "sold prices" tab — eBay declined Marketplace
 * Insights access, so sold-comp data isn't available; these graded market
 * values are the real, sales-based valuation for cards.)
 */
export default function EbaySearchResults({ card, owner, sport, onApplied, onStatsSaved, onClose, view = 'both' }) {
  // view: 'both' shows an internal Active/Market toggle; 'active' or 'market'
  // renders just that one section (used when a parent modal owns the tabs).
  const [mode, setMode] = useState(view === 'both' ? 'active' : view)

  // Active-listing state
  const [listings, setListings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [averagePrice, setAveragePrice] = useState(0)
  const [stats, setStats] = useState({ median: 0, min: 0, max: 0, count: 0 })
  const [selectedListing, setSelectedListing] = useState(null)

  // Market-value state
  const [market, setMarket] = useState(null) // { linked, tiers, ... }
  const [marketLoading, setMarketLoading] = useState(false)
  const [marketError, setMarketError] = useState(null)
  const [applyMsg, setApplyMsg] = useState(null)

  // Save-eBay-stats state
  const [saveMsg, setSaveMsg] = useState(null)
  const [saving, setSaving] = useState(false)

  // Combined "apply value + save eBay" state (one-click capture of both prices).
  const [applyingBoth, setApplyingBoth] = useState(false)

  async function saveEbayStats() {
    setSaving(true); setSaveMsg(null)
    try {
      const res = await fetch(`${API.MYCARDS}/save-ebay-stats/${card.ID}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ owner, avg: averagePrice, median: stats.median, count: stats.count }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to save')
      setSaveMsg(`Saved: avg $${averagePrice.toFixed(2)}, median $${(stats.median || 0).toFixed(2)}, ${stats.count} listings.`)
      onStatsSaved?.(card.ID, { avg: averagePrice, median: stats.median, count: stats.count })
    } catch (err) {
      setSaveMsg(`Error: ${err.message}`)
    } finally {
      setSaving(false)
    }
  }

  // Which market tier the combined/primary action applies: the card's CURRENT
  // grade (if that tier has a price) so we don't clobber a graded card back to
  // Ungraded; otherwise fall back to Ungraded.
  function getPreferredTier() {
    if (card.Graded && market?.tiers) {
      const match = TIERS.find(([k, label]) => label === card.Graded && market.tiers[k] != null)
      if (match) return { key: match[0], label: match[1], price: market.tiers[match[0]] }
    }
    const ung = market?.tiers?.ungraded
    return { key: 'ungraded', label: 'Ungraded', price: ung != null ? ung : null }
  }

  // One click: apply the preferred market value AND save the eBay snapshot,
  // each only when that data actually exists (never writes blanks).
  async function applyBoth() {
    setApplyingBoth(true)
    try {
      const pref = getPreferredTier()
      if (pref.price != null) await applyPrice(pref.price, pref.label)
      if (stats.count > 0) await saveEbayStats()
    } finally {
      setApplyingBoth(false)
    }
    // Save-and-close: the grid row is already updated via the onApplied/
    // onStatsSaved callbacks, so closing here completes the one-click flow.
    onClose?.()
  }

  const fetchActive = useCallback(async () => {
    setLoading(true); setError(null)
    try {
      const res = await fetch(`${API.BASE}/api/mycards/ebay-search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cardId: card.ID, cardName: card.Name, cardNumber: card.Number,
          year: card.Year, sport, owner,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to search eBay')
      setListings(data.listings || [])
      setAveragePrice(data.averagePrice || 0)
      setStats({ median: data.medianPrice || 0, min: data.minPrice || 0, max: data.maxPrice || 0, count: data.count || 0 })
    } catch (err) {
      setError(err.message); setListings([])
    } finally {
      setLoading(false)
    }
  }, [card, owner, sport])

  const fetchMarket = useCallback(async () => {
    setMarketLoading(true); setMarketError(null)
    try {
      const res = await fetch(`${API.BASE}/api/mycards/market-value/${card.ID}?owner=${encodeURIComponent(owner)}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to load market value')
      setMarket(data)
    } catch (err) {
      setMarketError(err.message); setMarket(null)
    } finally {
      setMarketLoading(false)
    }
  }, [card, owner])

  // Active listings load once (and drives the summary shown on both tabs).
  useEffect(() => { fetchActive() }, [fetchActive])
  // Market value loads when its tab is first opened.
  useEffect(() => { if (mode === 'market' && !market && !marketLoading) fetchMarket() }, [mode, market, marketLoading, fetchMarket])

  async function applyPrice(value, gradeLabel) {
    if (value == null) return
    setApplyMsg(null)
    try {
      // Persist both the price AND the grade label it corresponds to, so the
      // card's Graded column reflects what was applied (matches Find & Link).
      const updates = [
        { column: 'UngradedPrice', value: parseFloat(value) },
        { column: 'Graded', value: gradeLabel || '' },
      ]
      for (const u of updates) {
        const res = await fetch(`${API.MYCARDS}/individual/${card.ID}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ column: u.column, value: u.value, owner }),
        })
        if (!res.ok) {
          const info = await res.json().catch(() => ({}))
          throw new Error(info.error || 'Failed to apply price')
        }
      }
      setApplyMsg(`Applied $${Number(value).toFixed(2)} (${gradeLabel}) to this card.`)
      onApplied?.(card.ID, parseFloat(value), gradeLabel)
    } catch (err) {
      setApplyMsg(`Error: ${err.message}`)
    }
  }

  const TIERS = [
    ['ungraded', 'Ungraded'], ['grade7', 'Grade 7'], ['grade8', 'Grade 8'],
    ['grade9', 'Grade 9'], ['grade95', 'Grade 9.5'], ['psa10', 'PSA 10'],
    ['bgs10', 'BGS 10'], ['cgc10', 'CGC 10'], ['sgc10', 'SGC 10'],
  ]

  const activeSummary = !loading && listings.length > 0 && (
    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
      🛒 eBay active: avg <strong>${averagePrice.toFixed(2)}</strong> · median <strong>${(stats.median || 0).toFixed(2)}</strong> · {stats.count} listings
    </div>
  )

  // Tier the primary/combined action will apply (current grade or Ungraded).
  const preferred = market && market.linked ? getPreferredTier() : { key: 'ungraded', label: 'Ungraded', price: null }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Internal tabs (only when this component owns the toggle) */}
      {view === 'both' && (
        <div style={{ display: 'flex', gap: '0.4rem' }}>
          {[['active', '🛒 Active listings'], ['market', '💎 Market value']].map(([val, label]) => (
            <button
              key={val}
              onClick={() => setMode(val)}
              style={{
                padding: '0.35rem 0.8rem', fontSize: '0.78rem', fontWeight: 600, borderRadius: '999px', cursor: 'pointer',
                border: `1px solid ${mode === val ? 'var(--blue)' : 'var(--border)'}`,
                background: mode === val ? 'var(--blue)' : 'transparent',
                color: mode === val ? 'white' : 'var(--text-muted)',
              }}
            >{label}</button>
          ))}
        </div>
      )}

      {/* ───────── ACTIVE LISTINGS TAB ───────── */}
      {mode === 'active' && (
        <>
          <div>
            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Current eBay listings for {card.Name} {card.Number && `#${card.Number}`}
            </p>
            <p style={{ margin: '0.3rem 0 0 0', fontSize: '0.7rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
              Live asking prices — for real sales-based value, see the "Market value" tab.
            </p>
          </div>

          {loading && <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>⏳ Searching eBay…</div>}
          {error && <div style={{ padding: '0.75rem', background: 'rgba(229,62,62,0.1)', border: '1px solid rgba(229,62,62,0.3)', borderRadius: 'var(--radius)', fontSize: '0.85rem', color: 'var(--red)' }}>⚠️ {error}</div>}

          {!loading && listings.length > 0 && (
            <div style={{ padding: '0.75rem', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: 'var(--radius)', fontSize: '0.85rem' }}>
              <div style={{ fontWeight: 600, color: 'var(--green)', marginBottom: '0.25rem' }}>
                📈 Avg ${averagePrice.toFixed(2)} · Median ${(stats.median || 0).toFixed(2)}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                Range ${(stats.min || 0).toFixed(2)}–${(stats.max || 0).toFixed(2)} across {listings.length} active listings
              </div>
              <button
                onClick={saveEbayStats}
                disabled={saving}
                style={{ padding: '0.4rem 0.8rem', background: 'var(--green)', color: 'white', border: 'none', borderRadius: 'var(--radius)', fontSize: '0.78rem', fontWeight: 600, cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.6 : 1 }}
              >
                {saving ? 'Saving…' : '💾 Save avg/median/count to card'}
              </button>
              {saveMsg && (
                <div style={{ marginTop: '0.4rem', fontSize: '0.75rem', color: saveMsg.startsWith('Error') ? 'var(--red)' : 'var(--green)' }}>
                  {saveMsg.startsWith('Error') ? '⚠️' : '✓'} {saveMsg}
                </div>
              )}
            </div>
          )}

          {!loading && listings.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '300px', overflowY: 'auto' }}>
              {listings.map(listing => (
                <div key={listing.id}
                  onClick={() => setSelectedListing(listing.price)}
                  style={{
                    padding: '0.75rem',
                    background: selectedListing === listing.price ? 'rgba(2,113,235,0.1)' : 'var(--gray-50)',
                    border: selectedListing === listing.price ? '1px solid var(--blue)' : '1px solid var(--border)',
                    borderRadius: 'var(--radius)', cursor: 'pointer', fontSize: '0.8rem',
                  }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '0.4rem' }}>
                    <div style={{ fontWeight: 600, color: 'var(--text)', flex: 1 }}>${listing.price.toFixed(2)}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: 'right' }}>{listing.condition}</div>
                  </div>
                  <div style={{ color: 'var(--text-muted)', marginBottom: '0.3rem' }}>{listing.title}</div>
                  <div style={{ display: 'flex', gap: '1rem', fontSize: '0.7rem', color: 'var(--text-muted)', alignItems: 'center', flexWrap: 'wrap' }}>
                    <span>👤 {listing.seller}</span>
                    {listing.sellerRating != null && <span>⭐ {listing.sellerRating}%</span>}
                    {listing.itemWebUrl && (
                      <a href={ebayAffiliateUrl(listing.itemWebUrl, 'ActiveListings')} target="_blank" rel="noopener noreferrer sponsored" onClick={e => e.stopPropagation()} style={{ color: 'var(--blue)', fontWeight: 600, textDecoration: 'none' }}>View on eBay →</a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {!loading && listings.length === 0 && !error && (
            <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>No active eBay listings found for this card</div>
          )}
        </>
      )}

      {/* ───────── MARKET VALUE TAB ───────── */}
      {mode === 'market' && (
        <>
          {activeSummary}

          {marketLoading && <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>⏳ Loading market value…</div>}
          {marketError && <div style={{ padding: '0.75rem', background: 'rgba(229,62,62,0.1)', border: '1px solid rgba(229,62,62,0.3)', borderRadius: 'var(--radius)', fontSize: '0.85rem', color: 'var(--red)' }}>⚠️ {marketError}</div>}

          {/* Not linked to a price source yet */}
          {!marketLoading && market && !market.linked && (
            <div style={{ padding: '1rem', background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 'var(--radius)', fontSize: '0.82rem', color: 'var(--text)', lineHeight: 1.5 }}>
              This card isn't linked to a price source yet. Use the 💰 <strong>Price Lookup</strong> button on the card to search PriceCharting / SportsCardsPro and link it — then real graded market values will show here.
            </div>
          )}

          {/* Linked market values */}
          {!marketLoading && market && market.linked && (
            <>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Sales-based values from <strong>{market.source === 'sportscardspro' ? 'SportsCardsPro' : 'PriceCharting'}</strong>
                {market.productName ? ` · ${market.productName}` : ''}
                {market.salesVolume != null && <> · 📈 {market.salesVolume}/yr sold</>}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
                {TIERS.filter(([k]) => market.tiers[k] != null).map(([k, label]) => {
                  const isCurrent = card.Graded && card.Graded === label
                  return (
                    <div key={k}
                      onClick={() => applyPrice(market.tiers[k], label)}
                      title={`Apply $${market.tiers[k]} to this card${isCurrent ? ' (current grade)' : ''}`}
                      style={{
                        padding: '0.6rem', borderRadius: 'var(--radius)', cursor: 'pointer', textAlign: 'center',
                        background: isCurrent ? 'rgba(2,113,235,0.12)' : 'var(--gray-50)',
                        border: `1px solid ${isCurrent ? 'var(--blue)' : 'var(--border)'}`,
                      }}>
                      <div style={{ fontSize: '0.65rem', color: isCurrent ? 'var(--blue)' : 'var(--text-muted)', marginBottom: '0.2rem', fontWeight: isCurrent ? 700 : 400 }}>
                        {label}{isCurrent ? ' ●' : ''}
                      </div>
                      <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text)' }}>${market.tiers[k]}</div>
                    </div>
                  )
                })}
              </div>

              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                Tap any tier to apply it as this card's value.
              </div>

              {/* One-click combined capture: applies the preferred market value
                  (the card's current grade, or Ungraded) and saves the eBay
                  snapshot together — each only when it has data. */}
              {(preferred.price != null || stats.count > 0) && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  <button
                    onClick={applyBoth}
                    disabled={applyingBoth}
                    style={{ padding: '0.6rem', background: 'var(--blue)', color: 'white', border: 'none', borderRadius: 'var(--radius)', fontSize: '0.85rem', fontWeight: 700, cursor: applyingBoth ? 'not-allowed' : 'pointer', opacity: applyingBoth ? 0.6 : 1 }}>
                    {applyingBoth
                      ? '⏳ Saving…'
                      : (preferred.price != null && stats.count > 0)
                        ? `⚡ Apply ${preferred.label} ($${preferred.price}) + save eBay ($${averagePrice.toFixed(2)} avg)`
                        : preferred.price != null
                          ? `Apply ${preferred.label} value ($${preferred.price})`
                          : `💾 Save eBay snapshot ($${averagePrice.toFixed(2)} avg · ${stats.count})`}
                  </button>

                  {/* When both are available, still allow capturing just one. */}
                  {preferred.price != null && stats.count > 0 && (
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <button
                        onClick={() => applyPrice(preferred.price, preferred.label)}
                        style={{ flex: 1, padding: '0.45rem', background: 'transparent', color: 'var(--blue)', border: '1px solid var(--blue)', borderRadius: 'var(--radius)', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}>
                        Apply value only
                      </button>
                      <button
                        onClick={saveEbayStats}
                        disabled={saving}
                        style={{ flex: 1, padding: '0.45rem', background: 'transparent', color: 'var(--green)', border: '1px solid var(--green)', borderRadius: 'var(--radius)', fontSize: '0.75rem', fontWeight: 600, cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.6 : 1 }}>
                        Save eBay only
                      </button>
                    </div>
                  )}

                  {stats.count === 0 && preferred.price != null && (
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                      No eBay listings found — only the market value will be applied.
                    </div>
                  )}
                </div>
              )}

              {applyMsg && (
                <div style={{ fontSize: '0.8rem', color: applyMsg.startsWith('Error') ? 'var(--red)' : 'var(--green)' }}>
                  {applyMsg.startsWith('Error') ? '⚠️' : '✓'} {applyMsg}
                </div>
              )}
              {saveMsg && (
                <div style={{ fontSize: '0.8rem', color: saveMsg.startsWith('Error') ? 'var(--red)' : 'var(--green)' }}>
                  {saveMsg.startsWith('Error') ? '⚠️' : '✓'} {saveMsg}
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* Footer actions */}
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
        <button
          onClick={() => (mode === 'active' ? fetchActive() : fetchMarket())}
          disabled={mode === 'active' ? loading : marketLoading}
          style={{ flex: 1, padding: '0.5rem', background: 'var(--blue)', color: 'white', border: 'none', borderRadius: 'var(--radius)', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}>
          🔄 Refresh
        </button>
        {view === 'both' && (
          <button
            onClick={onClose}
            style={{ flex: 1, padding: '0.5rem', background: 'var(--gray-200)', color: 'var(--text)', border: 'none', borderRadius: 'var(--radius)', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}>
            Close
          </button>
        )}
      </div>
    </div>
  )
}
