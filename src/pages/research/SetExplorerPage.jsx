import { useState, useCallback, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import { TIER_META } from '../../context/AuthContext'
import { sports, categories } from '../../config/sports'
import { API } from '../../config/api'
import { PageHeader, Breadcrumb } from '../../components/MainLayout'

const money = v => (v == null || v === '' ? '—' : `$${Number(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`)

function LockedCell({ tier }) {
  return (
    <span style={{ position: 'relative', display: 'inline-block' }}>
      <span style={{ filter: 'blur(3px)', userSelect: 'none', color: 'var(--text-muted)' }}>$--.--</span>
      <span style={{ marginLeft: 6, fontSize: '0.62rem', color: 'var(--orange)', fontWeight: 700 }}>🔒 {tier}</span>
    </span>
  )
}

function UpsellBanner({ viewerTier, onUpgrade }) {
  const meta = TIER_META[viewerTier] || TIER_META.explorer
  if (viewerTier === 'elite') return null
  const next = viewerTier === 'explorer' ? 'collector' : viewerTier === 'collector' ? 'premier' : 'elite'
  const nextMeta = TIER_META[next]
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap',
      background: 'linear-gradient(135deg, rgba(27,42,107,0.06), rgba(245,158,11,0.08))',
      border: '1px solid rgba(245,158,11,0.25)', borderRadius: 'var(--radius)', padding: '0.9rem 1.1rem', marginBottom: '1.25rem',
    }}>
      <div style={{ fontSize: '0.85rem' }}>
        You're on <b style={{ color: 'var(--blue)' }}>{meta.label}</b>. Checklists are free for everyone —
        {' '}<b>current prices</b> unlock on {TIER_META.collector.label}, <b>grades &amp; history</b> unlock on {TIER_META.premier.label}.
      </div>
      <button
        style={{ background: 'var(--orange)', color: '#fff', border: 'none', padding: '0.55rem 1rem', borderRadius: 8, fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', whiteSpace: 'nowrap' }}
        onClick={onUpgrade}
      >
        Upgrade to {nextMeta.label} →
      </button>
    </div>
  )
}

function Kpi({ label, value, color, locked, tier }) {
  return (
    <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.75rem', borderLeft: `3px solid ${locked ? 'var(--gray-200)' : color}`, position: 'relative' }}>
      {locked && <div style={{ position: 'absolute', top: 6, right: 8, fontSize: '0.6rem', color: 'var(--orange)', fontWeight: 800 }}>{tier}</div>}
      <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em', marginBottom: '0.25rem' }}>{label}</div>
      <div style={{ fontSize: '1.1rem', fontWeight: 800, color: locked ? 'var(--text-muted)' : color, filter: locked ? 'blur(3px)' : 'none', userSelect: locked ? 'none' : 'auto' }}>{value}</div>
    </div>
  )
}

