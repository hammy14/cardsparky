import { useState, useEffect, useCallback, Fragment } from 'react'
import { API } from '../../config/api'

const CARD_TYPES = ['Base', 'Parallel', 'Insert']

// Fields grouped by aspect, each aspect carries its own status column.
const ASPECTS = [
  {
    key: 'cardtype', label: 'Card Type', statusCol: 'CardTypeStatus',
    fields: [
      { col: 'CardType', label: 'Card Type', type: 'select', options: CARD_TYPES },
      { col: 'ParallelInsertVariation', label: 'Parallel/Insert Variation', type: 'text' },
      { col: 'InsertName', label: 'Insert Name', type: 'text' },
    ],
  },
  {
    key: 'settype', label: 'Set Type', statusCol: 'SetTypeStatus',
    fields: [
      { col: 'SetType', label: 'Set Type', type: 'text' },
      { col: 'Category', label: 'Category', type: 'text' },
    ],
  },
  {
    key: 'mfgbrand', label: 'Mfg / Brand', statusCol: 'MFGBrandStatus',
    fields: [
      { col: 'Manufacturer', label: 'Manufacturer', type: 'text' },
      { col: 'Brand', label: 'Brand', type: 'text' },
    ],
  },
]
const STATUS_COLS = ASPECTS.map(a => a.statusCol)

function StatusChip({ label, done }) {
  return (
    <span className="badge" title={`${label}: ${done ? 'Completed' : 'New'}`} style={{
      fontSize: '0.6rem', fontWeight: 700, padding: '0.1rem 0.4rem',
      background: done ? 'rgba(3,194,82,0.15)' : 'rgba(255,152,0,0.15)',
      color: done ? 'var(--green)' : 'var(--orange)',
    }}>{label} {done ? '✓' : '•'}</span>
  )
}

