/**
 * Duplicate Warning Modal Component
 * Task 1769: Displays warning when duplicate cards are detected
 * Allows user to proceed or cancel the submission
 */

import './DuplicateWarningModal.css';

export default function DuplicateWarningModal({
  isOpen,
  duplicates = [],
  onConfirm,
  onCancel,
  isLoading = false,
}) {
  if (!isOpen) return null;

  const exactMatches = duplicates.filter(d => d.isExactMatch);
  const similarCards = duplicates.filter(d => !d.isExactMatch && d.isSimilar);

  return (
    <div className="duplicate-modal-overlay" onClick={onCancel}>
      <div className="duplicate-modal" onClick={e => e.stopPropagation()}>
        <div className="duplicate-modal-header">
          <h3>⚠️ Possible Duplicate Card</h3>
          <button
            className="duplicate-modal-close"
            onClick={onCancel}
            type="button"
          >
            ✕
          </button>
        </div>

        <div className="duplicate-modal-content">
          {exactMatches.length > 0 && (
            <div className="duplicate-section">
              <div className="duplicate-section-title">Exact Match Found:</div>
              {exactMatches.map((card, idx) => (
                <div key={idx} className="duplicate-card-item exact-match">
                  <span className="duplicate-card-name">{card.Name}</span>
                  <span className="duplicate-card-meta">
                    {card.Sport} • {card.Year} • {card.Card}
                    {card.Number && ` #${card.Number}`}
                  </span>
                  <span className="duplicate-warning-badge">100% Match</span>
                </div>
              ))}
              <div className="duplicate-warning-text">
                You already have this exact card in your collection. Adding it again will create a duplicate entry.
              </div>
            </div>
          )}

          {similarCards.length > 0 && (
            <div className="duplicate-section">
              <div className="duplicate-section-title">Similar Card{similarCards.length > 1 ? 's' : ''} Found:</div>
              {similarCards.slice(0, 3).map((card, idx) => (
                <div key={idx} className="duplicate-card-item similar-match">
                  <span className="duplicate-card-name">{card.Name}</span>
                  <span className="duplicate-card-meta">
                    {card.Sport} • {card.Year} • {card.Card}
                    {card.Number && ` #${card.Number}`}
                  </span>
                  <span className="duplicate-warning-badge" style={{ opacity: 0.7 }}>
                    {card.matchScore}% Similar
                  </span>
                </div>
              ))}
              {similarCards.length > 3 && (
                <div className="duplicate-more-text">
                  +{similarCards.length - 3} more similar card{similarCards.length - 3 > 1 ? 's' : ''}
                </div>
              )}
              <div className="duplicate-warning-text">
                This might be a variant or similar card. Check carefully before proceeding.
              </div>
            </div>
          )}

          <div className="duplicate-action-section">
            <div className="duplicate-section-title">What would you like to do?</div>
            <p className="duplicate-info-text">
              You can proceed with adding this card if you believe it's different (e.g., different grading, variant, or copy of an existing card).
            </p>
          </div>
        </div>

        <div className="duplicate-modal-footer">
          <button
            onClick={onCancel}
            className="duplicate-btn duplicate-btn-cancel"
            type="button"
          >
            ← Back to Edit
          </button>
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className="duplicate-btn duplicate-btn-confirm"
            type="button"
          >
            {isLoading ? '⏳ Adding...' : '✓ Add Anyway'}
          </button>
        </div>
      </div>
    </div>
  );
}
