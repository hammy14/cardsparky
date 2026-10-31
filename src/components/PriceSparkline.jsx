import { useState, useEffect } from 'react'
import { API } from '../config/api'

export default function PriceSparkline({ cardId }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!cardId) return

    setLoading(true)
    // The price-history series lives in IndCards keyed by card id; the `sport`
    // query param is vestigial (the endpoint ignores it for data but still
    // validates it against a legacy map), so we pass a constant valid key.
    fetch(`${API.MYCARDS}/price-sparkline/${cardId}?sport=baseball`)
      .then(r => r.json())
      .then(d => {
        if (d.error) throw new Error(d.error)
        setData(d)
        setError(null)
      })
      .catch(e => {
        setError(e.message)
        setData(null)
      })
      .finally(() => setLoading(false))
  }, [cardId])

  if (loading) return <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>⏳</span>
  if (error) return <span style={{ fontSize: '0.75rem', color: 'var(--red)' }}>—</span>
  if (!data || data.data.length === 0) return <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>—</span>

  const { data: prices, min, max, current, trend } = data
  const range = max - min || 1
  const normalized = prices.map(p => ((p - min) / range) * 100)

  const trendColor = trend === 'up' ? 'var(--green)' : trend === 'down' ? 'var(--red)' : 'var(--gray-400)'
  const trendIcon = trend === 'up' ? '📈' : trend === 'down' ? '📉' : '➡️'

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
      <svg
        width="60"
        height="20"
        viewBox="0 0 60 20"
        style={{ display: 'block' }}
      >
        <polyline
          points={normalized.map((y, i) => `${(i / (normalized.length - 1 || 1)) * 60},${20 - y * 0.18}`).join(' ')}
          fill="none"
          stroke={trendColor}
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span
        style={{
          fontSize: '0.7rem',
          fontWeight: 600,
          color: trendColor,
          minWidth: '2rem',
          textAlign: 'center'
        }}
        title={`Current: $${current.toFixed(2)} | Min: $${min.toFixed(2)} | Max: $${max.toFixed(2)}`}
      >
        {trendIcon}
      </span>
    </div>
  )
}
