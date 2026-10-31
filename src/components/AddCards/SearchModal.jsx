import { useState, useEffect } from 'react'
import './SearchModal.css'

/**
 * Generic search modal for displaying API search results
 */
export default function SearchModal({
  isOpen,
  onClose,
  title,
  results = [],
  loading = false,
  error = null,
  onSelect,
  renderResult,
}) {
  const [selectedIndex, setSelectedIndex] = useState(0)

  useEffect(() => {
    if (isOpen) {
      setSelectedIndex(0)
    }
  }, [isOpen, results])

  if (!isOpen) return null

  const handleSelect = (result) => {
    onSelect(result)
    onClose()
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      onClose()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex(i => Math.min(i + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex(i => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (results[selectedIndex]) {
        handleSelect(results[selectedIndex])
      }
    }
  }

  return (
    <div className="search-modal-overlay" onClick={onClose} onKeyDown={handleKeyDown}>
      <div className="search-modal" onClick={e => e.stopPropagation()}>
        <div className="search-modal-header">
          <h3>{title}</h3>
          <button className="search-modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="search-modal-content">
          {loading && (
            <div className="search-modal-loading">
              <div className="spinner"></div>
              <p>Searching...</p>
            </div>
          )}

          {error && (
            <div className="search-modal-error">
              <p>❌ {error}</p>
            </div>
          )}

          {!loading && !error && results.length === 0 && (
            <div className="search-modal-empty">
              <p>No results found</p>
            </div>
          )}

          {!loading && !error && results.length > 0 && (
            <div className="search-modal-results">
              {results.map((result, index) => (
                <div
                  key={index}
                  className={`search-result-item ${index === selectedIndex ? 'selected' : ''}`}
                  onClick={() => handleSelect(result)}
                  onMouseEnter={() => setSelectedIndex(index)}
                >
                  {renderResult(result)}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="search-modal-footer">
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {results.length > 0 && `${results.length} result${results.length !== 1 ? 's' : ''} found`}
          </p>
          <button className="btn-cancel" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}
