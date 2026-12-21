import { useState, useEffect, useCallback } from 'react'
import { API } from '../../../config/api'
import { fcur, fnum } from './formatters'

function healthColor(score) {
  if (score >= 80) return 'var(--green)'
  if (score >= 50) return 'var(--orange)'
  return 'var(--red)'
}

function Bar({ label, pct }) {
  return (
    <div style={{ marginBottom: '0.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>
        <span>{label}</span><span>{pct}%</span>
      </div>
      <div style={{ height: 6, background: 'var(--gray-200)', borderRadius: 3, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: healthColor(pct), transition: 'width 0.4s' }} />
      </div>
    </div>
  )
}

export default function CollectionInsights({ owner, onSelectSport }) {
  const [data, setData] = useState(null)
  const [open, setOpen] = useState(true)
  const [error, setError] = useState(null)

  const load = useCallback(() => {
    if (!owner) return
    setError(null)
    fetch(`${API.MYCARDS}/insights?owner=${encodeURIComponent(owner)}`)
      .then(r => r.json())
      .then(d => { if (d.error) throw new Error(d.error); setData(d) })
      .catch(e => setError(e.message))
  }, [owner])

  useEffect(() => { load() }, [load])

  // Inline error state with retry instead of silently rendering nothing (#2047).
  if (error) {
    return (
      <div className="opp-section" style={{ marginBottom: '1.5rem' }} aria-label="Collection insights">
        <div className="opp-header"><h3>📊 Collection Insights</h3></div>
        <div style={{ padding: '1rem 1.5rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          ⚠ Couldn't load insights: {error}.{' '}
          <button onClick={load} style={{ background: 'none', border: 'none', color: 'var(--blue)', cursor: 'pointer', padding: 0, textDecoration: 'underline' }}>Retry</button>
        </div>
      </div>
    )
  }
  if (!data) return null

  // `topValue` = highest-value cards (renamed from topMovers, #2048). Fall back
  // to the old field name for safety if an older server response is cached.
  const { healthScore, coverage, totals } = data
  const topValue = data.topValue ?? []
  const movers = data.topMovers ?? [] // genuine price movers from history (#2064)

  return (
    <div className="opp-section" style={{ marginBottom: '1.5rem' }} aria-label="Collection insights">
      <div className="opp-header" style={{ cursor: 'pointer' }} onClick={() => setOpen(o => !o)} role="button" tabIndex={0}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(o => !o) } }}>
        <h3>📊 Collection Insights</h3>
        <span style={{ color: 'var(--text-muted)' }}>{open ? '▲' : '▼'}</span>
      </div>
      {open && (<>
        <div style={{ padding: '1rem 1.5rem', display: 'grid', gridTemplateColumns: 'auto 1fr 1.2fr', gap: '1.5rem', alignItems: 'start' }}>
          {/* Health score */}
          <div style={{ textAlign: 'center', minWidth: 120 }}>
            <div style={{ fontSize: '2.5rem', fontWeight: 700, color: healthColor(healthScore), lineHeight: 1 }}>{healthScore}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Health Score</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>{fnum(totals.total)} cards · {fcur(totals.value)}</div>
          </div>
          {/* Coverage bars */}
          <div>
            <Bar label="Price mapped" pct={coverage.mappedPct} />
            <Bar label="Has value" pct={coverage.pricedPct} />
            <Bar label="Has cost" pct={coverage.costedPct} />
            {coverage.needsPrice > 0 && (
              <div style={{ marginTop: '0.5rem', fontSize: '0.78rem', color: 'var(--orange)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                ⚠ {fnum(coverage.needsPrice)} card{coverage.needsPrice === 1 ? '' : 's'} need a price
              </div>
            )}
          </div>
          {/* Top value cards */}
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.5rem' }}>🏆 Top Value Cards</div>
            {topValue.slice(0, 5).map(c => (
              <div key={c.ID} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', padding: '0.2rem 0', borderBottom: '1px solid var(--border)' }}>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 220 }} title={`${c.Name} — ${c.Card}`}>
                  {onSelectSport
                    ? <a role="button" tabIndex={0} onClick={() => onSelectSport(c.Sport)} onKeyDown={e => { if (e.key === 'Enter') onSelectSport(c.Sport) }} style={{ color: 'var(--blue)', cursor: 'pointer' }}>{c.Name}</a>
                    : c.Name} <span style={{ color: 'var(--text-muted)' }}>· {c.Card}</span>
                </span>
                <span style={{ color: 'var(--green)', fontWeight: 600 }}>{fcur(c.UngradedPrice)}</span>
              </div>
            ))}
          </div>
        </div>
        {movers.length > 0 && (
          <div style={{ padding: '0 1.5rem 1rem' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.5rem' }}>📈 Recent Movers</div>
            {movers.map(c => {
              const up = Number(c.delta) >= 0
              return (
                <div key={c.ID} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', padding: '0.2rem 0', borderBottom: '1px solid var(--border)' }}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 260 }} title={`${c.Name} — ${c.Card}`}>
                    {c.Name} <span style={{ color: 'var(--text-muted)' }}>· {c.Card}</span>
                  </span>
                  <span style={{ color: up ? 'var(--green)' : 'var(--red)', fontWeight: 600 }} title={`${fcur(c.previous)} → ${fcur(c.current)}`}>
                    {up ? '▲' : '▼'} {fcur(Math.abs(Number(c.delta)))}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </>)}
    </div>
  )
}
