/**
 * Task 1811: Set-Specific Research Quick-Link Panel
 * Opens a side panel showing all available info for a set.
 */
import { useState, useEffect } from 'react'
import { API } from '../config/api'

export default function ResearchPanel({ sport, setName, onClose }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!setName) return
    setLoading(true)
    setError(null)
    fetch(`${API.BASE}/api/${sport.db}/research-panel/${sport.table}?setname=${encodeURIComponent(setName)}`)
      .then(r => {
        if (!r.ok) {
          return r.text().then(text => {
            try { return JSON.parse(text) } catch { throw new Error(`Server returned ${r.status}: ${text.slice(0, 100)}`) }
          })
        }
        return r.json()
      })
      .then(d => {
        if (d.error) throw new Error(d.error)
        setData(d)
        setLoading(false)
      })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [sport.db, sport.table, setName])

  if (!setName) return null

  return (
    <div className="panel-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ position: 'fixed', top: 0, right: 0, width: '420px', maxWidth: '90vw', height: '100vh', background: 'var(--card)', boxShadow: 'var(--shadow-lg)', zIndex: 1000, overflowY: 'auto', borderLeft: '1px solid var(--border)' }}>
        {/* Header */}
        <div style={{ position: 'sticky', top: 0, background: 'var(--card)', borderBottom: '1px solid var(--border)', padding: '1rem 1.25rem', zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1rem' }}>🔍 Research</h3>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: 'var(--text-muted)', maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{setName}</p>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '1.25rem', cursor: 'pointer', color: 'var(--text-muted)', padding: '0.5rem' }}>✕</button>
        </div>

        {/* Body */}
        <div style={{ padding: '1.25rem' }}>
          {loading && <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>⏳ Loading set data...</div>}
          {error && <div style={{ color: 'var(--orange)', padding: '1rem', background: 'rgba(224,92,75,0.08)', borderRadius: 'var(--radius)' }}>⚠️ {error}</div>}
          {data && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {/* Numbers Section */}
              <Section title="📊 Numbers" data={[
                { label: 'Price Info', value: data.PriceInfo == 1 ? '✅ Yes' : '❌ No' },
                { label: 'Total Cards', value: Number(data.TotalCards || 0).toLocaleString() },
                { label: 'Total Value', value: `$${Number(data.TotalValue || 0).toLocaleString()}` },
                { label: 'Pass/Fail', value: data.PassFail || '(Unset)' },
                { label: 'Memorabilia', value: data.Memorabilia || 0 },
                { label: 'Rookie', value: data.Rookie || 0 },
                { label: 'Autograph', value: data.Autograph || 0 },
                { label: 'Serial', value: data.Serial || 0 },
              ]} />

              {/* Card Type Section */}
              <Section title="🃏 Card Type" data={[
                { label: 'Card Type', value: data.CardType || '(Unset)' },
                { label: 'Status', value: data.CardTypeStatus || '(Unset)' },
                { label: 'Variation', value: data.ParallelInsertVariation || '—' },
                { label: 'Insert Name', value: data.InsertName || '—' },
              ]} />

              {/* Set Type Section */}
              <Section title="📁 Set Type" data={[
                { label: 'Set Type', value: data.SetType || '(Unset)' },
                { label: 'Category', value: data.Category || '(Unset)' },
                { label: 'Status', value: data.SetTypeStatus || '(Unset)' },
              ]} />

              {/* MFG Brand Section */}
              <Section title="🏭 Manufacturer / Brand" data={[
                { label: 'Manufacturer', value: data.Manufacturer || '(Unset)' },
                { label: 'Brand', value: data.Brand || '(Unset)' },
                { label: 'Status', value: data.MFGBrandStatus || '(Unset)' },
              ]} />

              {/* Card List Section */}
              <Section title="📋 Card List" data={[
                { label: 'Card List', value: data.CardList == 1 ? '✅ Yes' : '❌ No' },
              ]} />

              {/* Link */}
              {data.Link && (
                <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
                  <button className="btn-save" style={{ width: '100%' }} onClick={() => window.open(data.Link, '_blank', 'width=1200,height=800')}>
                    🔗 Open External Link
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function Section({ title, data }) {
  return (
    <div style={{ background: 'var(--gray-50)', borderRadius: 'var(--radius)', border: '1px solid var(--border)', overflow: 'hidden' }}>
      <div style={{ padding: '0.6rem 0.85rem', fontWeight: 600, fontSize: '0.8rem', borderBottom: '1px solid var(--border)', background: 'var(--card)' }}>{title}</div>
      <div style={{ padding: '0.5rem 0.85rem' }}>
        {data.map(d => (
          <div key={d.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.35rem 0', borderBottom: '1px solid rgba(0,0,0,0.04)', fontSize: '0.8rem' }}>
            <span style={{ color: 'var(--text-muted)' }}>{d.label}</span>
            <span style={{ fontWeight: 500 }}>{d.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
