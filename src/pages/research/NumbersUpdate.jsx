import { useState, useEffect, useCallback } from 'react'
import EmptyState from '../../components/EmptyState'
import { SkeletonTable } from '../../components/Skeleton'
import DensityToggle from '../../components/DensityToggle'
import ResearchPanel from '../../components/ResearchPanel'
import AdvancedSearch from '../../components/AdvancedSearch'
import useDensity from '../../hooks/useDensity'
import useColResize from '../../hooks/useColResize.jsx'
import { API } from '../../config/api'

// Numbers Update = per-set card-attribute editor: Total Cards + Memorabilia /
// Rookie / Autograph / Serial counts (the only place these four are edited —
// Set Finder delegates them here). PriceInfo / PassFail were retired (idea 400).

function ConfirmDialog({ message, onConfirm, onCancel }) {
  return (
    <div className="panel-overlay" style={{ justifyContent: 'center', alignItems: 'center' }}>
      <div className="modal">
        <div className="modal-header"><h3>⚠️ Confirm Delete</h3></div>
        <div className="modal-body"><p>{message}</p></div>
        <div className="modal-footer">
          <button className="btn-cancel" onClick={onCancel}>Cancel</button>
          <button className="btn-save" style={{ background: 'var(--red)' }} onClick={onConfirm}>Delete</button>
        </div>
      </div>
    </div>
  )
}

function EditableNumber({ rowId, column, initialValue, onSave }) {
  const [val, setVal] = useState(initialValue ?? 0)
  const [status, setStatus] = useState(null)
  async function handleBlur() {
    const parsed = parseInt(val) || 0
    setVal(parsed)
    setStatus('saving')
    try { await onSave(rowId, column, parsed); setStatus('saved'); setTimeout(() => setStatus(null), 1000) }
    catch { setStatus('error'); setTimeout(() => setStatus(null), 1500) }
  }
  const bg = status === 'saving' ? 'rgba(2,113,235,0.08)' : status === 'error' ? 'rgba(229,62,62,0.12)' : 'var(--card)'
  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <input type="number" min="0" value={val} onChange={e => setVal(e.target.value)} onBlur={handleBlur}
        style={{ width: 75, textAlign: 'right', padding: '0.25rem 0.4rem', border: '1px solid var(--gray-200)', borderRadius: 4, fontSize: '0.8rem', background: bg, color: 'var(--text)', transition: 'background 0.3s' }} />
      {status === 'saved' && <span className="save-indicator">✓</span>}
    </div>
  )
}

