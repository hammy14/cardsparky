import { useState, useEffect, useCallback } from 'react'
import { sports } from '../../config/sports'
import { API } from '../../config/api'

/**
 * Set-card Importer (#2741 pull, #2742 review/commit) — Admin › Research.
 * Pick a sport + set, pull its checklist from SportsCardsPro/PriceCharting into
 * a staging batch, review/edit/include-exclude rows (and add ones the source
 * missed), then commit the approved rows into the per-sport Cards catalog.
 */
const money = v => (v == null || v === '') ? '' : `$${Number(v).toFixed(2)}`

export default function SetCardImporter({ onBack }) {
  const [sportKey, setSportKey] = useState('baseball')
  const [q, setQ] = useState('')
  const [setList, setSetList] = useState(null)
  const [batch, setBatch] = useState(null)   // { batch, rows }
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const [err, setErr] = useState(null)
  const [queue, setQueue] = useState(null)
  const [showPaste, setShowPaste] = useState(false)
  const [pasteText, setPasteText] = useState('')

  const api = (m, path, body) => fetch(`${API.BASE}/api/catalog-import${path}`, {
    method: m, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined,
  }).then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d.error || 'Request failed'); return d })

  const loadQueue = useCallback(() => { api('GET', '/queue').then(setQueue).catch(() => {}) }, [])
  useEffect(() => { loadQueue() }, [loadQueue])

  async function searchSets() {
    setErr(null); setSetList(null); setBatch(null)
    try { setSetList(await api('GET', `/sets?sport=${sportKey}&q=${encodeURIComponent(q)}`)) }
    catch (e) { setErr(e.message) }
  }
  async function pull(setId, sportOverride) {
    const sk = sportOverride || sportKey
    if (sportOverride && sportOverride !== sportKey) setSportKey(sportOverride)
    setBusy(true); setErr(null); setMsg(null); setBatch(null)
    try {
      const p = await api('POST', '/pull', { sport: sk, setId })
      const b = await api('GET', `/batch/${p.batchId}?sport=${sk}`)
      setBatch(b)
      setMsg(`Pulled ${p.pulled} products from ${p.provider}${p.capped ? ' (hit the 100-result cap — large set may be partial; add missing cards below)' : ''}.`)
    } catch (e) { setErr(e.message) } finally { setBusy(false) }
  }
  function patchRow(id, patch) {
    setBatch(b => ({ ...b, rows: b.rows.map(r => r.id === id ? { ...r, ...patch } : r) }))
  }
  async function saveRow(r, patch) {
    patchRow(r.id, patch)
    try { await api('PUT', `/staging/${r.id}`, { sport: sportKey, ...patch }) } catch (e) { setErr(e.message) }
  }
  async function pasteChecklist() {
    if (!pasteText.trim()) return
    setBusy(true); setErr(null)
    try {
      const d = await api('POST', '/paste', { sport: sportKey, setId: batch.batch.set_id, batchId: batch.batch.import_batch_id, text: pasteText })
      setBatch(await api('GET', `/batch/${batch.batch.import_batch_id}?sport=${sportKey}`))
      setMsg(`Added ${d.added} cards from paste${d.skipped ? ` (${d.skipped} already present)` : ''}.`)
      setPasteText(''); setShowPaste(false)
    } catch (e) { setErr(e.message) } finally { setBusy(false) }
  }
  async function addManual() {
    const Number = prompt('Card number?'); if (Number == null) return
    const Name = prompt('Player / card name?') || ''
    try {
      await api('POST', '/staging', { sport: sportKey, batchId: batch.batch.import_batch_id, setId: batch.batch.set_id, Number, Name })
      setBatch(await api('GET', `/batch/${batch.batch.import_batch_id}?sport=${sportKey}`))
    } catch (e) { setErr(e.message) }
  }
  async function commit() {
    if (!confirm('Commit all included rows into the Cards catalog?')) return
    setBusy(true); setErr(null)
    try {
      const d = await api('POST', '/commit', { sport: sportKey, batchId: batch.batch.import_batch_id })
      setMsg(`Committed ${d.committed} cards. Set catalog status → ${d.catalogStatus}.`)
      setBatch(b => ({ ...b, batch: { ...b.batch, status: 'committed' } }))
      loadQueue()
    } catch (e) { setErr(e.message) } finally { setBusy(false) }
  }

  const sportOpts = Object.entries(sports).map(([k, s]) => ({ k, label: s.label, icon: s.icon }))
  const rows = batch?.rows || []
  const included = rows.filter(r => r.status === 'included').length

  return (
    <div className="catsync">
      <div className="catsync-head">
        <div>
          <h2 style={{ margin: 0 }}>📥 Set-card Importer</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', margin: '2px 0 0' }}>
            Pull a set's checklist from SportsCardsPro / PriceCharting, review, and commit it to the catalog. Nothing is saved until you commit.
          </p>
        </div>
        {onBack && <button className="btn btn--secondary btn--sm" onClick={onBack}>← Back</button>}
      </div>

      <div className="catsync-controls">
        <label>Sport
          <select value={sportKey} onChange={e => { setSportKey(e.target.value); setSetList(null); setBatch(null) }}>
            {sportOpts.map(o => <option key={o.k} value={o.k}>{o.icon} {o.label}</option>)}
          </select>
        </label>
        <label>Find a set
          <input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && searchSets()} placeholder="e.g. 2020 Topps" style={{ width: 220 }} />
        </label>
        <button className="btn btn--secondary btn--sm" onClick={searchSets}>Search sets</button>
      </div>

      {err && <div className="catsync-error" role="alert">⚠ {err}</div>}
      {msg && <div className="catsync-summary">{msg}</div>}

      {!batch && queue && queue.rows.length > 0 && (
        <section className="catsync-group">
          <h3>Backfill queue — owned sets to catalog ({queue.queued} sets · {queue.ownedCards} owned cards)</h3>
          <p className="catsync-sub">Demand-driven: the sets you actually own that aren't catalogued yet. Highest-owned first.</p>
          {queue.rows.slice(0, 40).map(item => {
            const sk = Object.entries(sports).find(([, s]) => s.label.toLowerCase() === item.sport.toLowerCase())?.[0] || item.sport
            return (
              <div className="catsync-row" key={item.id}>
                <span className="catsync-console">{item.set_name}<small>{sports[sk]?.label || item.sport} · {item.owned_count} owned{item.source === 'auto' ? ' · auto-queued' : ''}</small></span>
                <button className="btn btn--primary btn--sm" disabled={busy} onClick={() => pull(item.set_id, sk)}>Pull &amp; review</button>
              </div>
            )
          })}
        </section>
      )}

      {setList && !batch && (
        <section className="catsync-group">
          <h3>Sets ({setList.length})</h3>
          {setList.length === 0 && <p className="catsync-sub">No sets match. Try another name.</p>}
          {setList.map(s => (
            <div className="catsync-row" key={s.id}>
              <span className="catsync-console">{s.SetName}<small>{s.Year} · catalog: {s.catalog_status}</small></span>
              <button className="btn btn--primary btn--sm" disabled={busy} onClick={() => pull(s.id)}>Pull checklist</button>
            </div>
          ))}
        </section>
      )}

      {batch && (
        <section className="catsync-group">
          <div className="catsync-head">
            <h3 style={{ margin: 0 }}>{batch.batch.set_name} — {included} of {rows.length} included</h3>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn--ghost btn--sm" onClick={() => setShowPaste(v => !v)} disabled={batch.batch.status === 'committed'}>📋 Paste checklist</button>
              <button className="btn btn--ghost btn--sm" onClick={addManual} disabled={busy || batch.batch.status === 'committed'}>+ Add one</button>
              <button className="btn btn--primary btn--sm" onClick={commit} disabled={busy || batch.batch.status === 'committed' || included === 0}>
                {batch.batch.status === 'committed' ? '✓ Committed' : `Commit ${included} cards`}
              </button>
            </div>
          </div>

          {showPaste && batch.batch.status !== 'committed' && (
            <div className="imp-paste">
              <p className="catsync-sub">Paste a checklist copied from <b>Beckett</b> or <b>TCDB</b> (or a CSV) to fill the gaps SCP/PC's 100-card cap missed. One card per line — e.g. <code>150 Mike Trout</code>, <code>150, Mike Trout, Gold</code>, or <code>#150 Mike Trout - Gold</code>. Duplicates (by number + variation) are skipped.</p>
              <textarea value={pasteText} onChange={e => setPasteText(e.target.value)} rows={6} placeholder={'1 Ronald Acuna Jr\n2 Juan Soto\n3 Shohei Ohtani - Gold'} style={{ width: '100%', fontFamily: 'monospace', fontSize: '0.8rem', padding: '0.5rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)', background: 'var(--card)', color: 'var(--text)' }} />
              <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                <button className="btn btn--primary btn--sm" onClick={pasteChecklist} disabled={busy || !pasteText.trim()}>Add from paste</button>
                <button className="btn btn--ghost btn--sm" onClick={() => { setShowPaste(false); setPasteText('') }}>Cancel</button>
              </div>
            </div>
          )}
          <div className="imp-grid-wrap">
            <table className="imp-grid">
              <thead><tr><th></th><th>#</th><th>Name</th><th>Variation</th><th>Type</th><th>Loose</th><th>Flags</th></tr></thead>
              <tbody>
                {rows.map(r => (
                  <tr key={r.id} className={r.status === 'excluded' ? 'imp-excluded' : ''}>
                    <td><input type="checkbox" checked={r.status === 'included'} onChange={e => saveRow(r, { status: e.target.checked ? 'included' : 'excluded' })} aria-label="Include" /></td>
                    <td><input className="imp-in imp-in--sm" value={r.Number || ''} onChange={e => patchRow(r.id, { Number: e.target.value })} onBlur={e => saveRow(r, { Number: e.target.value })} /></td>
                    <td><input className="imp-in" value={r.Name || ''} onChange={e => patchRow(r.id, { Name: e.target.value })} onBlur={e => saveRow(r, { Name: e.target.value })} /></td>
                    <td><input className="imp-in" value={r.Variation || ''} onChange={e => patchRow(r.id, { Variation: e.target.value })} onBlur={e => saveRow(r, { Variation: e.target.value })} /></td>
                    <td>{r.CardType}</td>
                    <td>{money(r.loose_price)}</td>
                    <td>{[r.in_scp ? 'SCP' : '', r.in_pc ? 'PC' : '', r.is_manual ? 'manual' : '', r.recon_flag || ''].filter(Boolean).join(' · ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
