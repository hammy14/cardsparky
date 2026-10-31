import { useEffect, useState } from 'react'

/**
 * Post-Price-Apply Confirmation Modal
 * Displayed after user clicks "Apply Loose Price"
 * Allows user to either create card immediately or continue editing
 * Supports creating multiple identical cards via Qty field
 */
export default function PostPriceModal({
  isOpen,
  form,
  onCreateCard,
  onContinueEditing,
  isSubmitting,
}) {
  const [qty, setQty] = useState(1)

  // Reset qty when modal opens
  useEffect(() => {
    if (isOpen) {
      setQty(1)
    }
  }, [isOpen])

  // Close on Escape key
  useEffect(() => {
    function handleEscape(e) {
      if (e.key === 'Escape' && isOpen) {
        onContinueEditing?.()
      }
    }
    if (isOpen) {
      document.addEventListener('keydown', handleEscape)
      // Scroll to top when modal opens
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return () => document.removeEventListener('keydown', handleEscape)
    }
  }, [isOpen, onContinueEditing])

  if (!isOpen) return null

  return (
    <div
      className="post-price-modal-overlay"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        paddingTop: '3rem',
        zIndex: 1000,
      }}
      onClick={onContinueEditing}
    >
      <div
        className="post-price-modal"
        style={{
          background: 'var(--card)',
          borderRadius: 'var(--radius)',
          boxShadow: 'var(--shadow-lg)',
          padding: '1.5rem',
          maxWidth: '420px',
          width: '90%',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '1rem',
          }}
        >
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600 }}>
            ✓ Price Applied Successfully
          </h3>
          <button
            onClick={onContinueEditing}
            type="button"
            style={{
              background: 'none',
              border: 'none',
              fontSize: '1.2rem',
              cursor: 'pointer',
              color: 'var(--text-muted)',
              padding: '0',
              width: '24px',
              height: '24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            title="Close"
          >
            ✕
          </button>
        </div>

        {/* Card Summary */}
        <div
          style={{
            background: 'rgba(0, 0, 0, 0.02)',
            border: '1px solid var(--border)',
            borderRadius: '4px',
            padding: '1rem',
            marginBottom: '1rem',
            fontSize: '0.9rem',
          }}
        >
          <div style={{ marginBottom: '0.75rem' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.25rem' }}>
              Card Summary
            </div>
            <div style={{ fontWeight: 500 }}>
              {form.Name} — {form.Card}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                Year
              </div>
              <div style={{ fontWeight: 500 }}>{form.Year}</div>
            </div>
            {form.Number && (
              <div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                  #
                </div>
                <div style={{ fontWeight: 500 }}>{form.Number}</div>
              </div>
            )}
            <div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                Value
              </div>
              <div style={{ fontWeight: 500, color: 'var(--green)' }}>
                ${Number(form.UngradedPrice ?? 0).toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
            </div>
            {form.Qty && (
              <div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                  Qty
                </div>
                <div style={{ fontWeight: 500 }}>{form.Qty}</div>
              </div>
            )}
          </div>

          {/* Price Mapping Info */}
          {(form.sportscardspro_id || form.pricecharting_id) && (
            <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid rgba(0,0,0,0.1)' }}>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                Price Mapping
              </div>
              {form.sportscardspro_id && (
                <div style={{ fontSize: '0.75rem', color: 'var(--green)', fontFamily: 'monospace', marginBottom: '0.25rem' }}>
                  SCP: {form.sportscardspro_id.substring(0, 16)}...
                </div>
              )}
              {form.pricecharting_id && (
                <div style={{ fontSize: '0.75rem', color: 'var(--green)', fontFamily: 'monospace' }}>
                  PC: {form.pricecharting_id.substring(0, 16)}...
                </div>
              )}
            </div>
          )}
        </div>

        {/* Message */}
        <div style={{ marginBottom: '1.5rem' }}>
          <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem', color: 'var(--text)' }}>
            What would you like to do?
          </p>
          <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            You can create the card now with current information, or continue editing to add more details.
          </p>
        </div>

        {/* Quantity Input */}
        <div style={{ marginBottom: '1.5rem' }}>
          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text)' }}>
            Number of Cards to Create
          </label>
          <input
            type="number"
            min="1"
            max="100"
            value={qty}
            onChange={(e) => setQty(Math.max(1, parseInt(e.target.value) || 1))}
            disabled={isSubmitting}
            style={{
              width: '100%',
              padding: '0.5rem 0.75rem',
              fontSize: '0.9rem',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              background: 'var(--input-bg, white)',
              color: 'var(--text)',
              boxSizing: 'border-box',
              opacity: isSubmitting ? 0.6 : 1,
              cursor: isSubmitting ? 'not-allowed' : 'text',
            }}
            title="Enter the number of identical cards to create (1-100)"
          />
          {qty > 1 && (
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
              Will create {qty} identical card{qty > 1 ? 's' : ''}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '0.75rem',
          }}
        >
          <button
            onClick={onContinueEditing}
            type="button"
            disabled={isSubmitting}
            style={{
              padding: '0.75rem 1rem',
              fontSize: '0.9rem',
              fontWeight: 600,
              background: 'var(--gray-100)',
              color: 'var(--text)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s',
              opacity: isSubmitting ? 0.6 : 1,
            }}
            onMouseEnter={(e) => {
              if (!isSubmitting) e.target.style.background = 'var(--gray-200)'
            }}
            onMouseLeave={(e) => {
              e.target.style.background = 'var(--gray-100)'
            }}
            title="Close modal and continue editing the form"
          >
            ✏️ Continue Editing
          </button>

          <button
            onClick={() => onCreateCard(qty)}
            type="button"
            disabled={isSubmitting}
            style={{
              padding: '0.75rem 1rem',
              fontSize: '0.9rem',
              fontWeight: 600,
              background: 'var(--green)',
              color: 'white',
              border: 'none',
              borderRadius: 'var(--radius)',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s',
              opacity: isSubmitting ? 0.6 : 1,
            }}
            onMouseEnter={(e) => {
              if (!isSubmitting) e.target.style.background = 'var(--green-dark)'
            }}
            onMouseLeave={(e) => {
              e.target.style.background = 'var(--green)'
            }}
            title={qty > 1 ? `Create ${qty} identical cards with current information` : 'Create card with current information'}
          >
            {isSubmitting ? '⏳ Creating...' : `✓ Create ${qty > 1 ? `${qty} Cards` : 'Card'} Now`}
          </button>
        </div>

        {/* Keyboard Hint */}
        <div
          style={{
            marginTop: '0.75rem',
            fontSize: '0.75rem',
            color: 'var(--text-muted)',
            textAlign: 'center',
          }}
        >
          Press <kbd style={{ padding: '0.1rem 0.3rem', background: 'var(--gray-100)', borderRadius: '2px' }}>Esc</kbd> to continue editing
        </div>
      </div>
    </div>
  )
}
