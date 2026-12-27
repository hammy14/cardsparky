import { useState, useEffect, useCallback, useRef, Fragment } from 'react'
import { useAuth } from '../../context/AuthContext'
import { API } from '../../config/api'
import { SkeletonKpis, SkeletonTable } from '../../components/Skeleton'
import { fcur, fnum, fpct } from './_shared/formatters'
import { getMappingStatusBadge } from './_shared/mappingStatus'
import { downloadCSV } from './_shared/csv'
import { stableSort } from './_shared/sort'
import SortableHeader from './_shared/SortableHeader'
import Pagination from './_shared/Pagination'

function exportCSV(rows, totalCards, groupKey = 'PurchaseName', groupLabel = 'Purchase Name') {
  const headers = [groupLabel, 'Total Cards', '%', 'Mapping %', 'Total Value', 'Total Cost', 'Profit/Loss', 'Avg Value', 'Avg Cost']
  const data = rows.map(r => {
    const pct    = totalCards > 0 ? (r.TotalCards / totalCards * 100).toFixed(1) : 0
    const avg    = r.TotalCards > 0 ? r.TotalValue / r.TotalCards : 0
    const avgCost = r.TotalCards > 0 ? r.TotalCost / r.TotalCards : 0
    const pl     = r.TotalValue - r.TotalCost
    return [r[groupKey] || `(No ${groupLabel})`, r.TotalCards, pct + '%', (r.CompletionPercentage ?? 0) + '%', fcur(r.TotalValue), fcur(r.TotalCost), fcur(pl), fcur(avg), fcur(avgCost)]
  })
  downloadCSV(`${groupKey === 'ProductType' ? 'product_type' : 'purchase_name'}_summary.csv`, headers, data)
}

