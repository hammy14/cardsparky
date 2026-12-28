import { useEffect, useState, useCallback } from 'react'
import { API } from '../config/api'
import { sports } from '../config/sports'

/**
 * Card-level set completion (Project 141 · #2751 completion, #2752 missing-card
 * want-list, #2753 closest-to-finishing). Uses the catalog link to show exact
 * distinct-owned vs catalog set size, the sets nearest to done, and a one-click
 * "add missing to Wishlist".
 */
const sportKeyOf = label => Object.entries(sports).find(([, s]) => s.label.toLowerCase() === String(label).toLowerCase())?.[0] || String(label).toLowerCase()
const pctColor = p => p >= 90 ? 'var(--green)' : p >= 50 ? 'var(--accent)' : 'var(--text-muted)'

function Bar({ pct }) {
  return (
    <div style={{ background: 'var(--gray-100)', borderRadius: 999, height: 8, overflow: 'hidden', minWidth: 120, flex: 1 }}>
      <div style={{ width: `${Math.min(100, pct || 0)}%`, height: '100%', background: pctColor(pct || 0) }} />
    </div>
  )
}

export default function SetCompletion() {
  const [all, setAll] = useState(null)
  const [closest, setClosest] = useState([])
  const [sel, setSel] = useState(null)        // { sport, set_id, setName }
  const [missing, setMissing] = useState(null) // { missing, catalogSize, owned }
  const [added, setAdded] = useState({})       // catalog_card_id -> true
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)

  const getJson = useCallback(async (path) => {
    const r = await fetch(`${API.BASE}${path}`)
    const d = await r.json()
    if (!r.ok) throw new Error(d.error || 'Request failed')
    return d
  }, [])

  useEffect(() => {
    getJson('/api/portfolio/set-completion').then(setAll).catch(e => { setErr(e.message); setAll([]) })
    getJson('/api/portfolio/closest-to-finishing?within=10').then(setClosest).catch(() => {})
  }, [getJson])

  async function viewMissing(s) {
    setSel(s); setMissing(null); setErr(null); setAdded({})
    try { setMissing(await getJson(`/api/portfolio/set-missing?sport=${sportKeyOf(s.sport)}&setId=${s.set_id}`)) }
    catch (e) { setErr(e.message) }
  }
  async function addToWishlist(card) {
    setBusy(true)
    try {
      const r = await fetch(`${API.BASE}/api/wishlist`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sport: sel.sport, year: card.Year, card: card.SetName, name: card.Name, number: card.Number,
          sportscardspro_id: card.sportscardspro_id || '', pricecharting_id: card.pricecharting_id || '',
          currentPrice: card.loose_price ?? null,
        }),
      })
      if (!r.ok) throw new Error((await r.json()).error || 'Add failed')
      setAdded(a => ({ ...a, [card.catalog_card_id]: true }))
    } catch (e) { setErr(e.message) } finally { setBusy(false) }
  }
  async function addAll() {
    if (!missing?.missing?.length) return
    if (!confirm(`Add all ${missing.missing.length} missing cards to your Wishlist?`)) return
    setBusy(true)
    for (const c of missing.missing) { if (!added[c.catalog_card_id]) { await addToWishlist(c) } }
    setBusy(false)
  }

  if (all === null) return <p className="catsync-sub">Loading completion…</p>

  if (all.length === 0) {
    return (
      <div className="portfolio-section">
        <h2>🎯 Card-Level Completion</h2>
        <p style={{ color: 'var(--text-muted)' }}>No catalogued sets yet. Catalog a set in <strong>Research › Set-card Importer</strong> and link your cards — then exact completion, missing lists, and “closest to finishing” show up here.</p>
      </div>
    )
  }

  return (
    <div className="portfolio-section">
      <h2>🎯 Card-Level Completion</h2>
      {err && <div className="catsync-error" role="alert">⚠ {err}</div>}

      {closest.length > 0 && (
        <>
          <h3>Closest to finishing</h3>
          <div className="setcomp-list">
            {closest.map(s => (
              <div className="setcomp-row" key={`c${s.set_id}`}>
                <span className="setcomp-name">{s.setName} <small>{s.sport} · {s.year}</small></span>
                <Bar pct={s.pct} />
                <span className="setcomp-stat"><strong>{s.missing}</strong> to go</span>
                <button className="btn btn--secondary btn--sm" onClick={() => viewMissing(s)}>View missing</button>
              </div>
            ))}
          </div>
        </>
      )}

      <h3 style={{ marginTop: '1.25rem' }}>All catalogued sets ({all.length})</h3>
      <div className="setcomp-list">
        {all.map(s => (
          <div className="setcomp-row" key={s.set_id}>
            <span className="setcomp-name">{s.setName} <small>{s.sport} · {s.year}</small></span>
            <Bar pct={s.pct} />
            <span className="setcomp-stat">{s.owned}/{s.catalogSize} · {s.pct}%</span>
            <button className="btn btn--secondary btn--sm" onClick={() => viewMissing(s)} disabled={s.missing === 0}>{s.missing === 0 ? 'Complete ✓' : 'View missing'}</button>
          </div>
        ))}
      </div>

      {sel && (
        <div className="setcomp-missing">
          <div className="setcomp-missing-head">
            <h3 style={{ margin: 0 }}>Missing from {sel.setName}</h3>
            <div style={{ display: 'flex', gap: 8 }}>
              {missing?.missing?.length > 0 && <button className="btn btn--primary btn--sm" onClick={addAll} disabled={busy}>+ Add all {missing.missing.length} to Wishlist</button>}
              <button className="btn btn--ghost btn--sm" onClick={() => { setSel(null); setMissing(null) }}>Close</button>
            </div>
          </div>
          {missing === null ? <p className="catsync-sub">Loading…</p>
            : missing.missing.length === 0 ? <p className="catsync-sub">You own every catalogued card in this set 🎉</p>
            : (
              <div className="imp-grid-wrap">
                <table className="imp-grid">
                  <thead><tr><th>#</th><th>Name</th><th>Variation</th><th>Loose</th><th></th></tr></thead>
                  <tbody>
                    {missing.missing.map(c => (
                      <tr key={c.catalog_card_id}>
                        <td>{c.Number}</td><td>{c.Name}</td><td>{c.Variation}</td>
                        <td>{c.loose_price != null ? `$${Number(c.loose_price).toFixed(2)}` : ''}</td>
                        <td>{added[c.catalog_card_id] ? <span className="catsync-ok">✓ added</span> : <button className="btn btn--secondary btn--sm" disabled={busy} onClick={() => addToWishlist(c)}>+ Wishlist</button>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
        </div>
      )}
    </div>
  )
}
