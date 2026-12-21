import { useState } from 'react'
import PriceSparkline from './PriceSparkline'
import CardAuditLog from './CardAuditLog'
import { API } from '../config/api'

/**
 * Small inline number editor for a single card field (Qty, Cost). Saves via
 * the same /api/mycards/individual endpoint the grid uses, then notifies the
 * parent so the grid row stays in sync.
 */
function EditableNumber({ cardId, column, value, owner, onSaved, prefix = '', decimals = 0 }) {
  const [editing, setEditing] = useState(false)
  const [val, setVal] = useState(value ?? '')
  const [saving, setSaving] = useState(false)

  async function save() {
    setEditing(false)
    if (String(val) === String(value ?? '')) return
    setSaving(true)
    try {
      const res = await fetch(`${API.MYCARDS}/individual/${cardId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ column, value: val, owner }),
      })
      if (!res.ok) throw new Error('save failed')
      onSaved?.(cardId, column, val)
    } catch {
      setVal(value ?? '') // revert on failure
    } finally {
      setSaving(false)
    }
  }

  if (editing) {
    return (
      <input
        autoFocus
        type="number"
        step={decimals ? '0.01' : '1'}
        value={val}
        onChange={e => setVal(e.target.value)}
        onBlur={save}
        onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') { setVal(value ?? ''); setEditing(false) } }}
        style={{ width: '90px', padding: '0.2rem 0.4rem', border: '1px solid var(--blue)', borderRadius: 4, fontSize: '1rem', background: 'var(--card)', color: 'var(--text)' }}
      />
    )
  }
  return (
    <span
      role="button"
      tabIndex={0}
      onClick={() => setEditing(true)}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setEditing(true) } }}
      title="Click to edit"
      style={{ cursor: 'pointer', borderBottom: '1px dashed var(--gray-200)' }}
    >
      {prefix}{decimals ? Number(val || 0).toFixed(decimals) : (val || 0)}{saving ? ' …' : ''}
    </span>
  )
}

/**
 * CardDetailsDrawer
 * Side drawer that displays full card details including image, pricing, grading info, etc.
 */
export default function CardDetailsDrawer({ card, isOpen, onClose, sport, owner, onPriceClick, onEbayClick, onFieldSaved }) {
  if (!isOpen || !card) return null

  const isMapped = card.pricecharting_id || card.sportscardspro_id

  return (
    <>
      {/* Overlay */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.45)',
          zIndex: 999,
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'center',
          padding: '3vh 1rem',
          overflowY: 'auto',
          animation: 'fadeIn 0.2s ease-out'
        }}
      >
        <style>{`
          @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
          @keyframes scaleInModal { from { opacity: 0; transform: scale(0.96) translateY(8px); } to { opacity: 1; transform: none; } }
        `}</style>

        {/* Centered modal */}
        <div
          onClick={e => e.stopPropagation()}
          style={{
            position: 'relative',
            width: 'min(560px, 94vw)',
            maxHeight: '94vh',
            background: 'var(--card)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            zIndex: 1000,
            overflowY: 'auto',
            boxShadow: '0 12px 48px rgba(0,0,0,0.3)',
            margin: 'auto',
            animation: 'scaleInModal 0.2s ease-out'
          }}
        >

        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '1rem',
            borderBottom: '1px solid var(--border)',
            position: 'sticky',
            top: 0,
            background: 'var(--card)',
            zIndex: 10
          }}
        >
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>Card Details</h3>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '1.5rem',
              cursor: 'pointer',
              color: 'var(--text-muted)',
              padding: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '2rem',
              height: '2rem'
            }}
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: '1rem' }}>
          {/* Card Image */}
          <div style={{ marginBottom: '1rem' }}>
            {card.ImageUrl ? (
              <img
                src={card.ImageUrl}
                alt={`${card.Name} ${card.Number}`}
                style={{
                  width: '100%',
                  borderRadius: 'var(--radius)',
                  border: '1px solid var(--border)',
                  maxHeight: '300px',
                  objectFit: 'cover'
                }}
              />
            ) : (
              <div
                style={{
                  width: '100%',
                  height: '200px',
                  background: 'var(--gray-100)',
                  borderRadius: 'var(--radius)',
                  border: '1px dashed var(--border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--text-muted)',
                  fontSize: '0.85rem'
                }}
              >
                No image
              </div>
            )}
          </div>

          {/* Card Info */}
          <div style={{ marginBottom: '1.5rem' }}>
            <div style={{ marginBottom: '0.75rem' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '0.25rem' }}>SET</div>
              <div style={{ fontSize: '0.95rem', fontWeight: 500 }}>{card.Card || 'N/A'}</div>
            </div>

            <div style={{ marginBottom: '0.75rem' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '0.25rem' }}>PLAYER / TITLE</div>
              <div style={{ fontSize: '0.95rem', fontWeight: 500 }}>{card.Name || 'N/A'}</div>
            </div>

            <div style={{ marginBottom: '0.75rem' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '0.25rem' }}>CARD #</div>
              <div style={{ fontSize: '0.95rem', fontFamily: 'monospace' }}>{card.Number || 'N/A'}</div>
            </div>

            <div style={{ marginBottom: '0.75rem' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '0.25rem' }}>YEAR</div>
              <div style={{ fontSize: '0.95rem' }}>{card.Year || 'N/A'}</div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '0.25rem' }}>TYPE</div>
                <div style={{ fontSize: '0.95rem' }}>{card.Type || 'Base'}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '0.25rem' }}>SPORT</div>
                <div style={{ fontSize: '0.95rem' }}>{card.Sport || sport || 'N/A'}</div>
              </div>
            </div>
          </div>

          {/* Financial Info */}
          <div style={{ marginBottom: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.75rem', textTransform: 'uppercase' }}>Financial</div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
              <div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Qty</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>
                  <EditableNumber cardId={card.ID} column="Qty" value={card.Qty ?? 1} owner={owner} onSaved={onFieldSaved} />
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Value</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--green)' }}>
                  ${Number(card.UngradedPrice || 0).toFixed(2)}
                </div>
                {card.price_checked_at && (
                  <div style={{ fontSize: '0.66rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                    updated {new Date(card.price_checked_at).toLocaleDateString()}
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Cost</div>
                <div style={{ fontSize: '1rem', fontWeight: 500 }}>
                  <EditableNumber cardId={card.ID} column="Cost" value={card.Cost ?? 0} owner={owner} onSaved={onFieldSaved} prefix="$" decimals={2} />
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Profit/Loss</div>
                <div
                  style={{
                    fontSize: '1rem',
                    fontWeight: 600,
                    color: (card.UngradedPrice - card.Cost) >= 0 ? 'var(--green)' : 'var(--red)'
                  }}
                >
                  ${(Number(card.UngradedPrice || 0) - Number(card.Cost || 0)).toFixed(2)}
                </div>
              </div>
            </div>
          </div>

          {/* eBay Market (active-listing snapshot) */}
          <div style={{ marginBottom: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.75rem', textTransform: 'uppercase', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>eBay Market</span>
              {card.ebay_checked_at && (
                <span style={{ fontSize: '0.68rem', fontWeight: 500, textTransform: 'none' }}>
                  as of {new Date(card.ebay_checked_at).toLocaleDateString()}
                </span>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
              <div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Avg</div>
                <div style={{ fontSize: '1rem', fontWeight: 600 }}>{card.ebay_avg_price != null ? `$${Number(card.ebay_avg_price).toFixed(2)}` : '—'}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Median</div>
                <div style={{ fontSize: '1rem', fontWeight: 600 }}>{card.ebay_median_price != null ? `$${Number(card.ebay_median_price).toFixed(2)}` : '—'}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Active</div>
                <div style={{ fontSize: '1rem', fontWeight: 600 }}>{card.ebay_active_count != null ? card.ebay_active_count : '—'}</div>
              </div>
            </div>
          </div>

          {/* Trend */}
          <div style={{ marginBottom: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.75rem', textTransform: 'uppercase' }}>Price Trend</div>
            <PriceSparkline cardId={card.ID} sport={sport} />
          </div>

          {/* Recent changes + revert (#2077) */}
          <CardAuditLog cardId={card.ID} owner={owner} onReverted={onFieldSaved} />

          {/* Grading Info */}
          {(card.Grade || card.GradingCompany) && (
            <div style={{ marginBottom: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.75rem', textTransform: 'uppercase' }}>Grading</div>

              <div style={{ marginBottom: '0.75rem' }}>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Company</div>
                <div style={{ fontSize: '0.95rem' }}>{card.GradingCompany || '—'}</div>
              </div>

              <div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Grade</div>
                <div style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--orange)' }}>{card.Grade || '—'}</div>
              </div>
            </div>
          )}

          {/* Special Info */}
          {(card.RookieCard == 1 || Number(card.SerielNumbered) > 0 || Number(card.SerialNumber) > 0) && (
            <div style={{ marginBottom: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.75rem', textTransform: 'uppercase' }}>Special</div>

              {card.RookieCard == 1 && (
                <div style={{ marginBottom: '0.5rem' }}>
                  <span style={{
                    display: 'inline-block',
                    padding: '0.4rem 0.8rem',
                    background: 'rgba(3,194,82,0.15)',
                    color: 'var(--green)',
                    borderRadius: 'var(--radius)',
                    fontSize: '0.8rem',
                    fontWeight: 600
                  }}>
                    🎯 Rookie Card
                  </span>
                </div>
              )}

              {(Number(card.SerielNumbered) > 0 || Number(card.SerialNumber) > 0) && (
                <div>
                  <span style={{
                    display: 'inline-block',
                    padding: '0.4rem 0.8rem',
                    background: 'rgba(13,148,136,0.15)',
                    color: 'var(--purple)',
                    borderRadius: 'var(--radius)',
                    fontSize: '0.8rem',
                    fontWeight: 600
                  }}>
                    # Serial: {card.SerialNumber || '—'} / {card.SerielNumbered || '—'}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Mapping Status */}
          <div style={{ paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.75rem', textTransform: 'uppercase' }}>Mapping Status</div>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.5rem 0.75rem',
                borderRadius: 'var(--radius)',
                background: isMapped ? 'rgba(3,194,82,0.15)' : 'rgba(229,62,62,0.1)',
                color: isMapped ? 'var(--green)' : 'var(--red)',
                fontSize: '0.8rem',
                fontWeight: 600,
                border: `1px solid ${isMapped ? 'rgba(3,194,82,0.3)' : 'rgba(229,62,62,0.3)'}`
              }}
            >
              <span style={{ fontSize: '1rem' }}>{isMapped ? '✓' : '✗'}</span>
              <span>{isMapped ? 'Mapped' : 'Not Mapped'}</span>
            </div>

            {card.pricecharting_id && (
              <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'monospace', wordBreak: 'break-all' }}>
                PC: {card.pricecharting_id}
              </div>
            )}

            {card.sportscardspro_id && (
              <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'monospace', wordBreak: 'break-all' }}>
                SCP: {card.sportscardspro_id}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border)', display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={() => {
                onPriceClick?.(card)
                onClose()
              }}
              style={{
                flex: 1,
                padding: '0.6rem',
                background: 'var(--blue)',
                color: 'white',
                border: 'none',
                borderRadius: 'var(--radius)',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'opacity 0.2s'
              }}
              onMouseEnter={e => e.target.style.opacity = '0.8'}
              onMouseLeave={e => e.target.style.opacity = '1'}
            >
              💰 Price Lookup
            </button>
            <button
              onClick={() => {
                onEbayClick?.(card)
                onClose()
              }}
              style={{
                flex: 1,
                padding: '0.6rem',
                background: 'var(--orange)',
                color: 'white',
                border: 'none',
                borderRadius: 'var(--radius)',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'opacity 0.2s'
              }}
              onMouseEnter={e => e.target.style.opacity = '0.8'}
              onMouseLeave={e => e.target.style.opacity = '1'}
            >
              📦 eBay Push
            </button>
          </div>
        </div>
        </div>
      </div>
    </>
  )
}
