import { useState } from 'react'
import CardPriceSearch from './CardPriceSearch'
import EbaySearchResults from './EbaySearchResults'

/**
 * Unified card pricing hub — one modal, three tabs:
 *   1. Value        — linked product's graded market values (PriceCharting /
 *                     SportsCardsPro) with one-tap apply-to-card.
 *   2. Find & Link  — search a price source, link the product id, apply a price.
 *   3. eBay Listings — current active eBay listings (asking prices).
 *
 * Defaults to the Value tab for already-linked cards, or Find & Link for
 * cards that aren't linked to a price source yet.
 */
export default function CardPricingModal({ card, owner, sport, onLinked, onApplied, onStatsSaved, onClose }) {
  // Local, live copy of the card so the header/pills update immediately as the
  // user applies a price, links a product, or saves an eBay snapshot — without
  // waiting for the parent grid to refresh (its `card` prop is a snapshot).
  const [c, setC] = useState(card)
  const linked = !!(c.sportscardspro_id || c.pricecharting_id)
  const [tab, setTab] = useState(linked ? 'value' : 'link')

  // Action handlers: update local state AND notify the parent grid.
  function handleApplied(cardId, price, gradeLabel) {
    setC(prev => ({ ...prev, UngradedPrice: price, Graded: gradeLabel, price_checked_at: new Date().toISOString() }))
    onApplied?.(cardId, price, gradeLabel)
  }
  function handleLinked(cardId, productId) {
    // We don't know here which id column the parent uses (sport-dependent), but
    // for the "linked" pill any id makes it linked. Store on both-safe field.
    setC(prev => ({ ...prev, sportscardspro_id: prev.sportscardspro_id || prev.pricecharting_id || productId }))
    onLinked?.(cardId, productId)
  }
  function handleStatsSaved(cardId, stats) {
    setC(prev => ({ ...prev, ebay_avg_price: stats.avg, ebay_median_price: stats.median, ebay_active_count: stats.count }))
    onStatsSaved?.(cardId, stats)
  }

  // Per-tab "done" status, shown as a small pill on each tab.
  const linkApplied = linked                          // a price source is linked
  const ebaySaved = c.ebay_active_count != null       // an eBay snapshot is saved
  const TABS = [
    ['value', '💎 Value', false],
    ['link', '🔗 Find & Link', linkApplied],
    ['ebay', '🛒 eBay Listings', ebaySaved],
  ]

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Card pricing"
      onKeyDown={e => { if (e.key === 'Escape') onClose() }}
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000,
      }}
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: 'var(--card)', borderRadius: 'var(--radius)', border: '1px solid var(--border)',
          padding: '1.5rem', maxWidth: '720px', width: '95%', height: '85vh', overflowY: 'auto',
          boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
        }}
      >
        {/* Header: image + card context + close pill */}
        <div style={{ display: 'flex', gap: '0.9rem', alignItems: 'flex-start', marginBottom: '0.9rem' }}>
          {card.ImageUrl
            ? <img src={card.ImageUrl} alt={card.Name} style={{ width: 48, height: 66, objectFit: 'cover', borderRadius: 4, border: '1px solid var(--border)', flexShrink: 0 }} onError={e => { e.target.style.display = 'none' }} />
            : <div style={{ width: 48, height: 66, borderRadius: 4, background: 'var(--gray-100)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.3rem', flexShrink: 0 }}>🃏</div>}
          <div style={{ flex: 1, minWidth: 0 }}>
            {/* Row 1: title */}
            <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text)' }}>💰 Pricing</div>
            {/* Card name · set · current value — all on one line */}
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              <strong style={{ color: 'var(--text)' }}>{c.Name}{c.Number ? ` #${c.Number}` : ''}</strong>
              {' · '}{c.Card}
              {' · '}Current: <strong style={{ color: 'var(--text)' }}>${Number(c.UngradedPrice || 0).toFixed(2)}</strong>
              {c.price_checked_at ? <> · updated <strong style={{ color: 'var(--blue)' }}>{new Date(c.price_checked_at).toLocaleDateString()}</strong></> : ''}
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.3rem', flexShrink: 0,
              padding: '0.35rem 0.8rem', borderRadius: '999px', cursor: 'pointer',
              background: 'var(--gray-100)', color: 'var(--text-muted)', border: '1px solid var(--border)',
              fontSize: '0.8rem', fontWeight: 600,
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'var(--gray-200)' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'var(--gray-100)' }}
          >✕ Close</button>
        </div>

        {/* Always-visible status strip (updates live as you apply/link/save) */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          <span style={{ padding: '0.3rem 0.6rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 600, background: 'rgba(3,194,82,0.12)', color: 'var(--green)' }}>
            Value: ${Number(c.UngradedPrice || 0).toFixed(2)}
          </span>
          {c.Graded ? (
            <span style={{ padding: '0.3rem 0.6rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 600, background: 'rgba(2,113,235,0.1)', color: 'var(--blue)' }}>
              {c.Graded}
            </span>
          ) : null}
          <span style={{ padding: '0.3rem 0.6rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 600, background: linked ? 'rgba(3,194,82,0.12)' : 'rgba(229,62,62,0.1)', color: linked ? 'var(--green)' : 'var(--red)' }}>
            {linked ? '✓ Price source linked' : '✗ Not linked'}
          </span>
          {ebaySaved && (
            <span style={{ padding: '0.3rem 0.6rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 600, background: 'rgba(245,158,11,0.14)', color: 'var(--orange)' }}>
              🛒 eBay: ${Number(c.ebay_avg_price || 0).toFixed(2)} avg · {c.ebay_active_count} listings
            </span>
          )}
        </div>

        {/* Top-level tabs (with a "done" pill on tabs that have been applied) */}
        <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
          {TABS.map(([val, label, done]) => {
            const active = tab === val
            return (
              <button
                key={val}
                onClick={() => setTab(val)}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                  padding: '0.4rem 0.9rem', fontSize: '0.8rem', fontWeight: 600, borderRadius: '999px', cursor: 'pointer',
                  border: `1px solid ${active ? 'var(--blue)' : 'var(--border)'}`,
                  background: active ? 'var(--blue)' : 'transparent',
                  color: active ? 'white' : 'var(--text-muted)',
                }}
              >
                {label}
                {done && (
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.62rem', fontWeight: 800, lineHeight: 1,
                    padding: '0.12rem 0.35rem', borderRadius: '999px',
                    background: active ? 'rgba(255,255,255,0.28)' : 'rgba(3,194,82,0.18)',
                    color: active ? 'white' : 'var(--green)',
                  }}>✓ applied</span>
                )}
              </button>
            )
          })}
        </div>

        {/* Tab content */}
        {tab === 'value' && (
          <EbaySearchResults
            card={c}
            owner={owner}
            sport={sport}
            view="market"
            onApplied={handleApplied}
            onStatsSaved={handleStatsSaved}
            onClose={onClose}
          />
        )}

        {tab === 'link' && (
          <CardPriceSearch
            mode="link"
            cardId={c.ID}
            sport={sport}
            year={c.Year}
            card={c.Card}
            name={c.Name}
            number={c.Number}
            type={c.Type}
            currentValue={c.UngradedPrice}
            existingProductId={c.sportscardspro_id || c.pricecharting_id}
            owner={owner}
            onLinked={(productId) => handleLinked(c.ID, productId)}
            onPriceApplied={(price, productId, apiType, gradeLabel) => handleApplied(c.ID, price, gradeLabel)}
            onStatsSaved={handleStatsSaved}
            onClose={onClose}
          />
        )}

        {tab === 'ebay' && (
          <EbaySearchResults
            card={c}
            owner={owner}
            sport={sport}
            view="active"
            onStatsSaved={handleStatsSaved}
            onClose={onClose}
          />
        )}
      </div>
    </div>
  )
}
