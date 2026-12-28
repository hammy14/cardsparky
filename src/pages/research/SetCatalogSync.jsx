import { useState } from 'react'
import { sports } from '../../config/sports'
import { API } from '../../config/api'

/**
 * Set Catalog Sync (#2739) — admin tool that reconciles the master set list
 * against the SportsCardsPro / PriceCharting console-name universe (the #2737
 * spike ruled out automated Beckett/TCDB scraping — those stay manual links).
 * Pick a sport + year, run the sync, then confirm new sets to add or name
 * matches to link; confirming writes <Sport>Sets + set_source_map.
 */
const YEAR_NOW = new Date().getFullYear()

export default function SetCatalogSync({ onBack }) {
  const [sportKey, setSportKey] = useState('baseball')
  const [year, setYear] = useState(String(YEAR_NOW))
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [done, setDone] = useState({}) // key -> 'added' | 'linked'

  async function runSync() {
    setLoading(true); setError(null); setData(null); setDone({})
    try {
      const qs = new URLSearchParams({ sport: sportKey, ...(year ? { year } : {}) })
      const res = await fetch(`${API.BASE}/api/catalog-sync/reconcile?${qs}`)
      const d = await res.json()
      if (!res.ok) throw new Error(d.error || 'Sync failed')
      setData(d)
    } catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }

  async function confirm(action, payload, key) {
    setDone(p => ({ ...p, [key]: 'pending' }))
    try {
      const res = await fetch(`${API.BASE}/api/catalog-sync/confirm`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sport: sportKey, action, ...payload }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error || 'Confirm failed')
      setDone(p => ({ ...p, [key]: action === 'add' ? 'added' : 'linked' }))
    } catch (e) {
      setDone(p => ({ ...p, [key]: 'error' }))
      setError(e.message)
    }
  }

  const sportOpts = Object.entries(sports).map(([k, s]) => ({ k, label: s.label, icon: s.icon }))

  return (
    <div className="catsync">
      <div className="catsync-head">
        <div>
          <h2 style={{ margin: 0 }}>🔄 Set Catalog Sync</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', margin: '2px 0 0' }}>
            Reconcile the master set list against SportsCardsPro / PriceCharting. Beckett &amp; TCDB are Cloudflare-gated — use their stored links to verify by hand.
          </p>
        </div>
        {onBack && <button className="btn btn--secondary btn--sm" onClick={onBack}>← Back</button>}
      </div>

      <div className="catsync-controls">
        <label>Sport
          <select value={sportKey} onChange={e => setSportKey(e.target.value)}>
            {sportOpts.map(o => <option key={o.k} value={o.k}>{o.icon} {o.label}</option>)}
          </select>
        </label>
        <label>Year
          <input type="number" value={year} onChange={e => setYear(e.target.value)} placeholder="(all)" style={{ width: 90 }} />
        </label>
        <button className="btn btn--primary btn--sm" onClick={runSync} disabled={loading}>
          {loading ? 'Harvesting…' : 'Run sync'}
        </button>
      </div>

      {error && <div className="catsync-error" role="alert">⚠ {error}</div>}

      {data && (
        <>
          <div className="catsync-summary">
            <span><b>{data.consolesFound}</b> consoles from <b>{data.provider}</b></span>
            <span><b>{data.newSets.length}</b> new</span>
            <span><b>{data.matched.length}</b> to link</span>
            <span><b>{data.linked.length}</b> already linked</span>
            <span>Coverage: {data.coverage.withCatalog}/{data.coverage.totalSets} sets sourced</span>
            {data.capped && <span className="catsync-warn" title="A query hit the 100-result provider cap; narrow by year/brand for completeness.">⚠ result cap hit</span>}
          </div>

          {data.newSets.length > 0 && (
            <section className="catsync-group">
              <h3>New sets to add ({data.newSets.length})</h3>
              {data.newSets.map((s, i) => {
                const key = `new-${s.console}`
                const st = done[key]
                return (
                  <div className="catsync-row" key={key}>
                    <span className="catsync-console">{s.console}<small>as set “{s.stripped}”{s.suggestedYear ? ` · ${s.suggestedYear}` : ''} · seen ×{s.count}</small></span>
                    {st === 'added' ? <span className="catsync-ok">✓ added</span>
                      : <button className="btn btn--primary btn--sm" disabled={st === 'pending'}
                          onClick={() => confirm('add', { console: s.console, setName: s.stripped, year: s.suggestedYear || year, brand: '' }, key)}>
                          {st === 'pending' ? '…' : '+ Add set'}
                        </button>}
                  </div>
                )
              })}
            </section>
          )}

          {data.conflicts && data.conflicts.length > 0 && (
            <section className="catsync-group">
              <h3>Possible matches — link to avoid duplicates ({data.conflicts.length})</h3>
              {data.conflicts.map(s => {
                const key = `conf-${s.console}`
                const st = done[key]
                return (
                  <div className="catsync-row catsync-row--conflict" key={key}>
                    <span className="catsync-console">{s.console}
                      <small>as set “{s.stripped}” · candidates: {s.candidates.map(c => `#${c.setId} “${c.setName}” (${c.score}%)`).join(', ')}</small>
                    </span>
                    {st === 'linked' ? <span className="catsync-ok">✓ linked</span>
                      : st === 'added' ? <span className="catsync-ok">✓ added new</span>
                      : (
                        <span className="catsync-actions">
                          {s.candidates.map(c => (
                            <button key={c.setId} className="btn btn--secondary btn--sm" disabled={st === 'pending'}
                              onClick={() => confirm('link', { setId: c.setId, console: s.console }, key)} title={`Link to #${c.setId} ${c.setName}`}>
                              Link #{c.setId}
                            </button>
                          ))}
                          <button className="btn btn--ghost btn--sm" disabled={st === 'pending'}
                            onClick={() => confirm('add', { console: s.console, setName: s.stripped, year: s.suggestedYear, brand: '' }, key)}>
                            Add as new
                          </button>
                        </span>
                      )}
                  </div>
                )
              })}
            </section>
          )}

          {data.matched.length > 0 && (
            <section className="catsync-group">
              <h3>Name matches to link ({data.matched.length})</h3>
              {data.matched.map(s => {
                const key = `match-${s.console}`
                const st = done[key]
                return (
                  <div className="catsync-row" key={key}>
                    <span className="catsync-console">{s.console}<small>↔ existing set #{s.setId} “{s.setName}”{s.setYear ? ` (${s.setYear})` : ''}</small></span>
                    {st === 'linked' ? <span className="catsync-ok">✓ linked</span>
                      : <button className="btn btn--secondary btn--sm" disabled={st === 'pending'}
                          onClick={() => confirm('link', { setId: s.setId, console: s.console }, key)}>
                          {st === 'pending' ? '…' : 'Link'}
                        </button>}
                  </div>
                )
              })}
            </section>
          )}

          {data.linked.length > 0 && (
            <section className="catsync-group">
              <h3>Already linked ({data.linked.length})</h3>
              <div className="catsync-linked">{data.linked.map(s => <span key={s.console} className="catsync-chip">{s.stripped || s.console}</span>)}</div>
            </section>
          )}

          {data.newSets.length === 0 && data.matched.length === 0 && (data.conflicts || []).length === 0 && (
            <p style={{ color: 'var(--text-muted)' }}>No new sets or unlinked matches for this harvest — the set list looks current.</p>
          )}
        </>
      )}
    </div>
  )
}
