import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../../context/AuthContext'
import { API } from '../../config/api'
import { SkeletonKpis, SkeletonTable } from '../../components/Skeleton'
import { fcur, fnum, fpct } from './_shared/formatters'
import { getMappingStatusBadge } from './_shared/mappingStatus'
import { downloadCSV } from './_shared/csv'
import { stableSort } from './_shared/sort'
import SortableHeader from './_shared/SortableHeader'
import Pagination from './_shared/Pagination'
import { ALL_SPORTS } from '../../constants/cardFields'

// Single source of truth for sport options (shared with Add Cards / Individual
// Cards) so the dropdowns can't drift. Sorted for display.
const SPORTS = [...ALL_SPORTS].sort()

function exportCSV(rows, totalCards) {
  const headers = ['Player Name', 'Total Cards', '%', 'Mapping %', 'Total Value', 'Total Cost', 'Profit/Loss', 'Avg Value', 'Avg Cost']
  const data = rows.map(r => {
    const pct    = totalCards > 0 ? (r.TotalCards / totalCards * 100).toFixed(1) : 0
    const avg    = r.TotalCards > 0 ? r.TotalValue / r.TotalCards : 0
    const avgCost = r.TotalCards > 0 ? r.TotalCost / r.TotalCards : 0
    const pl     = r.TotalValue - r.TotalCost
    return [r.Name || '(No Name)', r.TotalCards, pct + '%', (r.CompletionPercentage ?? 0) + '%', fcur(r.TotalValue), fcur(r.TotalCost), fcur(pl), fcur(avg), fcur(avgCost)]
  })
  downloadCSV('player_summary.csv', headers, data)
}

