import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../../context/AuthContext'
import { API } from '../../config/api'
import { SkeletonKpis, SkeletonTable } from '../../components/Skeleton'
import { getSportImage } from '../../utils/sportImages'
import { fcur, fnum, fpct } from './_shared/formatters'
import { getMappingStatusBadge, statusLabel } from './_shared/mappingStatus'
import { downloadCSV } from './_shared/csv'
import { stableSort } from './_shared/sort'
import SortableHeader from './_shared/SortableHeader'
import Pagination from './_shared/Pagination'
import CollectionInsights from './_shared/CollectionInsights'

function exportCSV(rows, totalCards) {
  const headers = ['Sport', 'Total Cards', '%', 'Mapping %', 'Status', 'Total Value', 'Total Cost', 'Profit/Loss', 'Avg Value', 'Avg Cost']
  const data = rows.map(r => {
    const pct    = totalCards > 0 ? (r.TotalCards / totalCards * 100).toFixed(1) : 0
    const avg    = r.TotalCards > 0 ? r.TotalValue / r.TotalCards : 0
    const avgCost = r.TotalCards > 0 ? r.TotalCost / r.TotalCards : 0
    const pl     = r.TotalValue - r.TotalCost
    const mapPct = r.CompletionPercentage ?? 0
    return [r.Sport, r.TotalCards, pct + '%', mapPct + '%', statusLabel(mapPct), fcur(r.TotalValue), fcur(r.TotalCost), fcur(pl), fcur(avg), fcur(avgCost)]
  })
  downloadCSV('all_card_summary.csv', headers, data)
}

// URL state helpers (mirror IndividualCards)
function getUrlState() {
  const url = new URL(window.location)
  return {
    sort: url.searchParams.get('sumsort') || 'Sport',
    dir: url.searchParams.get('sumdir') || 'asc',
    page: parseInt(url.searchParams.get('sumpage')) || 1,
  }
}

function writeUrlState({ sort, dir, page }) {
  const url = new URL(window.location)
  const set = (k, v, def) => { if (v && v !== def) url.searchParams.set(k, v); else url.searchParams.delete(k) }
  set('sumsort', sort, 'Sport')
  set('sumdir', dir, 'asc')
  set('sumpage', page > 1 ? String(page) : null, null)
  window.history.replaceState({}, '', url.toString())
}

