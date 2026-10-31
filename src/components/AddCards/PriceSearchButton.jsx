import { useState } from 'react'
import CardPriceSearch from '../CardPriceSearch'
import './PriceSearchButton.css'

/**
 * Add Cards "Search Price" trigger — a button + modal shell that wraps the
 * shared CardPriceSearch (mode="apply"). Search/scoring/price logic lives in
 * CardPriceSearch so it stays consistent with the Individual Cards lookup.
 */
export default function PriceSearchButton({
  year, card, name, number, sport, type, owner, onPriceApplied, onLinkOnly,
}) {
  const [isOpen, setIsOpen] = useState(false)
  const canSearch = year && card && name
  // Set names usually already lead with the year (e.g. "2023 Topps Update"),
  // so don't print the year separately on the button label.
  const setHasYear = !!(year && card && String(card).includes(String(year)))
  const paramLabel = [setHasYear ? '' : year, card, name].filter(Boolean).join(' ')

  return (
    <>
      <button
        type="button"
        className="price-search-btn"
        onClick={() => setIsOpen(true)}
        disabled={!canSearch}
        title={!canSearch ? 'Fill in Year, Card, and Name first' : 'Search for card price'}
      >
        💰 Search Price
        {canSearch && (
          <span className="price-search-params">
            {paramLabel}{number && ` #${number}`}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="price-search-modal-overlay" onClick={() => setIsOpen(false)}>
          <div className="price-search-modal" onClick={e => e.stopPropagation()}>
            <div className="price-search-modal-header">
              <h3>💰 Search for Card Price</h3>
              <button className="price-search-close" onClick={() => setIsOpen(false)} type="button">✕</button>
            </div>
            <div className="price-search-modal-content">
              <CardPriceSearch
                mode="apply"
                sport={sport}
                year={year}
                card={card}
                name={name}
                number={number}
                type={type}
                owner={owner}
                onPriceApplied={(price, productId, apiType) => {
                  onPriceApplied?.(price, productId, apiType)
                  setTimeout(() => setIsOpen(false), 600)
                }}
                onLinkOnly={(productId, apiType) => {
                  onLinkOnly?.(productId, apiType)
                  setIsOpen(false)
                }}
                onClose={() => setIsOpen(false)}
              />
            </div>
          </div>
        </div>
      )}
    </>
  )
}
