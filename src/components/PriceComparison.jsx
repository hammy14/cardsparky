import { useState, useEffect } from 'react'
import { API } from '../config/api'

/**
 * Price Comparison Component
 * Displays side-by-side comparison of sportscardpro vs pricecharting vs eBay values
 * Task 1602: eBay Value Comparison Display
 */
export default function PriceComparison({ card, sport, owner }) {
  const [prices, setPrices] = useState({
    sportscardspro: null,
    pricecharting: null,
    ebay: null
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchPrices()
  }, [card])

  async function fetchPrices() {
    setLoading(true)
    setError(null)
    
    try {
      // Fetch eBay price
      const ebayResponse = await fetch(`${API.BASE}/api/mycards/ebay-search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cardId: card.ID,
          cardName: card.Name,
          cardNumber: card.Number,
          year: card.Year,
          sport,
          owner
        })
      })

      let ebayPrice = null
      if (ebayResponse.ok) {
        const ebayData = await ebayResponse.json()
        ebayPrice = ebayData.averagePrice || null
      }

      // Get sportscardspro and pricecharting prices from card data
      const sportscardspro = card.sportscardspro_price || null
      const pricecharting = card.pricecharting_price || null

      setPrices({
        sportscardspro,
        pricecharting,
        ebay: ebayPrice
      })
    } catch (err) {
      console.error('Error fetching prices:', err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function formatPrice(price) {
    if (price === null || price === undefined) return 'N/A'
    return '$' + Number(price).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }

  function getPriceDifference(price1, price2) {
    if (!price1 || !price2) return null
    const diff = price2 - price1
    const percent = ((diff / price1) * 100).toFixed(1)
    return { diff, percent }
  }

  function getPriceColor(price, basePrice) {
    if (!price || !basePrice) return 'var(--text-muted)'
    if (price > basePrice * 1.1) return 'var(--green)' // 10% higher
    if (price < basePrice * 0.9) return 'var(--orange)' // 10% lower
    return 'var(--text)'
  }

  const avgPrice = prices.sportscardspro || prices.pricecharting || prices.ebay || 0

  return (
    <div style={{
      padding: '1rem',
      background: 'var(--gray-50)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius)',
      marginBottom: '1rem'
    }}>
      {/* Header */}
      <div style={{
        fontSize: '0.9rem',
        fontWeight: 600,
        color: 'var(--text)',
        marginBottom: '1rem',
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem'
      }}>
        📊 Price Comparison
      </div>

      {/* Loading State */}
      {loading && (
        <div style={{
          textAlign: 'center',
          color: 'var(--text-muted)',
          fontSize: '0.85rem',
          padding: '1rem'
        }}>
          ⏳ Loading prices...
        </div>
      )}

      {/* Error State */}
      {error && (
        <div style={{
          padding: '0.75rem',
          background: 'rgba(229,62,62,0.1)',
          border: '1px solid rgba(229,62,62,0.3)',
          borderRadius: 'var(--radius)',
          fontSize: '0.8rem',
          color: 'var(--red)',
          marginBottom: '1rem'
        }}>
          ⚠️ {error}
        </div>
      )}

      {/* Price Grid */}
      {!loading && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '0.75rem'
        }}>
          {/* SportsCardsPro */}
          <div style={{
            padding: '0.75rem',
            background: 'var(--card)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            textAlign: 'center'
          }}>
            <div style={{
              fontSize: '0.7rem',
              fontWeight: 600,
              color: 'var(--text-muted)',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              marginBottom: '0.5rem'
            }}>
              SportsCardsPro
            </div>
            <div style={{
              fontSize: '1.2rem',
              fontWeight: 700,
              color: prices.sportscardspro ? 'var(--blue)' : 'var(--text-muted)',
              marginBottom: '0.25rem'
            }}>
              {formatPrice(prices.sportscardspro)}
            </div>
            {prices.sportscardspro && avgPrice && prices.sportscardspro !== avgPrice && (
              <div style={{
                fontSize: '0.7rem',
                color: getPriceColor(prices.sportscardspro, avgPrice)
              }}>
                {prices.sportscardspro > avgPrice ? '↑' : '↓'} {Math.abs(((prices.sportscardspro - avgPrice) / avgPrice * 100).toFixed(0))}%
              </div>
            )}
          </div>

          {/* PriceCharting */}
          <div style={{
            padding: '0.75rem',
            background: 'var(--card)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            textAlign: 'center'
          }}>
            <div style={{
              fontSize: '0.7rem',
              fontWeight: 600,
              color: 'var(--text-muted)',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              marginBottom: '0.5rem'
            }}>
              PriceCharting
            </div>
            <div style={{
              fontSize: '1.2rem',
              fontWeight: 700,
              color: prices.pricecharting ? 'var(--purple)' : 'var(--text-muted)',
              marginBottom: '0.25rem'
            }}>
              {formatPrice(prices.pricecharting)}
            </div>
            {prices.pricecharting && avgPrice && prices.pricecharting !== avgPrice && (
              <div style={{
                fontSize: '0.7rem',
                color: getPriceColor(prices.pricecharting, avgPrice)
              }}>
                {prices.pricecharting > avgPrice ? '↑' : '↓'} {Math.abs(((prices.pricecharting - avgPrice) / avgPrice * 100).toFixed(0))}%
              </div>
            )}
          </div>

          {/* eBay */}
          <div style={{
            padding: '0.75rem',
            background: 'var(--card)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            textAlign: 'center'
          }}>
            <div style={{
              fontSize: '0.7rem',
              fontWeight: 600,
              color: 'var(--text-muted)',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              marginBottom: '0.5rem'
            }}>
              eBay Average
            </div>
            <div style={{
              fontSize: '1.2rem',
              fontWeight: 700,
              color: prices.ebay ? 'var(--orange)' : 'var(--text-muted)',
              marginBottom: '0.25rem'
            }}>
              {formatPrice(prices.ebay)}
            </div>
            {prices.ebay && avgPrice && prices.ebay !== avgPrice && (
              <div style={{
                fontSize: '0.7rem',
                color: getPriceColor(prices.ebay, avgPrice)
              }}>
                {prices.ebay > avgPrice ? '↑' : '↓'} {Math.abs(((prices.ebay - avgPrice) / avgPrice * 100).toFixed(0))}%
              </div>
            )}
          </div>
        </div>
      )}

      {/* Summary */}
      {!loading && (prices.sportscardspro || prices.pricecharting || prices.ebay) && (
        <div style={{
          marginTop: '1rem',
          padding: '0.75rem',
          background: 'rgba(2,113,235,0.06)',
          border: '1px solid rgba(2,113,235,0.2)',
          borderRadius: 'var(--radius)',
          fontSize: '0.8rem'
        }}>
          <div style={{ fontWeight: 600, color: 'var(--blue)', marginBottom: '0.25rem' }}>
            💡 Market Insight
          </div>
          <div style={{ color: 'var(--text-muted)', lineHeight: '1.5' }}>
            {prices.ebay && prices.sportscardspro && (
              <div>
                eBay is {prices.ebay > prices.sportscardspro ? 'higher' : 'lower'} than SportsCardsPro by {Math.abs(((prices.ebay - prices.sportscardspro) / prices.sportscardspro * 100).toFixed(1))}%
              </div>
            )}
            {prices.ebay && prices.pricecharting && (
              <div>
                eBay is {prices.ebay > prices.pricecharting ? 'higher' : 'lower'} than PriceCharting by {Math.abs(((prices.ebay - prices.pricecharting) / prices.pricecharting * 100).toFixed(1))}%
              </div>
            )}
          </div>
        </div>
      )}

      {/* No Data */}
      {!loading && !prices.sportscardspro && !prices.pricecharting && !prices.ebay && (
        <div style={{
          textAlign: 'center',
          color: 'var(--text-muted)',
          fontSize: '0.85rem',
          padding: '1rem'
        }}>
          No price data available for this card
        </div>
      )}
    </div>
  )
}