export default function NumbersUpdate({ sport }) {
  const [rows, setRows]       = useState([])
  const [total, setTotal]     = useState(0)
  const [kpi, setKpi]         = useState(null)
  const [page, setPage]       = useState(1)
  const [perpage, setPerpage] = useState(100)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)
  const [filters, setFilters] = useState({ fcards: '', fsearch: '' })
  const [applied, setApplied] = useState({ fcards: '', fsearch: '' })
  const [sortCol, setSortCol] = useState('SetName')
  const [sortDir, setSortDir] = useState('asc')
  const [confirm, setConfirm] = useState(null)
  const [unsaved, setUnsaved] = useState(new Set())
  const [density, setDensity] = useDensity()
  const [researchSet, setResearchSet] = useState(null)
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [showKpi, setShowKpi] = useState(true)
  const { resizeHandle, colStyle } = useColResize({ SetName: 240, TotalCards: 90, Memorabilia: 70, Rookie: 70, Autograph: 70, Serial: 70 })

  const totalpages = Math.ceil(total / perpage)

  const fetchData = useCallback(() => {
    setLoading(true)
    const params = new URLSearchParams({ page, perpage, ...applied })
    fetch(`${API.BASE}/api/${sport.db}/numbers/${sport.table}?${params}`)
      .then(r => r.json())
      .then(d => {
        if (d.error) throw new Error(d.error)
        setRows(d.rows); setTotal(d.total); setKpi(d.kpi ?? null); setUnsaved(new Set()); setLoading(false)
      })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [sport.db, sport.table, page, perpage, applied])

  useEffect(() => { fetchData() }, [fetchData])

  async function saveField(id, column, value) {
    setUnsaved(s => new Set([...s, id]))
    const res = await fetch(`${API.BASE}/api/${sport.db}/research/${sport.table}/batch`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ updates: [{ id, column, value }], endpoint: 'numbers' }),
    })
    const raw = await res.json()
    if (!res.ok) throw new Error(raw.error)
    setRows(r => r.map(row => row.id === id ? { ...row, [column]: value } : row))
    setUnsaved(s => { const n = new Set(s); n.delete(id); return n })
  }

  // Delete goes through the real delete endpoint now (the old PassFail='Duplicate'
  // shortcut was removed with PassFail).
  async function deleteSet(id) {
    const res = await fetch(`${API.BASE}/api/${sport.db}/research/${sport.table}/delete`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: [id] }),
    })
    const data = await res.json()
    if (!res.ok) { window.alert(`Delete failed: ${data.error || ''}`); return }
    setRows(r => r.filter(row => row.id !== id))
    setTotal(t => Math.max(0, t - (data.deleted || 0)))
  }

  function handleSort(col) {
    if (sortCol === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortCol(col); setSortDir('asc') }
  }
  const sortedRows = [...rows].sort((a, b) => {
    const av = isNaN(a[sortCol]) ? (a[sortCol] ?? '') : Number(a[sortCol])
    const bv = isNaN(b[sortCol]) ? (b[sortCol] ?? '') : Number(b[sortCol])
    return sortDir === 'asc' ? (av > bv ? 1 : -1) : (av < bv ? 1 : -1)
  })

  function SortTh({ col, label, style = {} }) {
    return <th className="sortable" style={style} onClick={() => handleSort(col)}>{label} {sortCol === col ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}</th>
  }
  function handleApply() { setApplied({ ...filters }); setPage(1) }
  function handleClear() { const empty = { fcards: '', fsearch: '' }; setFilters(empty); setApplied(empty); setPage(1) }

  if (error) return <div className="opp-error">⚠️ {error}</div>

  return (
    <div>
      {researchSet && <ResearchPanel sport={sport} setName={researchSet} onClose={() => setResearchSet(null)} />}
      {confirm && (
        <ConfirmDialog
          message={`Delete "${confirm.setName}"? This permanently removes the set and cannot be undone.`}
          onConfirm={() => { deleteSet(confirm.id); setConfirm(null) }}
          onCancel={() => setConfirm(null)}
        />
      )}

      {kpi && (
        <div style={{ marginBottom: '1.25rem' }}>
          <button onClick={() => setShowKpi(s => !s)} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: showKpi ? '0.5rem' : 0, padding: 0 }}>
            <span style={{ transition: 'transform 0.2s', transform: showKpi ? 'rotate(90deg)' : 'rotate(0deg)', display: 'inline-block' }}>▶</span>
            KPI Dashboard
          </button>
          {showKpi && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.75rem' }}>
              {[
                { label: 'Total Sets', value: Number(kpi.totalSets).toLocaleString(), color: 'var(--blue)', icon: '📊' },
                { label: 'Total Cards', value: Number(kpi.totalCards).toLocaleString(), color: 'var(--purple)', icon: '🃏' },
              ].map(k => (
                <div key={k.label} style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.75rem', borderLeft: `3px solid ${k.color}` }}>
                  <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.5px', marginBottom: '0.25rem' }}>{k.icon} {k.label}</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700, color: k.color }}>{k.value}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.5rem' }}>
        <button onClick={() => setShowAdvanced(s => !s)}
          style={{ background: showAdvanced ? 'var(--blue)' : 'none', color: showAdvanced ? 'white' : 'var(--blue)', border: '1px solid var(--blue)', borderRadius: 'var(--radius)', padding: '0.25rem 0.6rem', fontSize: '0.75rem', cursor: 'pointer', fontWeight: 500 }}>
          {showAdvanced ? '✕ Close' : '🔎 Advanced Search'}
        </button>
      </div>
      {showAdvanced && (
        <AdvancedSearch
          fields={[
            { key: 'fsearch', label: 'Set Name', placeholder: 'Search set name...' },
            { key: 'fcards', label: 'Total Cards', options: [{ value: '0', label: '0 Cards' }, { value: 'gt0', label: '> 0 Cards' }] },
          ]}
          onApply={advFilters => { const nf = { fcards: '', fsearch: '', ...advFilters }; setFilters(nf); setApplied(nf); setPage(1) }}
          onClose={() => setShowAdvanced(false)}
        />
      )}

      <div data-tour="nu-filters" className="opp-toolbar" style={{ marginBottom: '1rem', background: 'var(--card)', borderRadius: 'var(--radius)', border: '1px solid var(--border)', flexWrap: 'wrap' }}>
        <div style={{ flex: 2, minWidth: 180 }}>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Search Set Name</label>
          <input className="opp-search" placeholder="Search..." value={filters.fsearch} onChange={e => setFilters(f => ({ ...f, fsearch: e.target.value }))} onKeyDown={e => e.key === 'Enter' && handleApply()} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Total Cards</label>
          <select className="opp-filter" value={filters.fcards} onChange={e => setFilters(f => ({ ...f, fcards: e.target.value }))}>
            <option value="">All</option>
            <option value="0">0</option>
            <option value="gt0">&gt; 0</option>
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
        <div style={{ marginLeft: 'auto', fontSize: '0.8rem', color: 'var(--text-muted)', alignSelf: 'flex-end' }}>
          {total.toLocaleString()} records
        </div>
      </div>

      <div data-tour="nu-table" className="opp-section">
        <div className="opp-toolbar-sticky">
          <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>{total.toLocaleString()} records</span>
          <div style={{ flex: 1 }} />
          <DensityToggle density={density} onChange={setDensity} />
        </div>
        <div className="opp-table-wrap" style={{ maxHeight: '65vh' }}>
          {loading ? <SkeletonTable rows={8} cols={8} /> : sortedRows.length === 0 ? (
            <EmptyState icon="🔍" title="No records found" message="Try adjusting your filters or clearing the search." />
          ) : (
            <table className={`opp-table table-density-${density}`}>
              <thead className="sticky-header">
                <tr>
                  <th data-col="SetName" className="frozen-col sortable" style={{ ...colStyle('SetName'), minWidth: 200, left: 0, background: 'var(--gray-50)', zIndex: 11 }} onClick={() => handleSort('SetName')}>
                    Set Name {sortCol === 'SetName' ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}{resizeHandle('SetName')}
                  </th>
                  <th data-col="TotalCards" className="sortable" style={colStyle('TotalCards')} onClick={() => handleSort('TotalCards')}>Total Cards {sortCol === 'TotalCards' ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}{resizeHandle('TotalCards')}</th>
                  <th data-col="Memorabilia" style={colStyle('Memorabilia')}>Mem{resizeHandle('Memorabilia')}</th>
                  <th data-col="Rookie" style={colStyle('Rookie')}>Rookie{resizeHandle('Rookie')}</th>
                  <th data-col="Autograph" style={colStyle('Autograph')}>Auto{resizeHandle('Autograph')}</th>
                  <th data-col="Serial" style={colStyle('Serial')}>Serial{resizeHandle('Serial')}</th>
                  <th style={{ textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {sortedRows.map(row => (
                  <tr key={row.id} style={{ outline: unsaved.has(row.id) ? '1px solid var(--blue)' : 'none' }}>
                    <td data-col="SetName" className="frozen-col" style={{ left: 0, background: 'var(--card)', fontWeight: 500, fontSize: '0.85rem' }}>
                      {unsaved.has(row.id) && <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--blue)', display: 'inline-block', marginRight: 6 }} />}
                      {row.SetName}
                    </td>
                    <td><EditableNumber rowId={row.id} column="TotalCards" initialValue={row.TotalCards} onSave={saveField} /></td>
                    <td><EditableNumber rowId={row.id} column="Memorabilia" initialValue={row.Memorabilia} onSave={saveField} /></td>
                    <td><EditableNumber rowId={row.id} column="Rookie" initialValue={row.Rookie} onSave={saveField} /></td>
                    <td><EditableNumber rowId={row.id} column="Autograph" initialValue={row.Autograph} onSave={saveField} /></td>
                    <td><EditableNumber rowId={row.id} column="Serial" initialValue={row.Serial} onSave={saveField} /></td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: '0.3rem', justifyContent: 'center' }}>
                        <button className="btn-cancel" style={{ padding: '0.15rem 0.45rem', fontSize: '0.65rem' }} onClick={() => setResearchSet(row.SetName)} title="Research this set">🔍</button>
                        {row.Link
                          ? <button className="btn-save" style={{ padding: '0.15rem 0.45rem', fontSize: '0.7rem' }} onClick={() => window.open(row.Link, '_blank', 'width=1200,height=800')}>Open</button>
                          : <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>—</span>}
                        <button className="btn-cancel" style={{ padding: '0.15rem 0.45rem', fontSize: '0.7rem', color: 'var(--red)' }} onClick={() => setConfirm({ id: row.id, setName: row.SetName })} title="Delete this set">🗑</button>
                      </div>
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
