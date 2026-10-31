import { useState } from 'react'

/**
 * CardPreview Component
 * Displays card image and price information in a compact horizontal layout
 * Price button, eBay button, and image side-by-side
 * Includes mapping status pill below
 */
export default function CardPreview({ card, onPriceClick, onEbayClick }) {
  const [imageError, setImageError] = useState(false)

  // Determine mapping status
  const isMapped = card.pricecharting_id || card.sportscardspro_id
  const mappingColor = isMapped ? 'var(--green)' : 'var(--orange)'
  const mappingBg = isMapped ? 'rgba(16,185,129,0.15)' : 'rgba(224,92,75,0.15)'
  const mappingIcon = isMapped ? '✓' : '✗'

  return (
    <div className="card-preview" style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
      {/* Top Row: Buttons and Image */}
      <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'flex-start' }}>
        {/* Price Button */}
        <button
          onClick={() => onPriceClick(card)}
          title="Look up price"
          style={{
            background: 'none',
            color: 'var(--text)',
            border: 'none',
            borderRadius: '4px',
            padding: '0.2rem',
            fontSize: '1.5rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minWidth: '2rem',
            minHeight: '2rem',
            flexShrink: 0
          }}
        >
          💰
        </button>

        {/* eBay Button */}
        <button
          onClick={() => onEbayClick(card)}
          title="Push to eBay"
          style={{
            background: 'none',
            color: 'var(--text)',
            border: 'none',
            borderRadius: '4px',
            padding: '0.2rem',
            fontSize: '1.5rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minWidth: '2rem',
            minHeight: '2rem',
            flexShrink: 0
          }}
        >
          📦
        </button>

        {/* Card Image */}
        <div style={{ flex: 1, minWidth: 0 }}>
          {card.ImageUrl && !imageError ? (
            <img
              src={card.ImageUrl}
              alt={`${card.Name} ${card.Number}`}
              onError={() => setImageError(true)}
              style={{
                width: '100%',
                height: '60px',
                objectFit: 'cover',
                borderRadius: '4px',
                border: '1px solid var(--border)'
              }}
            />
          ) : (
            <div
              style={{
                width: '100%',
                height: '60px',
                background: 'var(--gray-100)',
                borderRadius: '4px',
                border: '1px dashed var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.65rem',
                color: 'var(--text-muted)'
              }}
            >
              No image
            </div>
          )}
        </div>
      </div>

      {/* Mapping Status Pill */}
      <div
        className="mapping-pill"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.3rem',
          padding: '0.25rem 0.5rem',
          borderRadius: '8px',
          background: mappingBg,
          color: mappingColor,
          fontSize: '0.65rem',
          fontWeight: 600,
          cursor: 'pointer',
          border: `1px solid ${mappingColor}`,
          transition: 'all 0.2s ease',
          width: 'fit-content'
        }}
        onClick={() => onPriceClick(card)}
        title="Click to map price"
      >
        <span style={{ fontSize: '0.8rem' }}>{mappingIcon}</span>
        <span>Map</span>
      </div>
    </div>
  )
}