export default function AllCardSummary({ onSelectSport }) {
  const { currentUser } = useAuth()
  const owner = currentUser?.owner ?? currentUser?.name ?? ''

  const urlState = getUrlState()
  const [rows, setRows]       = useState([])
  const [totals, setTotals]   = useState(null)
  const [mapping, setMapping] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)
  const [sortCol, setSortCol] = useState(urlState.sort)
  const [sortDir, setSortDir] = useState(urlState.dir)
  const [lastUpdated, setLastUpdated] = useState({})
  const [page, setPage] = useState(urlState.page)
  const [perpage, setPerpage] = useState(50)

  // Persist sort/page state to URL for shareable/restorable views
  useEffect(() => {
    writeUrlState({ sort: sortCol, dir: sortDir, page })
  }, [sortCol, sortDir, page])

  const fetchData = useCallback(() => {
    if (!owner) return
    setLoading(true)
    setError(null)
    fetch(`${API.MYCARDS}/summary?owner=${encodeURIComponent(owner)}`)
      .then(r => r.json())
      .then(d => {
        if (d.error) throw new Error(d.error)
        setRows(d.rows)
        setTotals(d.totals)
        setMapping(d.mapping)
        // Build last updated map from rows
        const updated = {}
        d.rows.forEach(row => {
          if (row.LastUpdated) {
            updated[row.Sport] = new Date(row.LastUpdated)
          }
        })
        setLastUpdated(updated)
        setLoading(false)
      })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [owner])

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

  function formatLastUpdated(date) {
    if (!date) return '—'
    try {
      const now = new Date()
      const diff = now - date
      const days = Math.floor(diff / (1000 * 60 * 60 * 24))
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
      
      if (days > 0) return `${days}d ago`
      if (hours > 0) return `${hours}h ago`
      if (minutes > 0) return `${minutes}m ago`
      return 'Just now'
    } catch (e) {
      return '—'
    }
  }

  function handleSportClick(sport) {
    if (onSelectSport) {
      onSelectSport(sport)
    }
  }

  if (!owner)        return <div className="opp-empty">No user logged in.</div>
  if (loading)       return <div><SkeletonKpis count={5} /><SkeletonTable rows={8} cols={6} /></div>
  if (error)         return <div className="opp-error" role="alert">⚠️ {error}</div>
  if (!rows.length)  return <div className="opp-empty">No card data found for {owner}.</div>

  return (
    <div>
      {/* Collection Insights */}
      <CollectionInsights owner={owner} onSelectSport={handleSportClick} />

      {/* KPI Cards */}
      <div className="kpi-grid" style={{ marginBottom: '1.5rem', opacity: loading ? 0.6 : 1, transition: 'opacity 0.3s ease' }}>
        {[
          { label: 'Total Cards',   value: fnum(totalCards),  accent: 'var(--blue)' },
          { label: 'Total Value',   value: fcur(totalValue),  accent: 'var(--green)' },
          { label: 'Total Cost',    value: fcur(totalCost),   accent: 'var(--orange)' },
          { label: 'Profit / Loss', value: fcur(totalPL),     accent: totalPL >= 0 ? 'var(--green)' : 'var(--red)' },
          { label: 'Avg Value',     value: fcur(totalCards > 0 ? totalValue / totalCards : 0), accent: 'var(--purple)' },
          { label: 'Sports',        value: fnum(rows.length), accent: 'var(--blue)' },
          { label: 'Collection %',  value: fpct(collectionCompletion), accent: collectionCompletion >= 80 ? 'var(--green)' : collectionCompletion >= 50 ? 'var(--orange)' : 'var(--red)' },
          ...(mapping ? [
            { label: 'Mapped Cards',  value: fnum(mapping.mapped_cards), accent: 'var(--blue)' },
          ] : []),
        ].map(k => (
          <div key={k.label} className="kpi-card" style={{ position: 'relative' }}>
            <div className="kpi-accent" style={{ background: k.accent }} />
            <div className="kpi-content">
              <span className="kpi-value">{k.value}</span>
              <span className="kpi-label">{k.label}</span>
            </div>
            {loading && <div style={{ position: 'absolute', inset: 0, background: 'rgba(255,255,255,0.3)', borderRadius: 'var(--radius)', animation: 'pulse 1.5s ease-in-out infinite' }} />}
          </div>
        ))}
      </div>

      {/* Export */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
        <button className="btn-save" onClick={() => exportCSV(rows, totalCards)}>⬇ Export CSV</button>
      </div>

      {/* Table */}
      <div className="opp-section" style={{ opacity: loading ? 0.6 : 1, transition: 'opacity 0.3s ease', pointerEvents: loading ? 'none' : 'auto' }}>
        <div className="opp-table-wrap">
          <table className="opp-table">
            <thead className="sticky-header">
              <tr>
                <SortTh col="Sport"      label="Sport"           style={{ minWidth: 140 }} />
                <SortTh col="TotalCards" label="Total Cards"     style={{ textAlign: 'right' }} />
                <th style={{ minWidth: 140 }}>% of Collection</th>
                <th style={{ minWidth: 140 }}>Mapping %</th>
                <th style={{ minWidth: 120 }}>Status</th>
                <SortTh col="TotalValue" label="Total Value"     style={{ textAlign: 'right' }} />
                <SortTh col="TotalCost"  label="Total Cost"      style={{ textAlign: 'right' }} />
                <th style={{ textAlign: 'right' }}>Profit / Loss</th>
                <th style={{ textAlign: 'right' }}>Avg Value</th>
                <th style={{ textAlign: 'right' }}>Avg Cost</th>
                <th style={{ minWidth: 120 }}>Last Updated</th>
              </tr>
            </thead>
            <tbody>
              {paginatedRows.map((row, i) => {
                const pct      = totalCards > 0 ? (row.TotalCards / totalCards * 100) : 0
                const avgValue = row.TotalCards > 0 ? row.TotalValue / row.TotalCards : 0
                const avgCost  = row.TotalCards > 0 ? row.TotalCost  / row.TotalCards : 0
                const pl       = Number(row.TotalValue) - Number(row.TotalCost)
                const isTop    = Number(row.TotalValue) === maxValue

                return (
                  <tr
                    key={i}
                    role="button"
                    tabIndex={0}
                    aria-label={`View cards for ${row.Sport}`}
                    style={{ background: isTop ? 'rgba(3,194,82,0.06)' : undefined, cursor: 'pointer' }}
                    onClick={() => handleSportClick(row.Sport)}
                    onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSportClick(row.Sport) } }}
                    className="summary-row-clickable"
                    title="Click to view cards for this sport"
                  >
                    <td style={{ fontWeight: 600, color: 'var(--blue)', textDecoration: 'underline' }}>
                      <span style={{ marginRight: '0.4rem', fontSize: '1.2rem' }}>{getSportImage(row.Sport)}</span>
                      {row.Sport}
                    </td>
                    <td style={{ textAlign: 'right', color: 'var(--blue)', fontWeight: 600 }}>{fnum(row.TotalCards)}</td>
                    <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{fpct(pct)}</td>
                    <td>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{fpct(row.CompletionPercentage)}</span>
                    </td>
                    <td>
                      {(() => {
                        const status = getMappingStatusBadge(row.CompletionPercentage)
                        return (
                          <span 
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.4rem',
                              padding: '0.3rem 0.6rem',
                              background: status.bg,
                              color: status.color,
                              borderRadius: '4px',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              whiteSpace: 'nowrap'
                            }}
                            title={`${status.label}: ${row.CompletionPercentage}%`}
                          >
                            <span>{status.icon}</span>
                            <span>{status.label}</span>
                          </span>
                        )
                      })()}
                    </td>
                    <td style={{ textAlign: 'right', color: 'var(--green)', fontWeight: 600 }}>{isTop && <span title="Highest-value sport" style={{ marginRight: '0.3rem' }}>🏆</span>}{fcur(row.TotalValue)}</td>
                    <td style={{ textAlign: 'right', color: 'var(--text-muted)' }}>{fcur(row.TotalCost)}</td>
                    <td style={{ textAlign: 'right', fontWeight: 600, color: pl >= 0 ? 'var(--green)' : 'var(--red)' }}>
                      {pl >= 0 ? '+' : ''}{fcur(pl)}
                    </td>
                    <td style={{ textAlign: 'right' }}>{fcur(avgValue)}</td>
                    <td style={{ textAlign: 'right', color: 'var(--text-muted)' }}>{fcur(avgCost)}</td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{formatLastUpdated(lastUpdated[row.Sport])}</td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr style={{ fontWeight: 700, background: 'rgba(2,113,235,0.06)' }}>
                <td>Totals</td>
                <td style={{ textAlign: 'right', color: 'var(--blue)' }}>{fnum(totalCards)}</td>
                <td style={{ textAlign: 'right' }}>100%</td>
                <td style={{ textAlign: 'right', color: mapping?.percentage >= 80 ? 'var(--green)' : mapping?.percentage >= 50 ? 'var(--orange)' : 'var(--red)' }}>
                  {mapping ? fpct(mapping.percentage) : '—'}
                </td>
                <td></td>
                <td style={{ textAlign: 'right', color: 'var(--green)' }}>{fcur(totalValue)}</td>
                <td style={{ textAlign: 'right' }}>{fcur(totalCost)}</td>
                <td style={{ textAlign: 'right', color: totalPL >= 0 ? 'var(--green)' : 'var(--red)' }}>
                  {totalPL >= 0 ? '+' : ''}{fcur(totalPL)}
                </td>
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