export default function SetExplorerPage({ onNavigateToTab }) {
  const { currentUser } = useAuth()
  const owner = currentUser?.owner ?? currentUser?.name ?? ''

  const [sportKey, setSportKey] = useState(() => {
    try { const saved = localStorage.getItem('cs_setexplorer_sport'); if (saved && sports[saved]) return saved } catch { /* ignore */ }
    return 'baseball'
  })
  const [sets, setSets]         = useState([])
  const [years, setYears]       = useState([])
  const [brands, setBrands]     = useState([])
  const [fyear, setFyear]       = useState('')
  const [fbrand, setFbrand]     = useState('')
  const [meta, setMeta]         = useState({ viewerTier: 'explorer', canSeePrice: false, canSeeTrend: false })
  const [missing, setMissing]   = useState(false)
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState(null)
  const [dirSearch, setDirSearch] = useState('')

  const [openSet, setOpenSet]   = useState(null) // { id, SetName, Year, Category }
  const [rows, setRows]         = useState([])
  const [kpi, setKpi]           = useState(null)
  const [total, setTotal]       = useState(0)
  const [page, setPage]         = useState(1)
  const [perpage] = useState(50)
  const [cardSearch, setCardSearch] = useState('')
  const [applied, setApplied]   = useState('')
  const [rowsLoading, setRowsLoading] = useState(false)

  const sport = sports[sportKey]
  const totalpages = Math.ceil(total / perpage)

  const loadDirectory = useCallback(() => {
    setLoading(true); setError(null); setOpenSet(null)
    const params = new URLSearchParams({
      owner,
      ...(dirSearch ? { search: dirSearch } : {}),
      ...(fyear ? { year: fyear } : {}),
      ...(fbrand ? { brand: fbrand } : {}),
    })
    fetch(`${API.BASE}/api/${sport.db}/setexplorer/${sport.table}?${params}`)
      .then(r => r.json())
      .then(d => {
        if (d.error) throw new Error(d.error)
        if (d.catalogMissing) { setMissing(true); setSets([]); setLoading(false); return }
        setMissing(false)
        setSets(d.sets || [])
        setYears(d.years || []); setBrands(d.brands || [])
        setMeta({ viewerTier: d.viewerTier, canSeePrice: d.canSeePrice, canSeeTrend: d.canSeeTrend })
        setLoading(false)
      })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [sport.db, sport.table, owner, dirSearch, fyear, fbrand])

  useEffect(() => { loadDirectory() }, [loadDirectory])

  const loadCards = useCallback(() => {
    if (!openSet) return
    setRowsLoading(true)
    const params = new URLSearchParams({ owner, set_id: openSet.id, search: applied, page, perpage })
    fetch(`${API.BASE}/api/${sport.db}/setexplorer/${sport.table}?${params}`)
      .then(r => r.json())
      .then(d => {
        if (d.error) throw new Error(d.error)
        setRows(d.rows || []); setTotal(d.total || 0); setKpi(d.kpi || null)
        setMeta({ viewerTier: d.viewerTier, canSeePrice: d.canSeePrice, canSeeTrend: d.canSeeTrend })
        setRowsLoading(false)
      })
      .catch(e => { setError(e.message); setRowsLoading(false) })
  }, [sport.db, sport.table, owner, openSet, applied, page, perpage])

  useEffect(() => { if (openSet) loadCards() }, [loadCards, openSet])

  // Switch sport, reset filters, and remember the choice across sessions (#2453).
  function selectSport(key) {
    setSportKey(key); setOpenSet(null); setFyear(''); setFbrand(''); setDirSearch('')
    try { localStorage.setItem('cs_setexplorer_sport', key) } catch { /* ignore */ }
  }

  function openSetView(s) {
    setPage(1); setCardSearch(''); setApplied('')
    setOpenSet({ id: s.id, SetName: s.SetName, Year: s.Year, Category: s.Category })
  }

  const collectorTier = TIER_META.collector.label
  const premierTier = TIER_META.premier.label

  return (
    <div>
      {openSet ? (
        <Breadcrumb crumbs={[
          { label: 'Set Explorer', onClick: () => setOpenSet(null) },
          { label: openSet.SetName || `Set #${openSet.id}` },
        ]} />
      ) : (
        <PageHeader title="🔎 Set Explorer" subtitle="Browse set checklists and prices across every sport." />
      )}

      <UpsellBanner viewerTier={meta.viewerTier} onUpgrade={() => onNavigateToTab?.('premium')} />

      {/* sport chips — grouped by category, wrapping (no horizontal scrollbar) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '1rem' }}>
        {Object.entries(categories).map(([cat, keys]) => (
          <div key={cat}>
            <div style={{ fontSize: '0.62rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>{cat}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {keys.map(key => {
                const s = sports[key]
                if (!s) return null
                return (
                  <button
                    key={key}
                    onClick={() => selectSport(key)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 6, padding: '0.45rem 0.85rem',
                      borderRadius: 20, border: '1px solid var(--border)', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer',
                      background: sportKey === key ? 'var(--blue)' : 'var(--card)',
                      color: sportKey === key ? '#fff' : 'var(--text)',
                    }}
                  >
                    {s.icon} {s.label}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      {error && <div className="opp-error">⚠️ {error}</div>}

      {missing && !error && (
        <div className="opp-empty" style={{ padding: '2rem', textAlign: 'center' }}>
          📭 No cards catalog exists for {sport.label} yet.
        </div>
      )}

      {!missing && !error && !openSet && (
        <div>
          <div className="opp-toolbar" style={{ marginBottom: '1rem', background: 'var(--card)', borderRadius: 'var(--radius)', border: '1px solid var(--border)', flexWrap: 'wrap' }}>
            <div style={{ flex: 2, minWidth: 200 }}>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Search Sets</label>
              <input className="opp-search" placeholder="Search sets…" value={dirSearch} onChange={e => setDirSearch(e.target.value)} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Year</label>
              <select className="opp-filter" value={fyear} onChange={e => setFyear(e.target.value)}>
                <option value="">All Years</option>
                {years.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Brand</label>
              <select className="opp-filter" value={fbrand} onChange={e => setFbrand(e.target.value)}>
                <option value="">All Brands</option>
                {brands.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
          </div>
          {loading ? <div className="opp-loading">⏳ Loading…</div> : (
            <>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '0.6rem' }}>
                {Number(sets.length).toLocaleString()} set{sets.length !== 1 ? 's' : ''} in {sport.label}{dirSearch ? ` matching “${dirSearch}”` : ''}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '0.75rem' }}>
                {sets.length === 0 && (
                  <div className="opp-empty" style={{ gridColumn: '1 / -1' }}>
                    {dirSearch || fyear || fbrand
                      ? 'No sets match your filters. Try clearing them.'
                      : `No populated sets for ${sport.label} yet.`}
                  </div>
                )}
                {sets.map(s => (
                <div key={s.id} className="card" style={{ padding: '0.9rem 1rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)', background: 'var(--card)' }}>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>{s.Year || '—'} · {sport.label}</div>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem', margin: '2px 0 8px' }}>{s.SetName || `Set #${s.id}`}</div>
                  <div style={{ display: 'flex', gap: 14, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    <span><b style={{ color: 'var(--text)' }}>{Number(s.cardCount).toLocaleString()}</b> cards</span>
                    <span><b style={{ color: 'var(--text)' }}>{Number(s.rookies || 0).toLocaleString()}</b> rookies</span>
                  </div>
                  <button className="btn-save" style={{ marginTop: 10, width: '100%', fontSize: '0.78rem' }} onClick={() => openSetView(s)}>Open Set →</button>
                </div>
              ))}
              </div>
            </>
          )}
        </div>
      )}

      {!error && openSet && (
        <div>
          <h3 style={{ margin: '0.5rem 0 1rem' }}>{openSet.SetName} {openSet.Year ? `(${openSet.Year})` : ''}</h3>

          {kpi && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <Kpi label="🃏 Cards" value={Number(kpi.totalCards || 0).toLocaleString()} color="var(--blue)" />
              <Kpi label="⭐ Rookies" value={Number(kpi.rookies || 0).toLocaleString()} color="var(--purple)" />
              <Kpi label="💲 With Price" value={Number(kpi.withPrice || 0).toLocaleString()} color="var(--green)" locked={!meta.canSeePrice} tier={collectorTier} />
              <Kpi label="Σ Total Loose" value={money(kpi.sumLoose)} color="var(--orange)" locked={!meta.canSeePrice} tier={collectorTier} />
              <Kpi label="⌀ Avg Loose" value={money(kpi.avgLoose)} color="var(--blue)" locked={!meta.canSeePrice} tier={collectorTier} />
            </div>
          )}

          <div className="opp-toolbar" style={{ marginBottom: '1rem', background: 'var(--card)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
            <div style={{ flex: 1, minWidth: 200 }}>
              <input className="opp-search" placeholder="Search player or #…" value={cardSearch}
                onChange={e => setCardSearch(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && (setApplied(cardSearch), setPage(1))} />
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn-save" onClick={() => { setApplied(cardSearch); setPage(1) }}>Search</button>
              <button className="btn-cancel" onClick={() => { setCardSearch(''); setApplied(''); setPage(1) }}>Clear</button>
            </div>
          </div>

          <div className="opp-section">
            <div className="opp-table-wrap" style={{ maxHeight: '65vh' }}>
              {rowsLoading ? <div className="opp-loading">⏳ Loading…</div> : (
                <table className="opp-table">
                  <thead className="sticky-header">
                    <tr>
                      <th style={{ width: 50 }}>#</th>
                      <th style={{ minWidth: 180 }}>Player</th>
                      <th style={{ width: 50, textAlign: 'center' }}>RC</th>
                      <th style={{ width: 100, textAlign: 'right' }}>Ungraded</th>
                      <th style={{ width: 100, textAlign: 'right' }}>PSA 10</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.length === 0 && <tr><td colSpan={5} className="opp-empty">No cards match.</td></tr>}
                    {rows.map(c => (
                      <tr key={c.id}>
                        <td style={{ color: 'var(--text-muted)' }}>{c.Number || '—'}</td>
                        <td style={{ fontWeight: 500 }}>
                          {c.Name || '—'}
                          {c.CardType && c.CardType !== 'Base' ? <span className="badge" style={{ marginLeft: 6, fontSize: '0.6rem' }}>{c.CardType}</span> : null}
                        </td>
                        <td style={{ textAlign: 'center' }}>{Number(c.RookieCard) === 1 ? '⭐' : ''}</td>
                        <td style={{ textAlign: 'right' }}>{meta.canSeePrice ? money(c.loose_price) : <LockedCell tier={collectorTier} />}</td>
                        <td style={{ textAlign: 'right' }}>{meta.canSeeTrend ? money(c.psa10_price) : <LockedCell tier={premierTier} />}</td>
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
      )}
    </div>
  )
}
