import { useState, useEffect, useCallback } from 'react'
import { API } from '../../config/api'
import { useAuth } from '../../context/AuthContext'

function fnum(n) { return Number(n || 0).toLocaleString() }
function fcur(n) { return '$' + Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 }) }
function pct(a, b) { return b > 0 ? ((a / b) * 100).toFixed(1) + '%' : '0.0%' }
function pctNum(a, b) { return b > 0 ? (a / b) * 100 : 0 }

function ProgressBar({ value, max }) {
  const pctVal = pctNum(value, max)
  const color = pctVal >= 75 ? 'var(--green)' : pctVal >= 40 ? 'var(--blue)' : 'var(--orange)'
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
      <div style={{ flex: 1, height: 8, background: 'var(--gray-100)', borderRadius: 4, overflow: 'hidden', minWidth: 60 }}>
        <div style={{ width: `${pctVal}%`, height: '100%', background: color, borderRadius: 4, transition: 'width 0.4s ease' }} />
      </div>
      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', minWidth: 36, textAlign: 'right' }}>{pct(value, max)}</span>
    </div>
  )
}

function useSortable(rows) {
  const [sort, setSort] = useState({ col: null, dir: 'asc' })
  const toggle = (col) => setSort(s => ({ col, dir: s.col === col && s.dir === 'asc' ? 'desc' : 'asc' }))
  const sorted = sort.col ? [...rows].sort((a, b) => {
    const av = isNaN(a[sort.col]) ? a[sort.col] : Number(a[sort.col])
    const bv = isNaN(b[sort.col]) ? b[sort.col] : Number(b[sort.col])
    return sort.dir === 'asc' ? (av > bv ? 1 : -1) : (av < bv ? 1 : -1)
  }) : rows
  return { sorted, sort, toggle }
}

function SortTh({ col, label, sort, toggle, align = 'right' }) {
  const active = sort.col === col
  return (
    <th className="sortable" style={{ textAlign: align }} onClick={() => toggle(col)}>
      {label} {active ? (sort.dir === 'asc' ? '↑' : '↓') : '↕'}
    </th>
  )
}

function CollapsibleSection({ title, children, defaultCollapsed = false }) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed)
  return (
    <div className="opp-section" style={{ marginBottom: '1.5rem' }}>
      <div className="opp-header" style={{ cursor: 'pointer' }} onClick={() => setCollapsed(c => !c)}>
        <h3>{title}</h3>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{collapsed ? '▶ Show' : '▼ Hide'}</span>
      </div>
      {!collapsed && children}
    </div>
  )
}

