import { useState, useEffect, useCallback } from 'react'
import { API } from '../config/api'

// Mapping assistant (#2076): a focused queue of the owner's unmapped cards so
// they can be price-linked one after another. "Find & Link" hands the card to
// the existing CardPricingModal (via onPick) rather than reinventing search.
export default function MappingAssistantModal({ owner, sport, onPick, onClose }) {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = useCallback(() => {
    setLoading(true); setError(null)
    const params = new URLSearchParams({ owner: owner || '', mapped: 'false', perpage: '200', page: '1' })
    if (sport && sport !== 'All') params.set('sport', sport)
    fetch(`${API.MYCARDS}/individual?${params}`, { cache: 'no-store' })
      .then(r => r.json())
      .then(d => { if (d.error) throw new Error(d.error); setRows(d.rows || []); setLoading(false) })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [owner, sport])
  useEffect(() => { load() }, [load])

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 5000, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '6vh 1rem', overflowY: 'auto' }}>
      <div onClick={e => e.stopPropagation()} style={{ width: 'min(620px, 96vw)', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', boxShadow: '0 12px 48px rgba(0,0,0,0.3)', padding: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>🔗 Mapping Assistant</h3>
          <button className="btn-cancel" onClick={onClose} style={{ padding: '0.2rem 0.6rem', fontSize: '0.8rem', height: 28 }}>✕</button>
        </div>
        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.6rem' }}>
          Cards not yet linked to a price source{sport && sport !== 'All' ? ` in ${sport}` : ''}. Link each to raise your mapping %.
        </div>
        {error && <div className="opp-error">⚠️ {error}</div>}
        {loading ? <div className="opp-loading">⏳ Loading…</div> : rows.length === 0 ? (
          <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--green)', fontSize: '0.9rem' }}>✓ Everything here is mapped.</div>
        ) : (
          <div style={{ maxHeight: '55vh', overflow: 'auto', border: '1px solid var(--border)', borderRadius: 4 }}>
            {rows.map(r => (
              <div key={r.ID} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', padding: '0.4rem 0.6rem', borderBottom: '1px solid var(--border)' }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.Name || '—'}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {[r.Year, r.Card, r.Number && `#${r.Number}`].filter(Boolean).join(' · ')}
                  </div>
                </div>
                <button className="btn-save" onClick={() => onPick?.(r)} style={{ flex: '0 0 auto', fontSize: '0.74rem', padding: '0.25rem 0.6rem', minHeight: 0, height: 28, lineHeight: 1 }}>
                  Find &amp; Link
                </button>
              </div>
            ))}
          </div>
        )}
        <div style={{ marginTop: '0.6rem', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
          {rows.length > 0 && `${rows.length} unmapped card${rows.length === 1 ? '' : 's'} shown (max 200).`}
        </div>
      </div>
    </div>
  )
}