export default function PlayerSummary() {
  const { currentUser } = useAuth()
  const owner = currentUser?.owner ?? currentUser?.name ?? ''

  const [rows, setRows]       = useState([])
  const [totals, setTotals]   = useState(null)
  const [mapping, setMapping] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState(null)
  const [sortCol, setSortCol] = useState('Name')
  const [sortDir, setSortDir] = useState('asc')
  const [page, setPage] = useState(1)
  const [perpage, setPerpage] = useState(50)
  const [sport, setSport] = useState(() => localStorage.getItem('cs_player_summary_sport') || '')
  const [nameSearch, setNameSearch] = useState('')
  const [appliedName, setAppliedName] = useState('')

  // Persist the selected sport so it's remembered across visits
  useEffect(() => {
    if (sport) localStorage.setItem('cs_player_summary_sport', sport)
  }, [sport])

  const fetchData = useCallback(() => {
    if (!owner || !sport) return
    setLoading(true)
    setError(null)
    const params = new URLSearchParams({ owner, sport })
    if (appliedName) params.set('name', appliedName)
    fetch(`${API.MYCARDS}/player-summary?${params}`)
      .then(r => r.json())
      .then(d => {
        if (d.error) throw new Error(d.error)
        setRows(d.rows)
        setTotals(d.totals)
        setMapping(d.mapping)
        setLoading(false)
      })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [owner, sport, appliedName])

  useEffect(() => { fetchData() }, [fetchData])

  function handleSort(col) {
    if (sortCol === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortCol(col); setSortDir('asc') }
  }

  const totalCards = Number(totals?.TotalCards ?? 0)
  const totalValue = Number(totals?.TotalValue ?? 0)
  const totalCost  = Number(totals?.TotalCost ?? 0)
  const totalPL    = totalValue - totalCost
  // reduce (not Math.max(...spread)) so a large array can't overflow the stack (#2051)
  const maxValue   = rows.reduce((mx, r) => Math.max(mx, Number(r.TotalValue ?? 0)), 0)
  const collectionCompletion = mapping ? mapping.percentage : 0

  const sortedRows = stableSort(rows, sortCol, sortDir)

  const totalPages = Math.ceil(sortedRows.length / perpage)
  const paginatedRows = sortedRows.slice((page - 1) * perpage, page * perpage)

  function SortTh({ col, label, style = {} }) {
    return <SortableHeader col={col} label={label} sortCol={sortCol} sortDir={sortDir} onSort={handleSort} style={style} />
  }

  if (!owner) return <div className="opp-empty">No user logged in.</div>

  return (
    <div>
      {/* Sport Filter & Search — kept on one row; each group stays intact and wraps as a unit on narrow screens */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
          <label style={{ fontWeight: 600, fontSize: '0.9rem' }}>Sport:</label>
          <select
            value={sport}
            onChange={e => { setSport(e.target.value); setPage(1); setAppliedName(''); setNameSearch('') }}
            style={{ padding: '0.4rem 0.8rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)', background: 'var(--card)', color: 'var(--text)', fontSize: '0.85rem', minWidth: 160 }}
          >
            <option value="">— Select Sport —</option>
            <option value="All">All Sports</option>
            {SPORTS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        {sport && (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
            <label style={{ fontWeight: 600, fontSize: '0.9rem' }}>Search:</label>
            <input
              type="text"
              placeholder="Player name..."
              value={nameSearch}
              onChange={e => setNameSearch(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { setAppliedName(nameSearch); setPage(1) } }}
              style={{ padding: '0.4rem 0.8rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)', background: 'var(--card)', color: 'var(--text)', fontSize: '0.85rem', minWidth: 180 }}
            />
            <button
              onClick={() => { setAppliedName(nameSearch); setPage(1) }}
              style={{ padding: '0.4rem 0.8rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)', background: 'var(--blue)', color: 'white', fontSize: '0.85rem', cursor: 'pointer', fontWeight: 600 }}
            >
              Search
            </button>
            {appliedName && (
              <button
                onClick={() => { setNameSearch(''); setAppliedName(''); setPage(1) }}
                style={{ padding: '0.4rem 0.8rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)', background: 'var(--card)', color: 'var(--text)', fontSize: '0.85rem', cursor: 'pointer' }}
              >
                Clear
              </button>
            )}
          </div>
        )}
      </div>

      {!sport && <div className="opp-empty">Select a sport to view player summary.</div>}

      {sport && loading && <><SkeletonKpis count={5} /><SkeletonTable rows={8} cols={6} /></>}
      {sport && error && <div className="opp-error" role="alert">⚠️ {error}</div>}
      {sport && !loading && !error && !rows.length && <div className="opp-empty">No card data found for {sport}.</div>}

      {sport && !loading && !error && rows.length > 0 && (
        <>
          {/* KPI Cards */}
          <div className="kpi-grid" style={{ marginBottom: '1.5rem' }}>
            {[
              { label: 'Total Cards',   value: fnum(totalCards),  accent: 'var(--blue)' },
              { label: 'Total Value',   value: fcur(totalValue),  accent: 'var(--green)' },
              { label: 'Total Cost',    value: fcur(totalCost),   accent: 'var(--orange)' },
              { label: 'Profit / Loss', value: fcur(totalPL),     accent: totalPL >= 0 ? 'var(--green)' : 'var(--red)' },
              { label: 'Avg Value',     value: fcur(totalCards > 0 ? totalValue / totalCards : 0), accent: 'var(--purple)' },
              { label: 'Players',       value: fnum(rows.length), accent: 'var(--blue)' },
              { label: 'Collection %',  value: fpct(collectionCompletion), accent: collectionCompletion >= 80 ? 'var(--green)' : collectionCompletion >= 50 ? 'var(--orange)' : 'var(--red)' },
              ...(mapping ? [{ label: 'Mapped Cards', value: fnum(mapping.mapped_cards), accent: 'var(--blue)' }] : []),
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

          {/* Export */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
            <button className="btn-save" onClick={() => exportCSV(rows, totalCards)}>⬇ Export CSV</button>
          </div>

          {/* Table */}
          <div className="opp-section">
            <div className="opp-table-wrap">
              <table className="opp-table">
                <thead className="sticky-header">
                  <tr>
                    <SortTh col="Name"       label="Player Name"  style={{ minWidth: 180 }} />
                    <SortTh col="TotalCards"  label="Total Cards"  style={{ textAlign: 'right' }} />
                    <th style={{ textAlign: 'right' }}>% of Collection</th>
                    <th style={{ minWidth: 140 }}>Mapping %</th>
                    <th style={{ minWidth: 120 }}>Status</th>
                    <SortTh col="TotalValue" label="Total Value"  style={{ textAlign: 'right' }} />
                    <SortTh col="TotalCost"  label="Total Cost"   style={{ textAlign: 'right' }} />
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

                    return (
                      <tr key={i} style={{ background: isTop ? 'rgba(3,194,82,0.06)' : undefined }}>
                        <td style={{ fontWeight: 600 }}>
                          {isTop && <span style={{ marginRight: '0.4rem' }}>🏆</span>}
                          {row.Name || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>(No Name)</span>}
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
                    )
                  })}
                </tbody>

                <tfoot>
                  <tr style={{ fontWeight: 700, background: 'rgba(2,113,235,0.06)' }}>
                    <td>Totals</td>
                    <td style={{ textAlign: 'right', color: 'var(--blue)' }}>{fnum(totalCards)}</td>
                    <td style={{ textAlign: 'right' }}>100%</td>
                    <td style={{ textAlign: 'right', color: mapping?.percentage >= 80 ? 'var(--green)' : mapping?.percentage >= 50 ? 'var(--orange)' : 'var(--red)' }}>{mapping ? fpct(mapping.percentage) : '—'}</td>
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
        </>
      )}
    </div>
  )
}