export default function PurchaseNameSummary() {
  const { currentUser } = useAuth()
  const owner = currentUser?.owner ?? currentUser?.name ?? ''

  const [rows, setRows]       = useState([])
  const [totals, setTotals]   = useState(null)
  const [mapping, setMapping] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)
  const [sortCol, setSortCol] = useState('PurchaseName')
  const [sortDir, setSortDir] = useState('asc')
  const [page, setPage] = useState(1)
  const [perpage, setPerpage] = useState(50)
  const [search, setSearch] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  // Second view (#2692): group by Purchase Name (default) or by Product Type.
  const [view, setView] = useState('purchase') // 'purchase' | 'producttype'
  const groupKey = view === 'producttype' ? 'ProductType' : 'PurchaseName'
  const groupLabel = view === 'producttype' ? 'Product Type' : 'Purchase Name'
  // Expandable carrot (#2691): per-purchase drill-in with editable cards.
  const [expanded, setExpanded] = useState({}) // { [purchaseName]: { loading, rows, error } }
  const expandedRef = useRef(expanded)
  useEffect(() => { expandedRef.current = expanded }, [expanded])

  const toggleExpand = useCallback(async (name) => {
    if (!name) return
    if (expandedRef.current[name]) { // collapse
      setExpanded(prev => { const next = { ...prev }; delete next[name]; return next })
      return
    }
    setExpanded(prev => ({ ...prev, [name]: { loading: true, rows: [], error: null } }))
    try {
      const params = new URLSearchParams({ owner, name })
      const r = await fetch(`${API.MYCARDS}/by-purchase?${params}`)
      const d = await r.json()
      if (!r.ok) throw new Error(d.error || 'Failed to load cards')
      setExpanded(prev => (prev[name] ? { ...prev, [name]: { loading: false, rows: d.rows || [], error: null } } : prev))
    } catch (e) {
      setExpanded(prev => (prev[name] ? { ...prev, [name]: { loading: false, rows: [], error: e.message } } : prev))
    }
  }, [owner])

  // Inline-save one field on a card, then reflect it in the expanded group.
  const saveCardField = useCallback(async (name, cardId, column, value) => {
    try {
      const r = await fetch(`${API.MYCARDS}/individual/${cardId}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ column, value, owner }),
      })
      if (!r.ok) { const d = await r.json().catch(() => ({})); throw new Error(d.error || 'Save failed') }
      setExpanded(prev => {
        const grp = prev[name]; if (!grp) return prev
        return { ...prev, [name]: { ...grp, rows: grp.rows.map(c => c.ID === cardId ? { ...c, [column]: value } : c) } }
      })
    } catch (e) { setError(e.message) }
  }, [owner])

  const fetchData = useCallback(() => {
    if (!owner) return
    setLoading(true)
    setError(null)
    const params = new URLSearchParams({ owner })
    if (appliedSearch) params.set('search', appliedSearch)
    const endpoint = view === 'producttype' ? 'producttype-summary' : 'purchase-summary'
    fetch(`${API.MYCARDS}/${endpoint}?${params}`)
      .then(r => r.json())
      .then(d => {
        if (d.error) throw new Error(d.error)
        setRows(d.rows)
        setTotals(d.totals)
        setMapping(d.mapping)
        setLoading(false)
      })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [owner, appliedSearch, view])

  useEffect(() => { fetchData() }, [fetchData])

  function handleSort(col) {
    if (sortCol === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortCol(col); setSortDir('asc') }
  }

  function handleApplySearch() { setAppliedSearch(search.trim()); setPage(1) }
  function handleClearSearch() { setSearch(''); setAppliedSearch(''); setPage(1) }

  // Filtering now happens server-side (#2062) so this mirrors PlayerSummary and
  // scales for large collections; `rows` is already the filtered set.
  const filteredRows = rows

  // KPI/footer totals reflect the active filter
  const totalCards = filteredRows.reduce((s, r) => s + Number(r.TotalCards ?? 0), 0)
  const totalValue = filteredRows.reduce((s, r) => s + Number(r.TotalValue ?? 0), 0)
  const totalCost  = filteredRows.reduce((s, r) => s + Number(r.TotalCost ?? 0), 0)
  const totalPL    = totalValue - totalCost
  const mappedSum  = filteredRows.reduce((s, r) => s + Number(r.MappedCards ?? 0), 0)
  // reduce (not Math.max(...spread)) so a large array can't overflow the stack (#2051)
  const maxValue   = filteredRows.reduce((mx, r) => Math.max(mx, Number(r.TotalValue ?? 0)), 0)
  const collectionCompletion = totalCards > 0 ? Math.round((mappedSum / totalCards) * 100) : 0

  const sortedRows = stableSort(filteredRows, sortCol, sortDir)

  const totalPages = Math.ceil(sortedRows.length / perpage)
  const paginatedRows = sortedRows.slice((page - 1) * perpage, page * perpage)

  function SortTh({ col, label, style = {} }) {
    return <SortableHeader col={col} label={label} sortCol={sortCol} sortDir={sortDir} onSort={handleSort} style={style} />
  }

  if (!owner)        return <div className="opp-empty">No user logged in.</div>
  if (loading)       return <div><SkeletonKpis count={5} /><SkeletonTable rows={8} cols={6} /></div>
  if (error)         return <div className="opp-error" role="alert">⚠️ {error}</div>
  if (!rows.length)  return <div className="opp-empty">No card data found for {owner}.</div>

  return (
    <div>
      {/* KPI Cards */}
      <div className="kpi-grid" style={{ marginBottom: '1.5rem', opacity: loading ? 0.6 : 1, transition: 'opacity 0.3s ease' }}>
        {[
          { label: 'Total Cards',   value: fnum(totalCards),  accent: 'var(--blue)' },
          { label: 'Total Value',   value: fcur(totalValue),  accent: 'var(--green)' },
          { label: 'Total Cost',    value: fcur(totalCost),   accent: 'var(--orange)' },
          { label: 'Profit / Loss', value: fcur(totalPL),     accent: totalPL >= 0 ? 'var(--green)' : 'var(--red)' },
          { label: 'Avg Value',     value: fcur(totalCards > 0 ? totalValue / totalCards : 0), accent: 'var(--purple)' },
          { label: view === 'producttype' ? 'Product Types' : 'Purchases', value: fnum(filteredRows.length), accent: 'var(--blue)' },
          { label: 'Collection %',  value: fpct(collectionCompletion), accent: collectionCompletion >= 80 ? 'var(--green)' : collectionCompletion >= 50 ? 'var(--orange)' : 'var(--red)' },
          ...(mapping ? [{ label: 'Mapped Cards', value: fnum(mappedSum), accent: 'var(--blue)' }] : []),
        ].map(k => (
          <div key={k.label} className="kpi-card" style={{ position: 'relative' }}>
            <div className="kpi-accent" style={{ background: k.accent }} />
            <div className="kpi-content">
              <span className="kpi-value">{k.value}</span>
              <span className="kpi-label">{k.label}</span>
            </div>
          </div>
        ))}
      </div>

      {/* View toggle: group by Purchase Name or Product Type (#2692) */}
      <div style={{ display: 'inline-flex', background: 'var(--gray-50, #f1f2f6)', borderRadius: 10, padding: 3, gap: 2, marginBottom: '1rem' }}>
        {[{ v: 'purchase', label: 'By Purchase' }, { v: 'producttype', label: 'By Product Type' }].map(o => (
          <button
            key={o.v}
            onClick={() => { if (view !== o.v) { setView(o.v); setSortCol(o.v === 'producttype' ? 'TotalValue' : 'PurchaseName'); setExpanded({}); setPage(1) } }}
            style={{ padding: '0.35rem 0.8rem', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: '0.82rem', fontWeight: 600, background: view === o.v ? 'var(--card)' : 'transparent', color: view === o.v ? 'var(--text)' : 'var(--text-muted)', boxShadow: view === o.v ? '0 1px 3px rgba(0,0,0,0.08)' : 'none' }}
          >{o.label}</button>
        ))}
      </div>

      {/* Search + Export */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', gap: '0.75rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <input
            type="text"
            placeholder={`Search ${groupLabel.toLowerCase()}...`}
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') handleApplySearch() }}
            style={{ padding: '0.4rem 0.8rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)', background: 'var(--card)', color: 'var(--text)', fontSize: '0.85rem', minWidth: 200 }}
          />
          <button onClick={handleApplySearch} style={{ padding: '0.4rem 0.8rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)', background: 'var(--blue)', color: 'white', fontSize: '0.85rem', cursor: 'pointer', fontWeight: 600 }}>Search</button>
          {appliedSearch && (
            <button onClick={handleClearSearch} style={{ padding: '0.4rem 0.8rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)', background: 'var(--card)', color: 'var(--text)', fontSize: '0.85rem', cursor: 'pointer' }}>Clear</button>
          )}
          {appliedSearch && <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{filteredRows.length} match{filteredRows.length === 1 ? '' : 'es'}</span>}
        </div>
        <button className="btn-save" onClick={() => exportCSV(filteredRows, totalCards, groupKey, groupLabel)}>⬇ Export CSV</button>
      </div>

      {/* Table */}
      <div className="opp-section" style={{ opacity: loading ? 0.6 : 1, transition: 'opacity 0.3s ease', pointerEvents: loading ? 'none' : 'auto' }}>
        <div className="opp-table-wrap">
          <table className="opp-table">
            <thead className="sticky-header">
              <tr>
                <SortTh col={groupKey} label={groupLabel} style={{ minWidth: 180 }} />
                <SortTh col="TotalCards"   label="Total Cards"   style={{ textAlign: 'right' }} />
                <th style={{ textAlign: 'right' }}>% of Collection</th>
                <th style={{ minWidth: 140 }}>Mapping %</th>
                <th style={{ minWidth: 120 }}>Status</th>
                <SortTh col="TotalValue"   label="Total Value"   style={{ textAlign: 'right' }} />
                <SortTh col="TotalCost"    label="Total Cost"    style={{ textAlign: 'right' }} />
                <th style={{ textAlign: 'right' }}>Profit / Loss</th>
                <th style={{ textAlign: 'right' }}>Avg Value</th>
                <th style={{ textAlign: 'right' }}>Avg Cost</th>
              </tr>
            </thead>
            <tbody>
              {paginatedRows.map((row, i) => {
                const pct      = totalCards > 0 ? (row.TotalCards / totalCards * 100) : 0
                const avgValue = row.TotalCards > 0 ? row.TotalValue / row.TotalCards : 0
                const avgCost  = row.TotalCards > 0 ? row.TotalCost  / row.TotalCards : 0
                const pl       = Number(row.TotalValue) - Number(row.TotalCost)
                const isTop    = Number(row.TotalValue) === maxValue
                const status   = getMappingStatusBadge(row.CompletionPercentage)
                const gkVal    = row[groupKey]
                const grp      = view === 'purchase' ? expanded[gkVal] : null
                const isExp    = !!grp

                return (
                  <Fragment key={i}>
                  <tr style={{ background: isTop ? 'rgba(3,194,82,0.06)' : undefined }}>
                    <td style={{ fontWeight: 600 }}>
                      {view === 'purchase' && gkVal ? (
                        <button
                          type="button"
                          onClick={() => toggleExpand(gkVal)}
                          aria-expanded={isExp}
                          title={isExp ? 'Collapse' : 'Expand to view & edit cards'}
                          style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text-muted)', marginRight: '0.3rem', fontSize: '0.8rem' }}
                        >{isExp ? '▾' : '▸'}</button>
                      ) : null}
                      {isTop && <span style={{ marginRight: '0.4rem' }}>🏆</span>}
                      {gkVal || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>(No {groupLabel})</span>}
                    </td>
                    <td style={{ textAlign: 'right', color: 'var(--blue)', fontWeight: 600 }}>{fnum(row.TotalCards)}</td>
                    <td style={{ textAlign: 'right', fontSize: '0.75rem', color: 'var(--text-muted)' }}>{fpct(pct)}</td>
                    <td><span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{fpct(row.CompletionPercentage)}</span></td>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.3rem 0.6rem', background: status.bg, color: status.color, borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600, whiteSpace: 'nowrap' }} title={`${status.label}: ${row.CompletionPercentage}%`}>
                        <span>{status.icon}</span>
                        <span>{status.label}</span>
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', color: 'var(--green)', fontWeight: 600 }}>{fcur(row.TotalValue)}</td>
                    <td style={{ textAlign: 'right', color: 'var(--text-muted)' }}>{fcur(row.TotalCost)}</td>
                    <td style={{ textAlign: 'right', fontWeight: 600, color: pl >= 0 ? 'var(--green)' : 'var(--red)' }}>{pl >= 0 ? '+' : ''}{fcur(pl)}</td>
                    <td style={{ textAlign: 'right' }}>{fcur(avgValue)}</td>
                    <td style={{ textAlign: 'right', color: 'var(--text-muted)' }}>{fcur(avgCost)}</td>
                  </tr>
                  {isExp && (
                    <tr>
                      <td colSpan={10} style={{ background: 'var(--gray-50, #f7f8fb)', padding: '0.5rem 0.75rem' }}>
                        {grp.loading ? <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Loading cards…</span>
                          : grp.error ? <span className="opp-error">⚠️ {grp.error}</span>
                          : grp.rows.length === 0 ? <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No cards.</span>
                          : (
                          <table className="opp-table" style={{ width: '100%', fontSize: '0.8rem' }}>
                            <thead>
                              <tr>
                                <th style={{ textAlign: 'left' }}>Card</th>
                                <th style={{ textAlign: 'left' }}>Sport</th>
                                <th style={{ textAlign: 'left', minWidth: 130 }}>Product Type</th>
                                <th style={{ textAlign: 'right' }}>Qty</th>
                                <th style={{ textAlign: 'right' }}>Cost</th>
                                <th style={{ textAlign: 'right' }}>Value</th>
                                <th style={{ textAlign: 'left' }}>Grade</th>
                              </tr>
                            </thead>
                            <tbody>
                              {grp.rows.map(c => (
                                <tr key={c.ID}>
                                  <td>{[c.Year, c.Card, c.Name].filter(Boolean).join(' ')}{c.Number ? ` #${c.Number}` : ''}</td>
                                  <td>{c.Sport || '—'}</td>
                                  <td><input type="text" defaultValue={c.ProductType || ''} onBlur={e => { const v = e.target.value; if (v !== (c.ProductType || '')) saveCardField(gkVal, c.ID, 'ProductType', v) }} style={{ width: '100%', padding: '0.2rem 0.35rem', border: '1px solid var(--border)', borderRadius: 4, background: 'var(--card)', color: 'var(--text)', fontSize: '0.78rem' }} /></td>
                                  <td style={{ textAlign: 'right' }}><input type="number" min="0" defaultValue={c.Qty ?? 1} onBlur={e => { const v = parseInt(e.target.value) || 0; if (v !== Number(c.Qty)) saveCardField(gkVal, c.ID, 'Qty', v) }} style={{ width: 60, textAlign: 'right', padding: '0.2rem 0.35rem', border: '1px solid var(--border)', borderRadius: 4, background: 'var(--card)', color: 'var(--text)', fontSize: '0.78rem' }} /></td>
                                  <td style={{ textAlign: 'right' }}><input type="number" step="0.01" min="0" defaultValue={Number(c.Cost ?? 0)} onBlur={e => { const v = parseFloat(e.target.value) || 0; if (v !== Number(c.Cost)) saveCardField(gkVal, c.ID, 'Cost', v) }} style={{ width: 80, textAlign: 'right', padding: '0.2rem 0.35rem', border: '1px solid var(--border)', borderRadius: 4, background: 'var(--card)', color: 'var(--text)', fontSize: '0.78rem' }} /></td>
                                  <td style={{ textAlign: 'right' }}><input type="number" step="0.01" min="0" defaultValue={Number(c.UngradedPrice ?? 0)} onBlur={e => { const v = parseFloat(e.target.value) || 0; if (v !== Number(c.UngradedPrice)) saveCardField(gkVal, c.ID, 'UngradedPrice', v) }} style={{ width: 80, textAlign: 'right', padding: '0.2rem 0.35rem', border: '1px solid var(--border)', borderRadius: 4, background: 'var(--card)', color: 'var(--text)', fontSize: '0.78rem' }} /></td>
                                  <td><input type="text" defaultValue={c.Grade || ''} onBlur={e => { const v = e.target.value; if (v !== (c.Grade || '')) saveCardField(gkVal, c.ID, 'Grade', v) }} style={{ width: 70, padding: '0.2rem 0.35rem', border: '1px solid var(--border)', borderRadius: 4, background: 'var(--card)', color: 'var(--text)', fontSize: '0.78rem' }} /></td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </td>
                    </tr>
                  )}
                  </Fragment>
                )
              })}
            </tbody>

            <tfoot>
              <tr style={{ fontWeight: 700, background: 'rgba(2,113,235,0.06)' }}>
                <td>Totals</td>
                <td style={{ textAlign: 'right', color: 'var(--blue)' }}>{fnum(totalCards)}</td>
                <td style={{ textAlign: 'right' }}>100%</td>
                <td style={{ textAlign: 'right', color: collectionCompletion >= 80 ? 'var(--green)' : collectionCompletion >= 50 ? 'var(--orange)' : 'var(--red)' }}>{fpct(collectionCompletion)}</td>
                <td></td>
                <td style={{ textAlign: 'right', color: 'var(--green)' }}>{fcur(totalValue)}</td>
                <td style={{ textAlign: 'right' }}>{fcur(totalCost)}</td>
                <td style={{ textAlign: 'right', color: totalPL >= 0 ? 'var(--green)' : 'var(--red)' }}>{totalPL >= 0 ? '+' : ''}{fcur(totalPL)}</td>
                <td style={{ textAlign: 'right' }}>{fcur(totalCards > 0 ? totalValue / totalCards : 0)}</td>
                <td style={{ textAlign: 'right' }}>{fcur(totalCards > 0 ? totalCost / totalCards : 0)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <Pagination
          page={page}
          totalPages={totalPages}
          perpage={perpage}
          onPage={setPage}
          onPerpage={n => { setPerpage(n); setPage(1) }}
        />
      </div>
    </div>
  )
}