export default function SetEditor({ sport }) {
  const [rows, setRows]       = useState([])
  const [total, setTotal]     = useState(0)
  const [kpi, setKpi]         = useState(null)
  const [page, setPage]       = useState(1)
  const [perpage, setPerpage] = useState(50)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)
  const [filters, setFilters] = useState({ fsearch: '', fstatus: 'new' })
  const [applied, setApplied] = useState({ fsearch: '', fstatus: 'new' })
  const [editingId, setEditingId] = useState(null)   // row expanded for editing
  const [form, setForm]       = useState(null)
  const [saving, setSaving]   = useState(false)
  const [fadingOut, setFadingOut] = useState(new Set())

  const totalpages = Math.ceil(total / perpage)

  const fetchData = useCallback(() => {
    setLoading(true)
    const params = new URLSearchParams({ page, perpage, ...applied })
    fetch(`${API.BASE}/api/${sport.db}/seteditor/${sport.table}?${params}`)
      .then(r => r.json())
      .then(d => {
        if (d.error) throw new Error(d.error)
        setRows(d.rows); setTotal(d.total); setKpi(d.kpi); setLoading(false)
      })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [sport.db, sport.table, page, perpage, applied])

  useEffect(() => { fetchData() }, [fetchData])

  function toggleEditor(row) {
    if (editingId === row.id) { setEditingId(null); setForm(null); return }
    setEditingId(row.id); setForm({ ...row })
  }
  function closeEditor() { setEditingId(null); setForm(null) }
  function setField(col, value) { setForm(f => ({ ...f, [col]: value })) }

  const isDone = (row, col) => Number(row?.[col]) === 1 // tinyint 1/0 (#2088)

  async function save(row, markAllDone = false) {
    if (!form) return
    setSaving(true)
    const next = { ...form }
    if (markAllDone) STATUS_COLS.forEach(c => { next[c] = 1 })

    const editableCols = [...ASPECTS.flatMap(a => a.fields.map(f => f.col)), ...STATUS_COLS]
    const updates = editableCols
      .filter(col => (next[col] ?? '') !== (row[col] ?? ''))
      .map(col => ({ id: row.id, column: col, value: next[col] ?? '' }))

    if (updates.length === 0) { setSaving(false); closeEditor(); return }

    try {
      const res = await fetch(`${API.BASE}/api/${sport.db}/research/${sport.table}/batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ updates }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Save failed')

      setRows(r => r.map(x => x.id === row.id ? { ...x, ...next } : x))

      const fullyDone = STATUS_COLS.every(c => Number(next[c]) === 1)
      if (applied.fstatus === 'new' && fullyDone) {
        setFadingOut(s => new Set([...s, row.id]))
        setTimeout(() => {
          setRows(r => r.filter(x => x.id !== row.id))
          setFadingOut(s => { const n = new Set(s); n.delete(row.id); return n })
        }, 400)
      }
      closeEditor()
    } catch (err) {
      alert(err.message)
    } finally {
      setSaving(false)
    }
  }

  function handleApply() { setApplied({ ...filters }); setPage(1) }
  function handleClear() { const d = { fsearch: '', fstatus: 'new' }; setFilters(d); setApplied(d); setPage(1) }

  if (error) return <div className="opp-error">⚠️ {error}</div>

  return (
    <div>
      {/* KPIs */}
      {kpi && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.75rem', marginBottom: '1.25rem' }}>
          {[
            { label: '📦 Total Sets', value: kpi.totalSets, color: 'var(--blue)' },
            { label: '✅ Fully Done', value: kpi.fullyDone, color: 'var(--green)' },
            { label: '🃏 Card Type', value: kpi.cardTypeDone, color: 'var(--purple)' },
            { label: '📁 Set Type', value: kpi.setTypeDone, color: 'var(--orange)' },
            { label: '🏭 Mfg/Brand', value: kpi.mfgBrandDone, color: 'var(--blue)' },
          ].map(k => (
            <div key={k.label} style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.75rem', borderLeft: `3px solid ${k.color}` }}>
              <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em', marginBottom: '0.25rem' }}>{k.label}</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: k.color }}>{Number(k.value || 0).toLocaleString()}</div>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div data-tour="se-filters" className="opp-toolbar" style={{ marginBottom: '1rem', background: 'var(--card)', borderRadius: 'var(--radius)', border: '1px solid var(--border)', flexWrap: 'wrap' }}>
        <div style={{ flex: 2, minWidth: 180 }}>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Search Set Name</label>
          <input className="opp-search" placeholder="Search..." value={filters.fsearch} onChange={e => setFilters(f => ({ ...f, fsearch: e.target.value }))} onKeyDown={e => e.key === 'Enter' && handleApply()} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Status</label>
          <select className="opp-filter" value={filters.fstatus} onChange={e => setFilters(f => ({ ...f, fstatus: e.target.value }))}>
            <option value="new">Needs Work</option>
            <option value="done">Fully Done</option>
            <option value="">All</option>
          </select>
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Per Page</label>
          <select className="opp-filter" value={perpage} onChange={e => { setPerpage(Number(e.target.value)); setPage(1) }}>
            {[25, 50, 100, 200].map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end' }}>
          <button className="btn-save" onClick={handleApply}>Apply</button>
          <button className="btn-cancel" onClick={handleClear}>Clear</button>
        </div>
      </div>

      {/* List */}
      <div data-tour="se-table" className="opp-section">
        <div className="opp-table-wrap" style={{ maxHeight: '70vh' }}>
          {loading ? <div className="opp-loading">⏳ Loading...</div> : (
            <table className="opp-table">
              <thead className="sticky-header">
                <tr>
                  <th style={{ minWidth: 220 }}>Set Name</th>
                  <th style={{ width: 60 }}>Year</th>
                  <th style={{ minWidth: 140 }}>Card Type</th>
                  <th style={{ minWidth: 160 }}>Set Type / Category</th>
                  <th style={{ minWidth: 160 }}>Mfg / Brand</th>
                  <th style={{ minWidth: 190 }}>Status</th>
                  <th style={{ width: 80, textAlign: 'center' }}>Edit</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && <tr><td colSpan={7} className="opp-empty">No sets match the current filters.</td></tr>}
                {rows.map(row => {
                  const open = editingId === row.id
                  return (
                    <Fragment key={row.id}>
                      <tr style={{ opacity: fadingOut.has(row.id) ? 0 : 1, transition: 'opacity 0.4s ease', background: open ? 'rgba(2,113,235,0.06)' : undefined }}>
                        <td style={{ fontWeight: 500, fontSize: '0.85rem' }}>{row.SetName}</td>
                        <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{row.Year || '—'}</td>
                        <td style={{ fontSize: '0.8rem' }}>{row.CardType || '—'}{row.ParallelInsertVariation ? ` · ${row.ParallelInsertVariation}` : ''}</td>
                        <td style={{ fontSize: '0.8rem' }}>{[row.SetType, row.Category].filter(Boolean).join(' · ') || '—'}</td>
                        <td style={{ fontSize: '0.8rem' }}>{[row.Manufacturer, row.Brand].filter(Boolean).join(' · ') || '—'}</td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
                            <StatusChip label="CT" done={isDone(row, 'CardTypeStatus')} />
                            <StatusChip label="ST" done={isDone(row, 'SetTypeStatus')} />
                            <StatusChip label="MB" done={isDone(row, 'MFGBrandStatus')} />
                          </div>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <button className={open ? 'btn-cancel' : 'btn-save'} style={{ padding: '0.2rem 0.6rem', fontSize: '0.75rem' }} onClick={() => toggleEditor(row)}>
                            {open ? 'Close' : 'Edit'}
                          </button>
                        </td>
                      </tr>
                      {open && form && (
                        <tr className="set-editor-row">
                          <td colSpan={7} style={{ padding: '0.9rem 1rem', background: 'rgba(2,113,235,0.04)', borderTop: '2px solid var(--blue)' }}>
                            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'stretch' }}>
                              {ASPECTS.map(aspect => (
                                <div key={aspect.key} style={{ flex: '1 1 240px', minWidth: 220, border: '1px solid var(--border)', borderRadius: 'var(--radius)', background: 'var(--card)', overflow: 'hidden' }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.45rem 0.7rem', background: 'var(--gray-50)', borderBottom: '1px solid var(--border)' }}>
                                    <span style={{ fontWeight: 700, fontSize: '0.78rem' }}>{aspect.label}</span>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.72rem', cursor: 'pointer' }}>
                                      <input type="checkbox" checked={Number(form[aspect.statusCol]) === 1}
                                        onChange={e => setField(aspect.statusCol, e.target.checked ? 1 : 0)}
                                        style={{ width: 14, height: 14, minWidth: 14, minHeight: 14, margin: 0, accentColor: 'var(--blue)', cursor: 'pointer' }} />
                                      Done
                                    </label>
                                  </div>
                                  <div style={{ padding: '0.6rem 0.7rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                    {aspect.fields.map(f => (
                                      <div key={f.col}>
                                        <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.15rem' }}>{f.label}</label>
                                        {f.type === 'select' ? (
                                          <select className="opp-filter" style={{ width: '100%' }} value={form[f.col] || 'Base'} onChange={e => setField(f.col, e.target.value)}>
                                            {f.options.map(o => <option key={o} value={o}>{o}</option>)}
                                          </select>
                                        ) : (
                                          <input className="opp-search" style={{ width: '100%' }} value={form[f.col] ?? ''} onChange={e => setField(f.col, e.target.value)} />
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.85rem', alignItems: 'center' }}>
                              {row.Link && (
                                <button className="btn-cancel" style={{ fontSize: '0.78rem' }} onClick={() => window.open(row.Link, '_blank', 'width=1100,height=760,resizable,scrollbars')}>🔗 Link</button>
                              )}
                              <div style={{ flex: 1 }} />
                              <button className="btn-cancel" onClick={closeEditor} disabled={saving}>Cancel</button>
                              <button className="btn-save" onClick={() => save(row, false)} disabled={saving}>{saving ? 'Saving…' : '💾 Save'}</button>
                              <button className="btn-save" style={{ background: 'var(--green)' }} onClick={() => save(row, true)} disabled={saving}>{saving ? 'Saving…' : '✓ Save & All Done'}</button>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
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
