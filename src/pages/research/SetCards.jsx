import { useState, useEffect, useCallback } from 'react'
import { API } from '../../config/api'

const money = v => (v == null || v === '' ? '—' : `$${Number(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`)
const fmtDate = v => (v ? new Date(v).toLocaleDateString(undefined, { year: '2-digit', month: '2-digit', day: '2-digit' }) : '—')

function Kpi({ label, value, color }) {
  return (
    <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.75rem', borderLeft: `3px solid ${color}` }}>
      <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em', marginBottom: '0.25rem' }}>{label}</div>
      <div style={{ fontSize: '1.1rem', fontWeight: 800, color }}>{value}</div>
    </div>
  )
}

export default function SetCards({ sport }) {
  const [sets, setSets]         = useState([])
  const [setId, setSetId]       = useState('')
  const [setHdr, setSetHdr]     = useState(null)
  const [rows, setRows]         = useState([])
  const [kpi, setKpi]           = useState(null)
  const [total, setTotal]       = useState(0)
  const [page, setPage]         = useState(1)
  const [perpage, setPerpage]   = useState(50)
  const [search, setSearch]     = useState('')
  const [applied, setApplied]   = useState('')
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState(null)
  const [missing, setMissing]   = useState(false)
  const [rowBusy, setRowBusy]   = useState({})   // { [cardId]: true }
  const [bulk, setBulk]         = useState(null) // bulk-action status text
  const [note, setNote]         = useState(null) // transient success/error banner
  const [scpOpen, setScpOpen]   = useState(false) // expand SCP/PC extra columns
  const [ebayOpen, setEbayOpen] = useState(false) // expand eBay extra columns

  const sportKey = sport.key || sport.label
  const totalpages = Math.ceil(total / perpage)

  const patchRow = (id, fields) => setRows(rs => rs.map(r => (r.id === id ? { ...r, ...fields } : r)))
  const setBusy1 = (id, v) => setRowBusy(b => ({ ...b, [id]: v }))

  async function post(path, body) {
    const r = await fetch(`${API.BASE}${path}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    })
    const d = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(d.error || 'Request failed')
    return d
  }

  // Per-card SCP/PriceCharting price lookup.
  async function refreshCard(id) {
    setBusy1(id, true); setNote(null)
    try { const d = await post('/api/catalog/refresh-card', { sport: sportKey, cardId: id }); patchRow(id, d.card) }
    catch (e) { setNote({ type: 'err', text: `Price lookup failed: ${e.message}` }) }
    finally { setBusy1(id, false) }
  }

  // Per-card eBay active-listing lookup.
  async function ebayCard(id) {
    setBusy1(id, true); setNote(null)
    try { const d = await post('/api/catalog/ebay-card', { sport: sportKey, cardId: id }); patchRow(id, d.card) }
    catch (e) { setNote({ type: 'err', text: `eBay lookup failed: ${e.message}` }) }
    finally { setBusy1(id, false) }
  }

  // Whole-set SCP/PriceCharting refresh (reuses the importer's /refresh).
  async function updateAllPrices() {
    if (!window.confirm('Refresh SCP/PriceCharting prices for every card in this set? Large sets may take a minute.')) return
    setBulk('Updating all prices…'); setNote(null)
    try {
      const d = await post('/api/catalog-import/refresh', { sport: sportKey, setId: Number(setId) })
      setNote({ type: 'ok', text: `Prices updated: ${d.updated ?? 0}/${d.total ?? 0} cards.` })
      loadCards()
    } catch (e) { setNote({ type: 'err', text: `Update all prices failed: ${e.message}` }) }
    finally { setBulk(null) }
  }

  // eBay lookup for every card on the current page (sequential + throttled).
  async function updateEbayPage() {
    const ids = rows.map(r => r.id)
    let done = 0, found = 0
    setNote(null)
    for (const id of ids) {
      setBulk(`eBay lookup ${done + 1}/${ids.length}…`)
      try { const d = await post('/api/catalog/ebay-card', { sport: sportKey, cardId: id }); patchRow(id, d.card); if (d.count > 0) found++ }
      catch { /* keep going; per-row failure shouldn't stop the batch */ }
      done++
      await new Promise(r => setTimeout(r, 350))
    }
    setBulk(null)
    setNote({ type: 'ok', text: `eBay checked ${done} cards on this page (${found} with listings).` })
  }

  // Column groups. `always` columns stay visible when the group is collapsed;
  // the rest show only when the group is expanded. ID + Row Upd live in SCP/PC.
  const scpCols = [
    { key: 'loose',  label: 'Ungraded',    w: 72, align: 'right', always: true, cell: c => money(c.loose_price) },
    { key: 'g9',     label: 'Grade 9',     w: 72, align: 'right',               cell: c => money(c.grade9_price) },
    { key: 'psa10',  label: 'PSA 10',      w: 72, align: 'right', always: true, cell: c => money(c.psa10_price) },
    { key: 'rbuy',   label: 'Retail Buy',  w: 72, align: 'right', muted: true,  cell: c => money(c.retail_loose_buy) },
    { key: 'rsell',  label: 'Retail Sell', w: 72, align: 'right', muted: true, always: true, cell: c => money(c.retail_loose_sell) },
    { key: 'vol',    label: 'Vol',         w: 55, align: 'right', muted: true,  cell: c => c.sales_volume ?? '—' },
    { key: 'pupd',   label: 'Price Upd',   w: 74, date: true, always: true,     cell: c => fmtDate(c.price_updated_at) },
    { key: 'id',     label: 'ID',          w: 100, date: true,                  cell: c => c.sportscardspro_id || c.pricecharting_id || '—' },
    { key: 'rowupd', label: 'Row Upd',     w: 74, date: true,                   cell: c => fmtDate(c.updated_at) },
  ]
  const ebayCols = [
    { key: 'eavg', label: 'eBay Avg', w: 72, align: 'right', always: true, cell: c => money(c.ebay_avg_price) },
    { key: 'emed', label: 'eBay Med', w: 72, align: 'right', always: true, cell: c => money(c.ebay_median_price) },
    { key: 'ecnt', label: 'eBay #',   w: 55, align: 'right', muted: true, always: true, cell: c => c.ebay_active_count ?? '—' },
    { key: 'echk', label: 'eBay Chk', w: 74, date: true,                  cell: c => fmtDate(c.ebay_checked_at) },
  ]
  const visScp = scpCols.filter(col => col.always || scpOpen)
  const visEbay = ebayCols.filter(col => col.always || ebayOpen)
  const colCount = 3 + visScp.length + visEbay.length + 1
  const cellStyle = col => ({
    textAlign: col.align || 'left',
    ...(col.muted || col.date ? { color: 'var(--text-muted)' } : {}),
    ...(col.date ? { fontSize: '0.72rem' } : {}),
  })

  // Load the pick-list of sets that have catalog cards
  const loadSets = useCallback(() => {
    setLoading(true); setError(null)
    fetch(`${API.BASE}/api/${sport.db}/setcards/${sport.table}`)
      .then(r => r.json())
      .then(d => {
        if (d.error) throw new Error(d.error)
        if (d.catalogMissing) { setMissing(true); setSets([]); setLoading(false); return }
        setMissing(false); setSets(d.sets || []); setLoading(false)
      })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [sport.db, sport.table])

  // reset when sport changes
  useEffect(() => { setSetId(''); setRows([]); setSetHdr(null); setKpi(null); loadSets() }, [loadSets])

  // Load cards for the selected set
  const loadCards = useCallback(() => {
    if (!setId) return
    setLoading(true); setError(null)
    const params = new URLSearchParams({ set_id: setId, search: applied, page, perpage })
    fetch(`${API.BASE}/api/${sport.db}/setcards/${sport.table}?${params}`)
      .then(r => r.json())
      .then(d => {
        if (d.error) throw new Error(d.error)
        setRows(d.rows || []); setKpi(d.kpi); setSetHdr(d.set); setTotal(d.total || 0); setLoading(false)
      })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [sport.db, sport.table, setId, applied, page, perpage])

  useEffect(() => { if (setId) loadCards() }, [loadCards, setId])

  if (error) return <div className="opp-error">⚠️ {error}</div>

  if (missing) {
    return (
      <div className="opp-empty" style={{ padding: '2rem', textAlign: 'center' }}>
        📭 No cards catalog exists for {sport.label} yet.<br />
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          Run the cards-per-set import for this sport to populate the catalog.
        </span>
      </div>
    )
  }

  // ── Set picker view ───────────────────────────────────────────────────────
  if (!setId) {
    return (
      <div data-tour="sc-main">
        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1rem' }}>
          Sets with a populated cards catalog. Select one to browse its cards and prices.
        </p>
        {loading ? <div className="opp-loading">⏳ Loading…</div> : (
          <div className="opp-section">
            <div className="opp-table-wrap">
              <table className="opp-table">
                <thead className="sticky-header">
                  <tr>
                    <th style={{ minWidth: 240 }}>Set</th>
                    <th style={{ width: 80 }}>Year</th>
                    <th style={{ width: 100, textAlign: 'right' }}>Cards</th>
                    <th style={{ width: 130, textAlign: 'right' }}>Total Loose</th>
                    <th style={{ width: 90 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {sets.length === 0 && <tr><td colSpan={5} className="opp-empty">No populated sets yet.</td></tr>}
                  {sets.map(s => (
                    <tr key={s.id}>
                      <td style={{ fontWeight: 500 }}>{s.SetName || `Set #${s.id}`}</td>
                      <td style={{ color: 'var(--text-muted)' }}>{s.Year || '—'}</td>
                      <td style={{ textAlign: 'right' }}>{Number(s.cardCount).toLocaleString()}</td>
                      <td style={{ textAlign: 'right' }}>{money(s.totalLoose)}</td>
                      <td style={{ textAlign: 'center' }}>
                        <button className="btn-save" style={{ padding: '0.2rem 0.6rem', fontSize: '0.75rem' }} onClick={() => { setPage(1); setSearch(''); setApplied(''); setSetId(String(s.id)) }}>
                          Open
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    )
  }

  // ── Cards-in-set view ───────────────────────────────────────────────────────
  return (
    <div data-tour="sc-main">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
        <button className="btn-cancel" style={{ fontSize: '0.8rem' }} onClick={() => { setSetId(''); loadSets() }}>← All Sets</button>
        <h3 style={{ margin: 0, fontSize: '1rem' }}>
          {setHdr ? `${setHdr.SetName} ${setHdr.Year ? `(${setHdr.Year})` : ''}` : `Set #${setId}`}
        </h3>
      </div>

      {kpi && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.75rem', marginBottom: '1.25rem' }}>
          <Kpi label="🃏 Cards" value={Number(kpi.totalCards || 0).toLocaleString()} color="var(--blue)" />
          <Kpi label="💲 With Price" value={Number(kpi.withPrice || 0).toLocaleString()} color="var(--green)" />
          <Kpi label="⭐ Rookies" value={Number(kpi.rookies || 0).toLocaleString()} color="var(--purple)" />
          <Kpi label="Σ Total Loose" value={money(kpi.sumLoose)} color="var(--orange)" />
          <Kpi label="⌀ Avg Loose" value={money(kpi.avgLoose)} color="var(--blue)" />
          <Kpi label="⤒ Top Loose" value={money(kpi.maxLoose)} color="var(--green)" />
        </div>
      )}

      <div className="opp-toolbar" style={{ marginBottom: '1rem', background: 'var(--card)', borderRadius: 'var(--radius)', border: '1px solid var(--border)', flexWrap: 'wrap' }}>
        <div style={{ flex: 2, minWidth: 200 }}>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Search Player / Number</label>
          <input className="opp-search" placeholder="Search…" value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && (setApplied(search), setPage(1))} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Per Page</label>
          <select className="opp-filter" value={perpage} onChange={e => { setPerpage(Number(e.target.value)); setPage(1) }}>
            {[25, 50, 100, 200].map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end' }}>
          <button className="btn-save" onClick={() => { setApplied(search); setPage(1) }}>Apply</button>
          <button className="btn-cancel" onClick={() => { setSearch(''); setApplied(''); setPage(1) }}>Clear</button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap' }}>
        <button className="btn-save" disabled={!!bulk} onClick={updateAllPrices} title="Refresh SCP/PriceCharting prices for the whole set">
          💲 Update All Prices (set)
        </button>
        <button className="btn-save" disabled={!!bulk || rows.length === 0} onClick={updateEbayPage} title="Look up eBay active listings for the cards shown on this page">
          🔨 Update eBay (this page)
        </button>
        {bulk && <span style={{ fontSize: '0.8rem', color: 'var(--blue)' }}>⏳ {bulk}</span>}
        {note && <span style={{ fontSize: '0.8rem', color: note.type === 'err' ? 'var(--red, #c5221f)' : 'var(--green, #137333)' }}>{note.type === 'err' ? '⚠ ' : '✓ '}{note.text}</span>}
      </div>

      <div className="opp-section">
        <style>{`
          .setcards-tbl { --cs-primary: var(--primary, var(--blue, #0271eb)); }
          .setcards-tbl td, .setcards-tbl th { padding: 3px 6px; line-height: 1.15; font-size: 0.8rem; white-space: nowrap; }
          .setcards-tbl td.scp, .setcards-tbl th.scp { background: rgba(19,115,51,0.06); }
          .setcards-tbl td.ebay, .setcards-tbl th.ebay { background: rgba(2,113,235,0.07); }
          .setcards-tbl th.grp { text-align: center; font-size: 0.68rem; letter-spacing: 0.04em; text-transform: uppercase; }
          .setcards-tbl th.grp button { background: none; border: none; cursor: pointer; font: inherit; color: inherit; font-weight: 800; }
          /* Coloured separators bracketing each group */
          .setcards-tbl .gstart { border-left: 2px solid var(--cs-primary); }
          .setcards-tbl th.grp.gbox { border-top: 2px solid var(--cs-primary); border-left: 2px solid var(--cs-primary); border-right: 2px solid var(--cs-primary); }
          /* Freeze the first two columns (# and Player) during horizontal scroll */
          .setcards-tbl th.freeze, .setcards-tbl td.freeze { position: sticky; z-index: 2; background: var(--card); }
          .setcards-tbl th.freeze { z-index: 3; }
          .setcards-tbl .col-num { left: 0; }
          .setcards-tbl .col-name { left: 44px; }
        `}</style>
        <div className="opp-table-wrap" style={{ maxHeight: '70vh' }}>
          {loading ? <div className="opp-loading">⏳ Loading…</div> : (
            <table className="opp-table setcards-tbl">
              <thead className="sticky-header">
                <tr>
                  <th colSpan={3}></th>
                  <th className="grp gbox scp" colSpan={visScp.length} style={{ color: 'var(--green)' }}>
                    <button onClick={() => setScpOpen(o => !o)} title="Expand / collapse SCP/PriceCharting columns">
                      {scpOpen ? '▾' : '▸'} SCP / PriceCharting
                    </button>
                  </th>
                  <th className="grp gbox ebay" colSpan={visEbay.length} style={{ color: 'var(--blue)' }}>
                    <button onClick={() => setEbayOpen(o => !o)} title="Expand / collapse eBay columns">
                      {ebayOpen ? '▾' : '▸'} eBay
                    </button>
                  </th>
                  <th colSpan={1}></th>
                </tr>
                <tr>
                  <th className="freeze col-num" style={{ width: 44 }}>#</th>
                  <th className="freeze col-name" style={{ minWidth: 150 }}>Player</th>
                  <th style={{ width: 40, textAlign: 'center' }}>RC</th>
                  {visScp.map((col, i) => (
                    <th key={col.key} className={`scp${i === 0 ? ' gstart' : ''}`} style={{ width: col.w, textAlign: col.align || 'left' }}>{col.label}</th>
                  ))}
                  {visEbay.map((col, i) => (
                    <th key={col.key} className={`ebay${i === 0 ? ' gstart' : ''}`} style={{ width: col.w, textAlign: col.align || 'left' }}>{col.label}</th>
                  ))}
                  <th className="gstart" style={{ width: 84, textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && <tr><td colSpan={colCount} className="opp-empty">No cards match.</td></tr>}
                {rows.map(c => (
                  <tr key={c.id}>
                    <td className="freeze col-num" style={{ color: 'var(--text-muted)' }}>{c.Number || '—'}</td>
                    <td className="freeze col-name" style={{ fontWeight: 500 }}>
                      {c.Name || '—'}
                      {c.CardType && c.CardType !== 'Base' ? <span className="badge" style={{ marginLeft: 6, fontSize: '0.6rem' }}>{c.CardType}</span> : null}
                    </td>
                    <td style={{ textAlign: 'center' }}>{Number(c.RookieCard) === 1 ? '⭐' : ''}</td>
                    {visScp.map((col, i) => (
                      <td key={col.key} className={`scp${i === 0 ? ' gstart' : ''}`} style={cellStyle(col)}>{col.cell(c)}</td>
                    ))}
                    {visEbay.map((col, i) => (
                      <td key={col.key} className={`ebay${i === 0 ? ' gstart' : ''}`} style={cellStyle(col)}>{col.cell(c)}</td>
                    ))}
                    <td className="gstart" style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                      <button className="btn-save" style={{ padding: '0.15rem 0.4rem', fontSize: '0.75rem', marginRight: 4 }}
                        disabled={!!rowBusy[c.id]} title="Price lookup (SCP/PriceCharting)" onClick={() => refreshCard(c.id)}>
                        {rowBusy[c.id] ? '…' : '💲'}
                      </button>
                      <button className="btn-save" style={{ padding: '0.15rem 0.4rem', fontSize: '0.75rem' }}
                        disabled={!!rowBusy[c.id]} title="eBay active-listing lookup" onClick={() => ebayCard(c.id)}>
                        {rowBusy[c.id] ? '…' : '🔨'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {totalpages > 1 && (
          <div className="opp-pagination">
            <button disabled={page === 1} onClick={() => setPage(1)}>First</button>
            <button disabled={page === 1} onClick={() => setPage(p => p - 1)}>Prev</button>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Page {page} of {totalpages}</span>
            <button disabled={page === totalpages} onClick={() => setPage(p => p + 1)}>Next</button>
            <button disabled={page === totalpages} onClick={() => setPage(totalpages)}>Last</button>
          </div>
        )}
      </div>
    </div>
  )
}
