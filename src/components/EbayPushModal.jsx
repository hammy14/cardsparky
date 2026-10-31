import { useState } from 'react'
import { API } from '../config/api'

export default function EbayPushModal({ card, owner, onClose, onPush }) {
  const [listingPrice, setListingPrice] = useState(card?.UngradedPrice || '')
  const [condition, setCondition] = useState('Used - Good')
  const [quantity, setQuantity] = useState(1)
  const [description, setDescription] = useState('')
  const [pushing, setPushing] = useState(false)
  const [error, setError] = useState(null)
  const [errorCode, setErrorCode] = useState(null)
  const [result, setResult] = useState(null) // { listingId, offerId } on success

  const conditions = [
    'New',
    'Like New',
    'Very Good',
    'Good',
    'Used - Good',
    'Used - Fair',
    'Used - Poor'
  ]

  async function handlePush() {
    if (!listingPrice || listingPrice <= 0) {
      setError('Listing price must be greater than 0')
      return
    }

    setPushing(true)
    setError(null)
    setErrorCode(null)

    try {
      const response = await fetch(`${API.BASE}/api/mycards/push-to-ebay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cardId: card.ID,
          listingPrice: parseFloat(listingPrice),
          condition,
          quantity: parseInt(quantity),
          description,
          owner
        })
      })

      const data = await response.json()

      if (!response.ok) {
        setErrorCode(data.code || null)
        throw new Error(data.error || 'Failed to push to eBay')
      }

      // Real success: the card is now a live eBay listing.
      setResult(data.ebay || {})
      onPush?.(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setPushing(false)
    }
  }

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 2000
    }} onClick={onClose}>
      <div style={{
        background: 'var(--card)',
        borderRadius: 'var(--radius)',
        border: '1px solid var(--border)',
        padding: '2rem',
        maxWidth: '600px',
        width: '95%',
        maxHeight: '90vh',
        overflowY: 'auto',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
      }} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 600, color: 'var(--text)' }}>
            📦 Push to eBay
          </h3>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '1.5rem',
              cursor: 'pointer',
              color: 'var(--text-muted)',
              padding: 0,
              width: '2rem',
              height: '2rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            ✕
          </button>
        </div>

        {/* Card Info */}
        <div style={{
          padding: '1rem',
          background: 'rgba(2,113,235,0.06)',
          border: '1px solid rgba(2,113,235,0.2)',
          borderRadius: 'var(--radius)',
          marginBottom: '1.5rem'
        }}>
          <div style={{ fontWeight: 600, color: 'var(--text)', marginBottom: '0.5rem' }}>
            {card?.Name} {card?.Number && `#${card.Number}`}
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Current Value: <span style={{ fontWeight: 600, color: 'var(--text)' }}>${card?.UngradedPrice?.toFixed(2) || '0.00'}</span>
          </div>
        </div>

        {/* Form */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
          {/* Listing Price */}
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
              Listing Price *
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={listingPrice}
              onChange={e => setListingPrice(e.target.value)}
              placeholder="Enter listing price"
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius)',
                fontSize: '0.9rem',
                background: 'var(--card)',
                color: 'var(--text)',
                boxSizing: 'border-box'
              }}
            />
          </div>

          {/* Condition */}
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
              Condition
            </label>
            <select
              value={condition}
              onChange={e => setCondition(e.target.value)}
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius)',
                fontSize: '0.9rem',
                background: 'var(--card)',
                color: 'var(--text)',
                boxSizing: 'border-box'
              }}
            >
              {conditions.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Quantity */}
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
              Quantity
            </label>
            <input
              type="number"
              min="1"
              value={quantity}
              onChange={e => setQuantity(e.target.value)}
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius)',
                fontSize: '0.9rem',
                background: 'var(--card)',
                color: 'var(--text)',
                boxSizing: 'border-box'
              }}
            />
          </div>

          {/* Description */}
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
              Description (Optional)
            </label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Add any additional details about the card..."
              rows={4}
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius)',
                fontSize: '0.9rem',
                background: 'var(--card)',
                color: 'var(--text)',
                boxSizing: 'border-box',
                fontFamily: 'inherit',
                resize: 'vertical'
              }}
            />
          </div>
        </div>

        {/* Preview */}
        <div style={{
          padding: '1rem',
          background: 'rgba(255,152,0,0.06)',
          border: '1px solid rgba(255,152,0,0.2)',
          borderRadius: 'var(--radius)',
          marginBottom: '1.5rem'
        }}>
          <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text)', marginBottom: '0.5rem' }}>
            📋 Listing Preview
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: '1.6' }}>
            <div><strong>Title:</strong> {card?.Name} {card?.Number && `#${card.Number}`}</div>
            <div><strong>Price:</strong> ${listingPrice || '0.00'}</div>
            <div><strong>Condition:</strong> {condition}</div>
            <div><strong>Quantity:</strong> {quantity}</div>
            {description && <div><strong>Description:</strong> {description}</div>}
          </div>
        </div>

        {/* Error Message (with actionable guidance for known error codes) */}
        {error && (
          <div style={{
            padding: '0.75rem',
            background: 'rgba(229,62,62,0.1)',
            border: '1px solid rgba(229,62,62,0.3)',
            borderRadius: 'var(--radius)',
            fontSize: '0.85rem',
            color: 'var(--red)',
            marginBottom: '1rem'
          }}>
            ⚠️ {error}
            {errorCode === 'EBAY_NOT_CONNECTED' && (
              <div style={{ marginTop: '0.5rem' }}>
                Go to the <strong>eBay Manager</strong> tab and click <strong>Connect eBay</strong> first.
              </div>
            )}
            {errorCode === 'EBAY_SELLER_NOT_READY' && (
              <div style={{ marginTop: '0.5rem' }}>
                Set up your shipping, payment, and return policies plus a ship-from location
                in eBay Seller Hub (Account → Business Policies), then try again.
              </div>
            )}
            {errorCode === 'EBAY_IMAGE_REQUIRED' && (
              <div style={{ marginTop: '0.5rem' }}>
                Add a public image URL to this card first — eBay requires at least one image to list an item.
              </div>
            )}
          </div>
        )}

        {/* Success Message — the card is now a live eBay listing */}
        {result && (
          <div style={{
            padding: '0.75rem',
            background: 'rgba(3,194,82,0.1)',
            border: '1px solid rgba(3,194,82,0.3)',
            borderRadius: 'var(--radius)',
            fontSize: '0.85rem',
            color: 'var(--green)',
            marginBottom: '1rem'
          }}>
            ✓ Listing published to eBay!
            {result.listingId && (
              <div style={{ marginTop: '0.5rem' }}>
                <a
                  href={`https://www.ebay.com/itm/${result.listingId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: 'var(--blue)', fontWeight: 600 }}
                >
                  View your listing on eBay (#{result.listingId}) →
                </a>
              </div>
            )}
          </div>
        )}

        {/* Buttons */}
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          {!result && (
            <button
              onClick={handlePush}
              disabled={pushing}
              style={{
                flex: 1,
                padding: '0.75rem',
                background: 'var(--blue)',
                color: 'white',
                border: 'none',
                borderRadius: 'var(--radius)',
                fontSize: '0.9rem',
                fontWeight: 600,
                cursor: pushing ? 'not-allowed' : 'pointer',
                transition: 'opacity 0.2s',
                opacity: pushing ? 0.6 : 1
              }}
              onMouseEnter={e => !pushing && (e.target.style.opacity = '0.8')}
              onMouseLeave={e => !pushing && (e.target.style.opacity = '1')}
            >
              {pushing ? '⏳ Publishing…' : '📦 Publish to eBay'}
            </button>
          )}
          <button
            onClick={onClose}
            disabled={pushing}
            style={{
              flex: 1,
              padding: '0.75rem',
              background: result ? 'var(--blue)' : 'var(--gray-200)',
              color: result ? 'white' : 'var(--text)',
              border: 'none',
              borderRadius: 'var(--radius)',
              fontSize: '0.9rem',
              fontWeight: 600,
              cursor: pushing ? 'not-allowed' : 'pointer',
              transition: 'opacity 0.2s'
            }}
            onMouseEnter={e => !pushing && (e.target.style.opacity = '0.8')}
            onMouseLeave={e => !pushing && (e.target.style.opacity = '1')}
          >
            {result ? 'Done' : 'Cancel'}
          </button>
        </div>

        {/* Notice */}
        <div style={{
          marginTop: '1rem',
          padding: '0.75rem',
          background: 'rgba(2,113,235,0.06)',
          border: '1px solid rgba(2,113,235,0.2)',
          borderRadius: 'var(--radius)',
          fontSize: '0.75rem',
          color: 'var(--text-muted)',
          textAlign: 'center'
        }}>
          💡 This publishes a fixed-price listing to your connected eBay seller account using your existing eBay business policies.
        </div>
      </div>
    </div>
  )
}
