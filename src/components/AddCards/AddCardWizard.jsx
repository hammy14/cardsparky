import { useState, useEffect, useRef } from 'react'
import { API } from '../../config/api'
import { ALL_SPORTS } from '../../constants/cardFields'

// Guided Add-Card wizard (#2070): Sport -> Set (autocompleted from the sport's
// catalog) -> Card details -> Add. Reduces mis-entry by autofilling Year/Brand
// from the chosen set. Product-ID pre-mapping is left to the per-card Find &
// Link flow after the card is created.
const SPORTS = [...ALL_SPORTS].sort()
const TYPES = ['', 'Base', 'Insert', 'Parallel']

export default function AddCardWizard({ owner, onClose, onAdded }) {
  const [step, setStep] = useState(1)
  const [sport, setSport] = useState('')
  const [setQuery, setSetQuery] = useState('')
  const [suggests, setSuggests] = useState([])
  const [showSug, setShowSug] = useState(false)
  const [card, setCard] = useState({ Card: '', Year: '', Name: '', Number: '', Type: '', Qty: '1', Cost: '', UngradedPrice: '', RookieCard: false, GradingCompany: '', Grade: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const debRef = useRef(null)

  // Debounced catalog set-name autocomplete.
  useEffect(() => {
    if (step !== 2 || !sport) return
    clearTimeout(debRef.current)
    debRef.current = setTimeout(() => {
      const p = new URLSearchParams({ sport, q: setQuery })
      fetch(`${API.MYCARDS}/set-suggest?${p}`, { cache: 'no-store' })
        .then(r => r.json()).then(d => setSuggests(Array.isArray(d) ? d : [])).catch(() => setSuggests([]))
    }, 300)
    return () => clearTimeout(debRef.current)
  }, [setQuery, sport, step])

  const set = (k, v) => setCard(c => ({ ...c, [k]: v }))

  function pickSet(s) {
    setCard(c => ({ ...c, Card: s.SetName, Year: s.Year || c.Year }))
    setSetQuery(s.SetName)
    setShowSug(false)
  }

  async function submit() {
    if (!card.Name.trim()) { setError('Player / card name is required.'); return }
    if (!card.Card.trim()) { setError('Set is required.'); return }
    setSaving(true); setError(null)
    try {
      const res = await fetch(`${API.MYCARDS}/add`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          owner, Sport: sport, Year: card.Year || '0', Card: card.Card, Name: card.Name,
          Number: card.Number, Type: card.Type, Qty: card.Qty, Cost: card.Cost,
          UngradedPrice: card.UngradedPrice, RookieCard: card.RookieCard ? 1 : 0,
          GradingCompany: card.GradingCompany, Grade: card.Grade,
        }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error || 'Add failed')
      onAdded?.(d.id)
      onClose?.()
    } catch (e) { setError(e.message) } finally { setSaving(false) }
  }

  const inp = { width: '100%', padding: '0.4rem 0.5rem', border: '1px solid var(--gray-400)', borderRadius: 4, fontSize: '0.85rem', background: 'var(--card)', color: 'var(--text)' }
  const lbl = { display: 'block', fontSize: '0.72rem', fontWeight: 700, color: 'var(--gray-600)', marginBottom: '0.2rem' }

  return (
    <div onClick={() => !saving && onClose?.()} style={{ position: 'fixed', inset: 0, zIndex: 5000, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '6vh 1rem', overflowY: 'auto' }}>
      <div onClick={e => e.stopPropagation()} style={{ width: 'min(520px, 96vw)', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', boxShadow: '0 12px 48px rgba(0,0,0,0.3)', padding: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>🪄 Add Card — Step {step} of 3</h3>
          <button className="btn-cancel" onClick={onClose} disabled={saving} style={{ padding: '0.2rem 0.6rem', fontSize: '0.8rem', height: 28 }}>✕</button>
        </div>
        {/* progress dots */}
        <div style={{ display: 'flex', gap: 4, marginBottom: '1rem' }}>
          {[1, 2, 3].map(n => <div key={n} style={{ flex: 1, height: 4, borderRadius: 2, background: n <= step ? 'var(--blue)' : 'var(--gray-200)' }} />)}
        </div>

        {step === 1 && (
          <div>
            <label style={lbl}>Sport</label>
            <select style={inp} value={sport} onChange={e => setSport(e.target.value)} autoFocus>
              <option value="">Select a sport…</option>
              {SPORTS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>Pick the sport, then we'll autocomplete the set from the catalog.</div>
          </div>
        )}

        {step === 2 && (
          <div style={{ position: 'relative' }}>
            <label style={lbl}>Set (type to search the {sport} catalog)</label>
            <input style={inp} value={setQuery} autoFocus
              onChange={e => { setSetQuery(e.target.value); set('Card', e.target.value); setShowSug(true) }}
              onFocus={() => setShowSug(true)}
              placeholder="e.g. 2023 Topps Chrome" />
            {showSug && suggests.length > 0 && (
              <div style={{ position: 'absolute', left: 0, right: 0, top: '100%', zIndex: 10, background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 4, maxHeight: 220, overflow: 'auto', boxShadow: 'var(--shadow-lg)' }}>
                {suggests.map((s, i) => (
                  <div key={i} onClick={() => pickSet(s)} style={{ padding: '0.35rem 0.5rem', cursor: 'pointer', fontSize: '0.82rem', borderBottom: '1px solid var(--border)' }}>
                    {s.SetName} {s.Year && <span style={{ color: 'var(--text-muted)' }}>· {s.Year}</span>} {s.Brand && <span style={{ color: 'var(--text-muted)' }}>· {s.Brand}</span>}
                  </div>
                ))}
              </div>
            )}
            <div style={{ display: 'flex', gap: '0.6rem', marginTop: '0.6rem' }}>
              <div style={{ flex: 1 }}>
                <label style={lbl}>Year</label>
                <input style={inp} value={card.Year} onChange={e => set('Year', e.target.value)} placeholder="2023" />
              </div>
            </div>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>No match? Just type the set name — it'll still be added.</div>
          </div>
        )}

        {step === 3 && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={lbl}>Player / Card name *</label>
              <input style={inp} value={card.Name} onChange={e => set('Name', e.target.value)} autoFocus placeholder="e.g. Shohei Ohtani" />
            </div>
            <div><label style={lbl}>Card #</label><input style={inp} value={card.Number} onChange={e => set('Number', e.target.value)} /></div>
            <div><label style={lbl}>Type</label><select style={inp} value={card.Type} onChange={e => set('Type', e.target.value)}>{TYPES.map(t => <option key={t} value={t}>{t || '(none)'}</option>)}</select></div>
            <div><label style={lbl}>Qty</label><input style={inp} type="number" min="1" value={card.Qty} onChange={e => set('Qty', e.target.value)} /></div>
            <div><label style={lbl}>Cost ($)</label><input style={inp} type="number" step="0.01" value={card.Cost} onChange={e => set('Cost', e.target.value)} /></div>
            <div><label style={lbl}>Grading Co.</label><input style={inp} value={card.GradingCompany} onChange={e => set('GradingCompany', e.target.value)} placeholder="PSA / BGS / —" /></div>
            <div><label style={lbl}>Grade</label><input style={inp} value={card.Grade} onChange={e => set('Grade', e.target.value)} placeholder="10 / Raw" /></div>
            <label style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem' }}>
              <input type="checkbox" checked={card.RookieCard} onChange={e => set('RookieCard', e.target.checked)} /> Rookie card
            </label>
            <div style={{ gridColumn: '1 / -1', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
              {sport} · {card.Card || '(no set)'}{card.Year ? ` · ${card.Year}` : ''}. Link a price source after adding from Individual Cards.
            </div>
          </div>
        )}

        {error && <div className="opp-error" style={{ marginTop: '0.6rem' }}>⚠️ {error}</div>}

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1rem' }}>
          <button className="btn-cancel" onClick={() => step > 1 ? setStep(step - 1) : onClose?.()} disabled={saving} style={{ fontSize: '0.82rem' }}>
            {step > 1 ? '← Back' : 'Cancel'}
          </button>
          {step < 3 ? (
            <button className="btn-save" onClick={() => setStep(step + 1)} disabled={step === 1 && !sport} style={{ fontSize: '0.82rem' }}>Next →</button>
          ) : (
            <button className="btn-save" onClick={submit} disabled={saving} style={{ fontSize: '0.82rem' }}>{saving ? '⏳ Adding…' : '✓ Add Card'}</button>
          )}
        </div>
      </div>
    </div>
  )
}