// Completion tracker for the Set Finder checkbox flags.
function ProgressChart({ progress }) {
  if (!progress) return null
  const total = Number(progress.total) || 0
  const rows = [
    { key: 'catalogued',  label: 'Catalogued',          done: Number(progress.catalogued) },
    { key: 'list',        label: 'Card List',           done: Number(progress.list) },
    { key: 'mb',          label: 'MFG / Brand (MB✓)',   done: Number(progress.mb) },
    { key: 'ct',          label: 'Card Type (CT✓)',      done: Number(progress.ct) },
    { key: 'st',          label: 'Set Type (ST✓)',       done: Number(progress.st) },
    { key: 'tcdb',        label: 'TCDB',                 done: Number(progress.tcdb) },
    { key: 'releasedate', label: 'Release Date',         done: Number(progress.releasedate) },
  ]
  return (
    <CollapsibleSection title={<>✅ Checkbox Progress <span style={{ fontSize: '0.8rem', fontWeight: 400, color: 'var(--text-muted)' }}>· {fnum(total)} sets</span></>}>
      <div className="opp-table-wrap">
        <table className="opp-table">
          <thead className="sticky-header">
            <tr>
              <th style={{ textAlign: 'left' }}>Field</th>
              <th style={{ textAlign: 'right' }}>Done</th>
              <th style={{ textAlign: 'right' }}>Remaining</th>
              <th style={{ minWidth: 160 }}>Progress</th>
              <th style={{ textAlign: 'right' }}>Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.key}>
                <td style={{ fontWeight: 500 }}>{r.label}</td>
                <td style={{ textAlign: 'right' }}>{fnum(r.done)}</td>
                <td style={{ textAlign: 'right', color: (total - r.done) > 0 ? 'var(--orange)' : 'var(--text-muted)' }}>{fnum(total - r.done)}</td>
                <td><ProgressBar value={r.done} max={total} /></td>
                <td style={{ textAlign: 'right', fontWeight: 500 }}>{fnum(total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </CollapsibleSection>
  )
}

function CategoryTable({ rows, totals, isAdmin }) {
  const { sorted, sort, toggle } = useSortable(rows ?? [])
  const valueThreshold = totals.TotalValue / (rows.length || 1)
  return (
    <CollapsibleSection title="Category Aggregates">
      <div className="opp-table-wrap">
        <table className="opp-table">
          <thead className="sticky-header">
            <tr>
              <SortTh col="Category"   label="Category"    sort={sort} toggle={toggle} align="left" />
              <SortTh col="TotalSets"  label="Total Sets"  sort={sort} toggle={toggle} />
              <SortTh col="Catalogued" label="Catalogued"  sort={sort} toggle={toggle} />
              <SortTh col="CardList"   label="Card List"   sort={sort} toggle={toggle} />
              <SortTh col="TotalCards" label="Total Cards" sort={sort} toggle={toggle} />
              {isAdmin && <SortTh col="TotalValue" label="Total Value" sort={sort} toggle={toggle} />}
            </tr>
          </thead>
          <tbody>
            {sorted.map((r, i) => {
              const highValue = Number(r.TotalValue) > valueThreshold
              return (
                <tr key={i} className="opp-row-clickable" style={highValue ? { background: 'rgba(3,194,82,0.04)' } : {}}>
                  <td style={{ fontWeight: 500 }}>{r.Category}</td>
                  <td style={{ textAlign: 'right' }}>{fnum(r.TotalSets)}</td>
                  <td style={{ textAlign: 'right' }}>{fnum(r.Catalogued)} <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>({pct(Number(r.Catalogued), Number(r.TotalSets))})</span></td>
                  <td style={{ textAlign: 'right' }}>{fnum(r.CardList)}</td>
                  <td style={{ textAlign: 'right' }}>{fnum(r.TotalCards)}</td>
                  {isAdmin && <td style={{ textAlign: 'right', color: highValue ? 'var(--green)' : 'var(--text)', fontWeight: highValue ? 600 : 400 }}>{fcur(r.TotalValue)}</td>}
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr style={{ fontWeight: 700, background: 'rgba(2,113,235,0.06)' }}>
              <td>Total</td>
              <td style={{ textAlign: 'right' }}>{fnum(totals.TotalSets)}</td>
              <td style={{ textAlign: 'right' }}>{fnum(totals.Catalogued)}</td>
              <td style={{ textAlign: 'right' }}>{fnum(totals.CardList)}</td>
              <td style={{ textAlign: 'right' }}>{fnum(totals.TotalCards)}</td>
              {isAdmin && <td style={{ textAlign: 'right' }}>{fcur(totals.TotalValue)}</td>}
            </tr>
          </tfoot>
        </table>
      </div>
    </CollapsibleSection>
  )
}

// Total sets + total cards per CardType (NULL / Insert / Parallel / Base …).
function CardTypeTable({ rows }) {
  const { sorted, sort, toggle } = useSortable(rows ?? [])
  const totals = (rows ?? []).reduce((a, r) => ({ sets: a.sets + Number(r.sets), cards: a.cards + Number(r.cards) }), { sets: 0, cards: 0 })
  return (
    <CollapsibleSection title="Card Type">
      {!rows?.length ? <div className="opp-empty">No data</div> : (
        <div className="opp-table-wrap">
          <table className="opp-table">
            <thead className="sticky-header">
              <tr>
                <SortTh col="label" label="Card Type" sort={sort} toggle={toggle} align="left" />
                <SortTh col="sets"  label="Sets"      sort={sort} toggle={toggle} />
                <SortTh col="cards" label="Cards"     sort={sort} toggle={toggle} />
              </tr>
            </thead>
            <tbody>
              {sorted.map((r, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 500 }}>{r.label}</td>
                  <td style={{ textAlign: 'right' }}>{fnum(r.sets)}</td>
                  <td style={{ textAlign: 'right' }}>{fnum(r.cards)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr style={{ fontWeight: 700, background: 'rgba(2,113,235,0.06)' }}>
                <td>Total</td>
                <td style={{ textAlign: 'right' }}>{fnum(totals.sets)}</td>
                <td style={{ textAlign: 'right' }}>{fnum(totals.cards)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </CollapsibleSection>
  )
}

// One ranked list (manufacturers or brands): sets, cards and share of the sets
// that HAVE a value. Top 10 by default, expandable to everything returned.
function RankedList({ title, noun, rows, specifiedSets, distinct }) {
  const [showAll, setShowAll] = useState(false)
  const { sorted, sort, toggle } = useSortable(rows ?? [])
  const shown = showAll ? sorted : sorted.slice(0, 10)
  const hidden = Math.max(0, (rows?.length ?? 0) - 10)
  return (
    <div style={{ minWidth: 0 }}>
      <h4 style={{ margin: '0 0 0.4rem', fontSize: '0.85rem' }}>
        {title} <span style={{ fontWeight: 400, color: 'var(--text-muted)', fontSize: '0.75rem' }}>· {fnum(distinct)} distinct</span>
      </h4>
      {!rows?.length ? <div className="opp-empty">No {noun} recorded yet.</div> : (
        <div className="opp-table-wrap">
          <table className="opp-table">
            <thead className="sticky-header">
              <tr>
                <SortTh col="label" label={noun[0].toUpperCase() + noun.slice(1)} sort={sort} toggle={toggle} align="left" />
                <SortTh col="sets"  label="Sets"  sort={sort} toggle={toggle} />
                <SortTh col="cards" label="Cards" sort={sort} toggle={toggle} />
                <th style={{ minWidth: 90 }}>Share</th>
              </tr>
            </thead>
            <tbody>
              {shown.map(r => (
                <tr key={r.label}>
                  <td style={{ fontWeight: 500 }}>{r.label}</td>
                  <td style={{ textAlign: 'right' }}>{fnum(r.sets)}</td>
                  <td style={{ textAlign: 'right' }}>{fnum(r.cards)}</td>
                  <td><ProgressBar value={Number(r.sets)} max={specifiedSets} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {hidden > 0 && (
        <button className="btn-cancel" style={{ fontSize: '0.75rem', marginTop: '0.4rem' }} onClick={() => setShowAll(s => !s)}>
          {showAll ? 'Show top 10 ▲' : `Show ${fnum(hidden)} more ▼`}
        </button>
      )}
    </div>
  )
}

// Manufacturer & Brand analysis. Blank, NULL and "None" are treated as
// unspecified: they are not ranked, they are reported as coverage gaps.
function MfgBrandPanel({ data }) {
  if (!data) {
    return (
      <CollapsibleSection title="Manufacturer & Brand">
        <div className="opp-empty">Manufacturer / Brand analysis is unavailable for this sport right now.</div>
      </CollapsibleSection>
    )
  }
  const { coverage: c, manufacturers, brands, pairs } = data
  const unspecMfg = c.totalSets - c.setsWithMfg
  const unspecBrand = c.totalSets - c.setsWithBrand
  const Coverage = ({ label, withSets, withCards, unspec, distinct }) => (
    <div style={{ flex: '1 1 280px', minWidth: 240 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 4 }}>
        <strong>{label} coverage</strong>
        <span style={{ color: 'var(--text-muted)' }}>{fnum(withSets)} of {fnum(c.totalSets)} sets · {fnum(distinct)} distinct</span>
      </div>
      <ProgressBar value={withSets} max={c.totalSets} />
      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
        {fnum(withCards)} cards covered · <span style={{ color: unspec > 0 ? 'var(--orange)' : 'inherit' }}>{fnum(unspec)} sets unspecified</span> (blank or “None”)
      </div>
    </div>
  )
  return (
    <CollapsibleSection title="Manufacturer & Brand">
      <div style={{ padding: '0.75rem 1rem' }}>
        <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          <Coverage label="Manufacturer" withSets={c.setsWithMfg} withCards={c.cardsWithMfg} unspec={unspecMfg} distinct={c.distinctMfgs} />
          <Coverage label="Brand" withSets={c.setsWithBrand} withCards={c.cardsWithBrand} unspec={unspecBrand} distinct={c.distinctBrands} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
          <RankedList title="Top manufacturers" noun="manufacturer" rows={manufacturers} specifiedSets={c.setsWithMfg} distinct={c.distinctMfgs} />
          <RankedList title="Top brands" noun="brand" rows={brands} specifiedSets={c.setsWithBrand} distinct={c.distinctBrands} />
        </div>
        {pairs?.length > 0 && (
          <div style={{ marginTop: '1.25rem' }}>
            <h4 style={{ margin: '0 0 0.4rem', fontSize: '0.85rem' }}>Top manufacturer + brand pairs</h4>
            <div className="opp-table-wrap">
              <table className="opp-table">
                <thead className="sticky-header">
                  <tr>
                    <th style={{ textAlign: 'left' }}>Manufacturer</th>
                    <th style={{ textAlign: 'left' }}>Brand</th>
                    <th style={{ textAlign: 'right' }}>Sets</th>
                    <th style={{ textAlign: 'right' }}>Cards</th>
                  </tr>
                </thead>
                <tbody>
                  {pairs.map(r => (
                    <tr key={`${r.manufacturer}|${r.brand}`}>
                      <td style={{ fontWeight: 500 }}>{r.manufacturer}</td>
                      <td>{r.brand}</td>
                      <td style={{ textAlign: 'right' }}>{fnum(r.sets)}</td>
                      <td style={{ textAlign: 'right' }}>{fnum(r.cards)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </CollapsibleSection>
  )
}

export default function Summary({ sport }) {
  const { currentUser } = useAuth()
  const isAdmin = currentUser?.role === 'admin'
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)
  const [lastUpdated, setLastUpdated] = useState(null)

  const fetchData = useCallback(() => {
    setLoading(true)
    setError(null)
    fetch(`${API.BASE}/api/${sport.db}/summary/${sport.table}`)
      .then(r => r.json())
      .then(d => {
        if (d.error) throw new Error(d.error)
        setData(d)
        setLastUpdated(new Date())
        setLoading(false)
      })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [sport.db, sport.table])

  useEffect(() => { fetchData() }, [fetchData])

  if (loading) return <div className="opp-loading">⏳ Loading summary...</div>
  if (error)   return <div className="opp-error">⚠️ {error}</div>

  const catTotals = data.categories.reduce((acc, r) => ({
    TotalSets:  acc.TotalSets  + Number(r.TotalSets),
    CardList:   acc.CardList   + Number(r.CardList),
    TotalCards: acc.TotalCards + Number(r.TotalCards),
    TotalValue: acc.TotalValue + Number(r.TotalValue),
    Catalogued: acc.Catalogued + Number(r.Catalogued),
  }), { TotalSets: 0, CardList: 0, TotalCards: 0, TotalValue: 0, Catalogued: 0 })

  const avgCards = catTotals.TotalSets ? Math.round(catTotals.TotalCards / catTotals.TotalSets) : 0

  const baseKpis = [
    { label: 'Total Sets',    value: fnum(catTotals.TotalSets),  accent: 'var(--blue)' },
    { label: 'Total Cards',   value: fnum(catTotals.TotalCards), accent: 'var(--purple)' },
    ...(isAdmin ? [{ label: 'Total Value', value: fcur(catTotals.TotalValue), accent: 'var(--green)' }] : []),
    { label: 'Catalogued %',  value: pct(catTotals.Catalogued, catTotals.TotalSets), accent: 'var(--green)' },
    { label: 'Card List %',   value: pct(catTotals.CardList, catTotals.TotalSets),   accent: 'var(--blue)' },
    { label: 'Avg Cards/Set', value: fnum(avgCards), accent: 'var(--yellow)' },
  ]

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          {lastUpdated && <span>Last updated: {lastUpdated.toLocaleTimeString()}</span>}
          {!isAdmin && <span style={{ marginLeft: '1rem', color: 'var(--blue)', fontWeight: 500 }}>📊 Standard User View</span>}
        </div>
        <button data-tour="summary-refresh" className="icon-btn" onClick={fetchData} title="Refresh" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>🔄 Refresh</button>
      </div>

      <div data-tour="summary-kpis" className="kpi-grid" style={{ marginBottom: '1.5rem' }}>
        {baseKpis.map(k => (
          <div key={k.label} className="kpi-card">
            <div className="kpi-accent" style={{ background: k.accent }} />
            <div className="kpi-content">
              <span className="kpi-value">{k.value}</span>
              <span className="kpi-label">{k.label}</span>
            </div>
          </div>
        ))}
      </div>

      <div data-tour="summary-progress"><ProgressChart progress={data.progress} /></div>
      <div data-tour="summary-category"><CategoryTable rows={data.categories} totals={catTotals} isAdmin={isAdmin} /></div>
      <div data-tour="summary-cardtype"><CardTypeTable rows={data.byCardType} /></div>
      <div data-tour="summary-mfgbrand"><MfgBrandPanel data={data.mfgBrand} /></div>
    </div>
  )
}
