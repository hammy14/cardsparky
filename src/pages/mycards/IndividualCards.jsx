import { useState, useEffect, useCallback, useRef } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/Toast'
import { SkeletonKpis, SkeletonTable, AnimatedKpiCard } from '../../components/Skeleton'
import EmptyState from '../../components/EmptyState'
import { API } from '../../config/api'
import { SPORTS_CARDPRO, ALL_SPORTS } from '../../constants/cardFields'
import DensityToggle from '../../components/DensityToggle'
import useDensity from '../../hooks/useDensity'
import useIsMobile from '../../hooks/useIsMobile'
import useColResize from '../../hooks/useColResize.jsx'
import EbayPushModal from '../../components/EbayPushModal'
import CardPricingModal from '../../components/CardPricingModal'
import CardDetailsDrawer from '../../components/CardDetailsDrawer'
import MyCardsImportModal from '../../components/MyCardsImportModal'
import MappingAssistantModal from '../../components/MappingAssistantModal'
import ErrorBoundary from '../../components/ErrorBoundary'
import { fcur, fnum } from './_shared/formatters'
import { getMappingStatusBadge } from './_shared/mappingStatus'
import { downloadCSV } from './_shared/csv'

// Single source of truth for sport options (shared with Add Cards / Player
// Summary) so the dropdowns can't drift. Sorted for display.
const SPORTS = [...ALL_SPORTS].sort()

// Helper to build URL with query params
function buildUrl(params) {
  const url = new URL(window.location)
  Object.entries(params).forEach(([key, value]) => {
    if (value) url.searchParams.set(key, value)
    else url.searchParams.delete(key)
  })
  return url.toString()
}

// Helper to read URL params
function getUrlParams() {
  const url = new URL(window.location)
  return {
    page: parseInt(url.searchParams.get('page')) || 1,
    perpage: parseInt(url.searchParams.get('perpage')) || 50,
    sort: url.searchParams.get('sort') || 'Card',
    dir: url.searchParams.get('dir') || 'desc',
    sport: url.searchParams.get('sport') || '',
    name: url.searchParams.get('name') || ''
  }
}

// Data column config (drives header, body, column-toggle, and CSV export)
const COLS = [
  { key: 'Year',   label: 'Year',  sortKey: 'Year',   dataKey: 'Year',          type: 'int',    min: 50,  max: 56 },
  { key: 'Card',   label: 'Set',   sortKey: 'Card',   dataKey: 'Card',          type: 'string', min: 190, max: 240, truncate: true },
  { key: 'Name',   label: 'Name',  sortKey: 'Name',   dataKey: 'Name',          type: 'string', min: 150, max: 210, truncate: true },
  { key: 'Sport',  label: 'Sport', sortKey: null,     dataKey: 'Sport',         type: 'select', options: SPORTS, min: 90,  max: 120 },
  { key: 'Number', label: '#',     sortKey: 'Number', dataKey: 'Number',        type: 'string', min: 44,  max: 50 },
  { key: 'Type',   label: 'Type',  sortKey: null,     dataKey: 'Type',          type: 'select',  options: ['', 'Base', 'Parallel', 'Insert'], min: 58,  max: 66 },
  // Rookie Card is a tinyint(1); edit via a compact checkbox, stored as 1/0.
  { key: 'Rookie', label: 'RC',    sortKey: null,     dataKey: 'RookieCard',    type: 'bool', min: 40, max: 48, align: 'center' },
  // Two serial fields: SerialNumber = your copy's number (e.g. 12), SerielNumbered = print run / "out of" (e.g. 25).
  { key: 'Serial',   label: 'Serial #', sortKey: null, dataKey: 'SerialNumber',   type: 'int', min: 62, max: 78, align: 'center' },
  { key: 'Numbered', label: 'Numbered', sortKey: null, dataKey: 'SerielNumbered', type: 'int', min: 74, max: 92, align: 'center' },
  { key: 'Graded', label: 'Graded', sortKey: 'Graded', dataKey: 'Graded',        type: 'string', min: 80,  max: 96, truncate: true },
  { key: 'Value',  label: 'Value', sortKey: 'Value',  dataKey: 'UngradedPrice', type: 'float',  min: 76,  max: 86, align: 'right' },
  // eBay active-listing snapshot (read-only; saved from the eBay Listings tab). Sortable server-side.
  { key: 'EbayAvg',   label: 'eBay Avg', sortKey: 'EbayAvg',   dataKey: 'ebay_avg_price',    type: 'float', min: 76, max: 90, align: 'right', readOnly: true },
  // eBay Med / eBay # and Qty/Cost now live in the Card Details popup (the 📋 button) to reduce grid clutter.
  { key: 'ScpId',  label: 'SCP ID', sortKey: null,    dataKey: 'sportscardspro_id', type: 'string', min: 90, max: 110, truncate: true },
]
const COL_VIS_KEY = 'cs_indcards_cols'

function exportIndividualCSV(rows) {
  const headers = ['Year', 'Set', 'Name', 'Number', 'Type', 'Graded', 'Qty', 'Value', 'Cost', 'eBay Avg', 'eBay Med', 'eBay #', 'SCP ID', 'Mapped']
  const data = rows.map(r => [
    r.Year, r.Card, r.Name, r.Number, r.Type, r.Graded, r.Qty,
    fcur(r.UngradedPrice), fcur(r.Cost),
    r.ebay_avg_price != null ? fcur(r.ebay_avg_price) : '',
    r.ebay_median_price != null ? fcur(r.ebay_median_price) : '',
    r.ebay_active_count != null ? r.ebay_active_count : '',
    r.sportscardspro_id || '',
    (r.pricecharting_id || r.sportscardspro_id) ? 'Yes' : 'No'
  ])
  downloadCSV('individual_cards.csv', headers, data)
}

// Full-collection export (moved from Tools > Data Export, #2598). Fetches with
// the auth token (the global fetch interceptor attaches the Bearer) and triggers
// a client download — a plain <a href> would 401 since auth is token, not cookie.
async function exportFullCollection(format) {
  try {
    const r = await fetch(`${API.BASE}/api/tools/export?format=${format}`)
    if (!r.ok) throw new Error(`Export failed (${r.status})`)
    const blob = await r.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `my_collection.${format}`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  } catch (e) {
    window.alert(e.message || 'Export failed')
  }
}

function EditableCell({ rowId, column, initialValue, type = 'string', options, owner, onSaved, truncate = false, readOnly = false, title, rowIndex, colKey }) {
  const [editing, setEditing] = useState(false)
  const [val, setVal] = useState(initialValue ?? '')
  const [status, setStatus] = useState(null)
  const showToast = useToast()

  // Update val when initialValue changes (e.g., when price is applied)
  useEffect(() => {
    setVal(initialValue ?? '')
  }, [initialValue])

  // Read-only display cells (e.g. saved eBay stats) - not editable inline.
  // (Placed after hooks so hook order stays consistent across renders.)
  if (readOnly) {
    const display = (initialValue === null || initialValue === undefined || initialValue === '')
      ? '—'
      : (type === 'float' ? fcur(initialValue) : initialValue)
    return <span title={title} style={{ display: 'block', padding: '0.15rem 0.3rem', color: 'var(--text-muted)', cursor: title ? 'help' : 'default' }}>{display}</span>
  }

  async function save(nextVal) {
    if (String(nextVal) === String(initialValue ?? '')) return
    setStatus('saving')
    try {
      const res = await fetch(`${API.MYCARDS}/individual/${rowId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ column, value: nextVal, owner })
      })
      if (!res.ok) {
        const json = await res.json().catch(() => ({}))
        throw new Error(json.error || `Save failed (${res.status})`)
      }
      setStatus('saved')
      onSaved(rowId, column, nextVal)
      setTimeout(() => setStatus(null), 1000)
    } catch (err) {
      setStatus('error')
      setVal(initialValue ?? '') // revert to the last known good value
      showToast(`❌ Couldn't save ${column}: ${err.message}`, 'error')
      setTimeout(() => setStatus(null), 1500)
    }
  }

  async function handleBlur() {
    setEditing(false)
    await save(val)
  }

  // Keyboard navigation: focus (and optionally open) the same column in an
  // adjacent row so users can edit down a column without reaching for the mouse.
  function focusCell(targetRow, { edit = false } = {}) {
    if (rowIndex == null || colKey == null) return
    const el = document.querySelector(`[data-cell-r="${targetRow}"][data-cell-c="${colKey}"]`)
    if (el) { el.focus(); if (edit) el.click() }
  }
  async function commitAndMoveDown() {
    setEditing(false)
    await save(val)
    // Let the DOM re-render the display spans before moving focus into the next row.
    setTimeout(() => focusCell(rowIndex + 1, { edit: true }), 0)
  }

  const bg = status === 'saving' ? 'rgba(2,113,235,0.08)'
           : status === 'error'  ? 'rgba(229,62,62,0.12)'
           : 'transparent'

  // Boolean fields (e.g. Rookie Card) render as a compact checkbox and save 1/0.
  if (type === 'bool') {
    const checked = String(val) === '1' || val === 1 || val === true
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <input
          type="checkbox"
          checked={checked}
          onChange={e => { const nv = e.target.checked ? '1' : '0'; setVal(nv); save(nv) }}
          title={`${column} — ${checked ? 'Yes' : 'No'}`}
          aria-label={column}
          style={{ width: 15, height: 15, minWidth: 15, minHeight: 15, maxWidth: 15, maxHeight: 15, margin: 0, padding: 0, cursor: 'pointer', flexShrink: 0, accentColor: 'var(--blue)' }}
        />
      </div>
    )
  }

  // Picklist fields (e.g. Type: Base/Parallel/Insert) save immediately on
  // change and never need the click-to-edit step other columns use.
  if (type === 'select') {
    return (
      <select
        value={String(val ?? '')}
        onChange={e => { setVal(e.target.value); save(e.target.value) }}
        style={{ width: '100%', minWidth: 60, padding: '0.15rem 0.3rem', border: '1px solid var(--gray-200)', borderRadius: 3, fontSize: '0.8rem', background: bg === 'transparent' ? 'var(--card)' : bg, color: 'var(--text)' }}
      >
        {options.map(o => {
          const ov = typeof o === 'object' ? o.value : o
          const ol = typeof o === 'object' ? o.label : (o || '—')
          return <option key={ov} value={ov}>{ol}</option>
        })}
      </select>
    )
  }

  if (editing) {
    return (
      <input
        autoFocus
        type={type === 'float' || type === 'int' ? 'number' : 'text'}
        step={type === 'float' ? '0.01' : undefined}
        value={val}
        onChange={e => setVal(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); commitAndMoveDown() } if (e.key === 'Escape') { setVal(initialValue ?? ''); setEditing(false) } }}
        style={{ width: '100%', minWidth: 60, padding: '0.15rem 0.3rem', border: '1px solid var(--blue)', borderRadius: 3, fontSize: '0.8rem', background: 'var(--card)', color: 'var(--text)' }}
      />
    )
  }

  const truncStyle = truncate ? { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } : {}
  return (
    <span
      role="button"
      tabIndex={0}
      data-cell-r={rowIndex}
      data-cell-c={colKey}
      onClick={() => setEditing(true)}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setEditing(true) }
        else if (e.key === 'ArrowDown') { e.preventDefault(); focusCell(rowIndex + 1) }
        else if (e.key === 'ArrowUp') { e.preventDefault(); focusCell(rowIndex - 1) }
      }}
      title={title ? `${title} · click to edit` : (truncate && val ? String(val) : 'Click or press Enter to edit · ↑/↓ to move')}
      aria-label={`Edit ${column}`}
      style={{ cursor: 'pointer', display: 'block', position: 'relative', padding: '0.15rem 0.3rem', borderRadius: 3, background: bg, transition: 'background 0.3s', borderBottom: '1px dashed var(--gray-200)', ...truncStyle }}
    >
      {type === 'float' ? fcur(val) : (val || '—')}
      {status === 'saved' && <span className="save-indicator">✓</span>}
    </span>
  )
}

// Small removable filter chip.
function FilterChip({ label, onRemove }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.2rem 0.6rem', background: 'rgba(2,113,235,0.1)', border: '1px solid rgba(2,113,235,0.25)', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 600, color: 'var(--blue)' }}>
      {label}
      <button onClick={onRemove} aria-label={`Remove ${label} filter`} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--blue)', padding: 0, fontSize: '0.85rem', lineHeight: 1 }}>×</button>
    </span>
  )
}

// Circular progress ring KPI for mapping coverage. Clicking it filters the
// table to the unmapped cards so the user can focus on what still needs linking.
function MappingRing({ percentage = 0, mapped = 0, total = 0, onClick, active = false }) {
  const status = getMappingStatusBadge(percentage)
  const R = 26
  const C = 2 * Math.PI * R
  const offset = C - (Math.max(0, Math.min(100, percentage)) / 100) * C
  const color = percentage >= 95 ? 'var(--green)' : percentage >= 50 ? 'var(--orange)' : 'var(--red)'
  const cls = ['kpi-card', 'kpi-card--clickable', active && 'kpi-card--active'].filter(Boolean).join(' ')
  return (
    <div
      className={cls}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick?.() } }}
      title="Filter to cards that still need price mapping"
    >
      <div className="kpi-accent" style={{ background: color }} />
      <div className="kpi-content" style={{ flexDirection: 'row', alignItems: 'center', gap: '0.9rem' }}>
        <svg width="60" height="60" viewBox="0 0 64 64" style={{ flexShrink: 0 }}>
          <circle cx="32" cy="32" r={R} fill="none" stroke="var(--border)" strokeWidth="6" />
          <circle
            cx="32" cy="32" r={R} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round"
            strokeDasharray={C} strokeDashoffset={offset} transform="rotate(-90 32 32)"
            style={{ transition: 'stroke-dashoffset 0.6s ease' }}
          />
          <text x="32" y="37" textAnchor="middle" fontSize="15" fontWeight="800" fill="var(--text)">{percentage}%</text>
        </svg>
        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <span className="kpi-label" style={{ marginTop: 0 }}>Mapped</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            {Number(mapped).toLocaleString()} / {Number(total).toLocaleString()}
          </span>
          <span style={{ fontSize: '0.72rem', color, fontWeight: 700, marginTop: '0.2rem' }}>
            {status.icon} {status.label}
          </span>
          {percentage < 100 && (
            <span style={{ fontSize: '0.68rem', color: 'var(--blue)', marginTop: '0.15rem' }}>See unmapped →</span>
          )}
        </div>
      </div>
    </div>
  )
}

function IndividualCardsInner({ selectedSport = '' }) {
  const { currentUser } = useAuth()
  const owner = currentUser?.owner ?? currentUser?.name ?? ''
  const showToast = useToast()

  // Initialize state from URL
  const urlParams = getUrlParams()
  const [rows, setRows]       = useState([])
  const [total, setTotal]     = useState(0)
  const [stats, setStats]     = useState(null)
  const [mapping, setMapping] = useState(null)
  const [page, setPage]       = useState(urlParams.page)
  const [perpage, setPerpage] = useState(urlParams.perpage)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState(null)
  const [sortCol, setSortCol] = useState(urlParams.sort)
  const [sortDir, setSortDir] = useState(urlParams.dir)
  const [jumpPage, setJumpPage] = useState('')
  const [filters, setFilters] = useState({ sport: urlParams.sport || selectedSport, name: urlParams.name })
  const [applied, setApplied] = useState({ sport: urlParams.sport || selectedSport, name: urlParams.name })
  const [mappedFilter, setMappedFilter] = useState('all') // 'all' | 'mapped' | 'unmapped'
  const [special, setSpecial] = useState(null) // null | 'rookie' | 'serial'
  // KPI group open/closed state — remembered across sessions. Defaults to
  // COLLAPSED so the table (the primary work area) gets maximum height.
  const [collectionKpiOpen, setCollectionKpiOpen] = useState(() => localStorage.getItem('cs_indcards_kpi_collection') === '1')
  const [financialsKpiOpen, setFinancialsKpiOpen] = useState(() => localStorage.getItem('cs_indcards_kpi_financials') === '1')
  // Filter bar collapse — remembered across sessions (defaults to open so a
  // first-time user can pick a sport; collapse it to reclaim table height).
  const [filtersOpen, setFiltersOpen] = useState(() => localStorage.getItem('cs_indcards_filters') !== '0')
  // Focus mode hides the filter bar + KPIs so the table fills the screen.
  const [focusMode, setFocusMode] = useState(() => localStorage.getItem('cs_indcards_focus') === '1')
  // Dynamic table-body height so there's a single scroll region that fills the viewport.
  const tableWrapRef = useRef(null)
  const [tableHeight, setTableHeight] = useState(null)
  const [history, setHistory] = useState(null) // KPI sparkline history
  const [lastUpdated, setLastUpdated] = useState(null)
  const [density, setDensity] = useDensity()
  const { resizeHandle, colStyle } = useColResize({ Card: 190, Year: 50, Number: 44, Sport: 90, Type: 58, Rookie: 40, Serial: 62, Numbered: 74, Graded: 80, Value: 76, EbayAvg: 80, ScpId: 90 })
  
  const isMobile = useIsMobile() // phone layout: card list instead of the wide table (#2710)

  // Card details drawer state
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false) // CSV import (#2075)
  const [mappingOpen, setMappingOpen] = useState(false) // mapping assistant (#2076)
  const [selectedCardForDrawer, setSelectedCardForDrawer] = useState(null)
  
  // Price lookup modal state
  const [priceModalOpen, setPriceModalOpen] = useState(false)
  const [selectedCardForPrice, setSelectedCardForPrice] = useState(null)
  const [ebayModalOpen, setEbayModalOpen] = useState(false)
  const [selectedCardForEbay, setSelectedCardForEbay] = useState(null)
  // Bulk selection, deferred-delete undo, image preview, bulk-refresh progress
  const [selectedIds, setSelectedIds] = useState(() => new Set())
  const [pendingDelete, setPendingDelete] = useState(null) // { rows, timer }
  const [previewImg, setPreviewImg] = useState(null)
  const [bulkProgress, setBulkProgress] = useState(null)   // { total, processed }
  const [bulkRefreshing, setBulkRefreshing] = useState(false)
  const [bulkField, setBulkField] = useState('')           // bulk field edit (#2067)
  const [bulkFieldValue, setBulkFieldValue] = useState('')
  const [bulkSetting, setBulkSetting] = useState(false)

  // Column visibility state
  const [colVisible, setColVisible] = useState(() => {
    const allTrue = Object.fromEntries(COLS.map(c => [c.key, true]))
    try {
      const saved = JSON.parse(localStorage.getItem(COL_VIS_KEY))
      // Merge so newly-added columns default to visible for returning users
      if (saved && typeof saved === 'object') return { ...allTrue, ...saved }
    } catch {}
    return allTrue
  })
  const [showColMenu, setShowColMenu] = useState(false)
  const colMenuRef = useRef(null)
  const [showExportMenu, setShowExportMenu] = useState(false)
  const exportMenuRef = useRef(null)
  const [savedViews, setSavedViews] = useState([])

  useEffect(() => {
    try { setSavedViews(JSON.parse(localStorage.getItem(`cs_indcards_views_${owner}`)) || []) }
    catch { setSavedViews([]) }
  }, [owner])

  useEffect(() => {
    localStorage.setItem(COL_VIS_KEY, JSON.stringify(colVisible))
  }, [colVisible])

  // Persist KPI open/closed + focus-mode preferences.
  useEffect(() => { localStorage.setItem('cs_indcards_kpi_collection', collectionKpiOpen ? '1' : '0') }, [collectionKpiOpen])
  useEffect(() => { localStorage.setItem('cs_indcards_kpi_financials', financialsKpiOpen ? '1' : '0') }, [financialsKpiOpen])
  useEffect(() => { localStorage.setItem('cs_indcards_focus', focusMode ? '1' : '0') }, [focusMode])
  useEffect(() => { localStorage.setItem('cs_indcards_filters', filtersOpen ? '1' : '0') }, [filtersOpen])

  // Single-scroll layout: size the table body to fill the viewport (minus whatever
  // sits above it and room for the pager), so only the rows scroll — no double
  // scrollbar. Recomputes on resize and whenever the layout above it changes.
  useEffect(() => {
    function recompute() {
      const el = tableWrapRef.current
      if (!el) return
      const top = el.getBoundingClientRect().top
      const PAGER_ALLOWANCE = 64 // keep the pagination controls visible below the table
      const h = Math.max(240, window.innerHeight - top - PAGER_ALLOWANCE)
      setTableHeight(h)
    }
    // Defer one frame so collapse/expand transitions settle before measuring.
    const id = requestAnimationFrame(recompute)
    window.addEventListener('resize', recompute)
    return () => { cancelAnimationFrame(id); window.removeEventListener('resize', recompute) }
  }, [focusMode, filtersOpen, collectionKpiOpen, financialsKpiOpen, applied.sport, mappedFilter, special, selectedIds.size, total, loading])

  function toggleCol(key) {
    setColVisible(prev => ({ ...prev, [key]: !prev[key] }))
  }

  // Close the column menu on outside click or Escape
  useEffect(() => {
    if (!showColMenu) return
    function onDocClick(e) { if (colMenuRef.current && !colMenuRef.current.contains(e.target)) setShowColMenu(false) }
    function onKey(e) { if (e.key === 'Escape') setShowColMenu(false) }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDocClick); document.removeEventListener('keydown', onKey) }
  }, [showColMenu])

  // Close the Export menu on outside click / Escape.
  useEffect(() => {
    if (!showExportMenu) return
    function onDocClick(e) { if (exportMenuRef.current && !exportMenuRef.current.contains(e.target)) setShowExportMenu(false) }
    function onKey(e) { if (e.key === 'Escape') setShowExportMenu(false) }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDocClick); document.removeEventListener('keydown', onKey) }
  }, [showExportMenu])

  // Actually DELETE a set of cards on the server (called after the undo window).
  async function commitDelete(rowsToDelete) {
    for (const row of rowsToDelete) {
      try {
        const res = await fetch(`${API.MYCARDS}/card/${row.ID}?owner=${encodeURIComponent(owner)}`, { method: 'DELETE' })
        if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.error || `Delete failed (${res.status})`) }
      } catch (err) {
        showToast(`❌ Couldn't delete ${row.Name}: ${err.message}`, 'error')
      }
    }
  }

  // Deferred delete with undo: optimistically remove rows from the grid, show
  // an undo banner, and only hit the server after the window elapses.
  function deferDelete(rowsToDelete) {
    if (!rowsToDelete.length) return
    // Commit any prior pending delete immediately so we don't lose it.
    if (pendingDelete) { clearTimeout(pendingDelete.timer); commitDelete(pendingDelete.rows) }
    const ids = new Set(rowsToDelete.map(r => r.ID))
    setRows(rs => rs.filter(r => !ids.has(r.ID)))
    setSelectedIds(prev => { const n = new Set(prev); ids.forEach(id => n.delete(id)); return n })
    const timer = setTimeout(() => {
      commitDelete(rowsToDelete)
      setPendingDelete(null)
    }, 6000)
    setPendingDelete({ rows: rowsToDelete, timer })
  }

  function undoDelete() {
    if (!pendingDelete) return
    clearTimeout(pendingDelete.timer)
    // Restore the removed rows into the grid (re-sort by putting them back and
    // letting the next fetch normalize order; simplest is to prepend).
    setRows(rs => {
      const existing = new Set(rs.map(r => r.ID))
      const restored = pendingDelete.rows.filter(r => !existing.has(r.ID))
      return [...restored, ...rs]
    })
    setPendingDelete(null)
  }

  function handleDeleteRow(row) {
    deferDelete([row])
  }

  // ── Bulk selection ────────────────────────────────────────────────────────
  function toggleSelect(id) {
    setSelectedIds(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })
  }
  function toggleSelectAllOnPage() {
    setSelectedIds(prev => {
      const pageIds = rows.map(r => r.ID)
      const allSelected = pageIds.every(id => prev.has(id))
      const n = new Set(prev)
      if (allSelected) pageIds.forEach(id => n.delete(id))
      else pageIds.forEach(id => n.add(id))
      return n
    })
  }
  function clearSelection() { setSelectedIds(new Set()) }

  function bulkDeleteSelected() {
    const toDelete = rows.filter(r => selectedIds.has(r.ID))
    if (toDelete.length) deferDelete(toDelete)
  }

  // Refresh prices for just the selected mapped cards (uses the background job).
  async function bulkRefreshSelected() {
    const ids = rows.filter(r => selectedIds.has(r.ID) && (r.pricecharting_id || r.sportscardspro_id)).map(r => r.ID)
    if (!ids.length) { showToast('No mapped cards selected', 'info'); return }
    await startBulkRefresh(ids)
  }

  // Bulk-set one field on all selected rows (#2067). Reuses the per-card save
  // endpoint (which validates/coerces the column), then patches rows locally.
  async function bulkSetField() {
    if (!bulkField) { showToast('Pick a field to set', 'info'); return }
    const ids = [...selectedIds]
    if (!ids.length) return
    setBulkSetting(true)
    let ok = 0, fail = 0
    for (const id of ids) {
      try {
        const res = await fetch(`${API.MYCARDS}/individual/${id}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ column: bulkField, value: bulkFieldValue, owner }),
        })
        if (!res.ok) throw new Error()
        ok++
      } catch { fail++ }
    }
    setRows(rs => rs.map(r => selectedIds.has(r.ID) ? { ...r, [bulkField]: bulkFieldValue } : r))
    setBulkSetting(false)
    showToast(`Set ${bulkField} on ${ok} card${ok === 1 ? '' : 's'}${fail ? `, ${fail} failed` : ''}`, fail ? 'error' : 'success')
    setBulkField(''); setBulkFieldValue('')
  }

  // Saved filter views (persisted per owner in localStorage)
  function persistViews(v) {
    setSavedViews(v)
    localStorage.setItem(`cs_indcards_views_${owner}`, JSON.stringify(v))
  }
  function saveCurrentView() {
    const name = window.prompt('Name this view:')
    if (!name) return
    const view = { name, sport: filters.sport, player: filters.name, mappedFilter, perpage, sortCol, sortDir, cols: colVisible }
    persistViews([...savedViews.filter(v => v.name !== name), view])
    showToast(`Saved view "${name}"`, 'success')
  }
  function applyView(name) {
    const v = savedViews.find(x => x.name === name)
    if (!v) return
    setFilters({ sport: v.sport, name: v.player })
    setApplied({ sport: v.sport, name: v.player })
    setMappedFilter(v.mappedFilter ?? 'all')
    setPerpage(v.perpage ?? 50)
    setSortCol(v.sortCol ?? 'Card')
    setSortDir(v.sortDir ?? 'desc')
    // Restore the view's visible-column preset too (#2068). Older saved views
    // won't have `cols`, in which case the current columns are left as-is.
    if (v.cols && typeof v.cols === 'object') {
      setColVisible(v.cols)
      localStorage.setItem(COL_VIS_KEY, JSON.stringify(v.cols))
    }
    setPage(1)
  }
  function deleteView(name) {
    persistViews(savedViews.filter(v => v.name !== name))
    showToast(`Deleted view "${name}"`, 'info')
  }

  const totalpages = Math.ceil(total / perpage)

  // Update URL when state changes
  useEffect(() => {
    const newUrl = buildUrl({
      page: page > 1 ? page : null,
      perpage: perpage !== 50 ? perpage : null,
      sort: sortCol !== 'Card' ? sortCol : null,
      dir: sortDir !== 'desc' ? sortDir : null,
      sport: applied.sport || null,
      name: applied.name || null
    })
    window.history.replaceState({}, '', newUrl)
  }, [page, perpage, sortCol, sortDir, applied])

  const fetchData = useCallback(() => {
    if (!applied.sport) return
    setLoading(true)
    const params = new URLSearchParams({ owner, page, perpage, sort: sortCol, dir: sortDir, sport: applied.sport, name: applied.name })
    if (mappedFilter !== 'all') params.set('mapped', mappedFilter === 'mapped' ? 'true' : 'false')
    if (special === 'rookie') params.set('rookie', 'true')
    if (special === 'serial') params.set('serial', 'true')
    fetch(`${API.MYCARDS}/individual?${params}`, { cache: 'no-store' })
      .then(r => r.json())
      .then(d => {
        if (d.error) throw new Error(d.error)
        setRows(d.rows)
        setTotal(d.total)
        setStats(d.stats)
        setMapping(d.mapping)
        setHistory(d.history || null)
        setLastUpdated(new Date())
        setLoading(false)
      })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [owner, page, perpage, sortCol, sortDir, applied.sport, applied.name, mappedFilter, special])

  useEffect(() => { 
    fetchData() 
  }, [owner, page, perpage, sortCol, sortDir, applied.sport, applied.name, mappedFilter, special])

  // Debounced live search (#2066): as the user types in the name field, apply
  // it ~400ms after they stop so the server-side filter runs without a button
  // press or a request per keystroke. The Apply button / Enter still work and
  // short-circuit the debounce. Only the name is debounced; the Sport dropdown
  // still applies explicitly.
  useEffect(() => {
    if (filters.name === applied.name) return
    const t = setTimeout(() => {
      setApplied(a => ({ ...a, name: filters.name }))
      setPage(1)
    }, 400)
    return () => clearTimeout(t)
  }, [filters.name, applied.name])

  function handleSort(col) {
    if (sortCol === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else {
      setSortCol(col)
      // Prices/counts read best highest-first; text & ids ascending-first.
      const descFirst = ['Value', 'EbayAvg', 'EbayMed', 'EbayCount']
      setSortDir(descFirst.includes(col) ? 'desc' : 'asc')
    }
    setPage(1)
  }

  function handleApply() { setApplied({ ...filters }); setPage(1) }
  function handleClear() { setFilters({ sport: '', name: '' }); setApplied({ sport: '', name: '' }); setMappedFilter('all'); setSpecial(null); setPage(1) }

  // KPI click-to-filter helpers (keep table filters in sync with the dashboard)
  function toggleSpecial(kind) { setSpecial(s => (s === kind ? null : kind)); setPage(1) }
  function toggleMappedFilter(kind) { setMappedFilter(f => (f === kind ? 'all' : kind)); setPage(1) }
  function showAllCards() { setSpecial(null); setMappedFilter('all'); setPage(1) }

  function handleSaved(id, column, value) {
    setRows(r => r.map(row => row.ID === id
      ? { ...row, [column]: value, ...(column === 'UngradedPrice' ? { price_checked_at: new Date().toISOString() } : {}) }
      : row))
  }

  function handlePriceLinked(cardId, linkedId) {
    setRows(r => r.map(row => {
      if (row.ID === cardId) {
        // Use the canonical SPORTS_CARDPRO list so sports/TCG classification
        // matches AddCards and routes the linked id to the correct field
        const isSportsCard = applied.sport && SPORTS_CARDPRO.includes(applied.sport)
        if (isSportsCard) {
          return { ...row, sportscardspro_id: linkedId }
        } else {
          return { ...row, pricecharting_id: linkedId }
        }
      }
      return row
    }))
  }

  function handlePriceApplied(cardId, price, gradeLabel) {
    setRows(r => r.map(row => row.ID === cardId ? { ...row, UngradedPrice: price, price_checked_at: new Date().toISOString(), ...(gradeLabel !== undefined ? { Graded: gradeLabel } : {}) } : row))
  }

  function openPriceModal(card) {
    setSelectedCardForPrice(card)
    setPriceModalOpen(true)
  }

  function closePriceModal() {
    setPriceModalOpen(false)
    setSelectedCardForPrice(null)
    // No full reload here: the modal's actions (apply price/grade, link
    // product, save eBay stats) update the affected row in place via the
    // handlers below, so the grid reflects changes without a refetch — which
    // keeps the user's scroll position on the same record.
  }

  function handleEbayStatsSaved(cardId, { avg, median, count }) {
    setRows(r => r.map(row => row.ID === cardId
      ? { ...row, ebay_avg_price: avg, ebay_median_price: median, ebay_active_count: count }
      : row))
  }

  function openEbayModal(card) {
    setSelectedCardForEbay(card)
    setEbayModalOpen(true)
  }

  function closeEbayModal() {
    setEbayModalOpen(false)
    setSelectedCardForEbay(null)
  }



  function handleBulkRefresh() { startBulkRefresh() }

  // Starts the background bulk-refresh job and polls its progress. Pass an
  // array of card ids to refresh only those ("refresh selected"), or omit to
  // refresh all of the owner's mapped cards.
  async function startBulkRefresh(cardIds) {
    setBulkRefreshing(true)
    setBulkProgress(null)
    try {
      const response = await fetch(`${API.MYCARDS}/bulk-refresh-prices`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cardIds ? { owner, cardIds } : { owner })
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Bulk refresh failed')

      if (!data.jobId || data.done) {
        showToast(data.message || `✓ Nothing to refresh`, 'info')
        setBulkRefreshing(false)
        return
      }

      setBulkProgress({ total: data.total, processed: 0 })
      // Poll progress every 1.5s until done.
      const poll = setInterval(async () => {
        try {
          const s = await fetch(`${API.MYCARDS}/bulk-refresh-status/${data.jobId}`).then(r => r.json())
          setBulkProgress({ total: s.total, processed: s.processed })
          if (s.done) {
            clearInterval(poll)
            setBulkRefreshing(false)
            setBulkProgress(null)
            showToast(`✓ Refreshed ${s.updated} of ${s.total} cards${s.errorCount ? ` (${s.errorCount} errors)` : ''}`, 'success')
            fetchData()
          }
        } catch {
          clearInterval(poll)
          setBulkRefreshing(false)
          setBulkProgress(null)
          showToast('❌ Lost track of the refresh job', 'error')
        }
      }, 1500)
    } catch (err) {
      showToast(`❌ ${err.message}`, 'error')
      setBulkRefreshing(false)
    }
  }

  function SortTh({ col, label, style = {} }) {
    const active = sortCol === col
    return (
      <span
        className="sortable"
        role="button"
        tabIndex={0}
        aria-label={`Sort by ${label}${active ? (sortDir === 'asc' ? ', ascending' : ', descending') : ''}`}
        style={{ cursor: 'pointer', ...style }}
        onClick={() => handleSort(col)}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSort(col) } }}
      >
        {label} {active ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}
      </span>
    )
  }

  if (!owner) return <div className="opp-empty">No user logged in.</div>
  if (error)  return <div className="opp-error" role="alert">⚠️ {error}</div>

  return (
    <div>
      {/* Filters collapse toggle (only once a sport is chosen) */}
      {!focusMode && applied.sport && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: filtersOpen ? '0.5rem' : '1rem' }}>
          <button className="btn-cancel" onClick={() => setFiltersOpen(o => !o)} style={{ padding: '0.2rem 0.6rem', fontSize: '0.78rem', minHeight: 0, height: 28, lineHeight: 1 }} title={filtersOpen ? 'Hide filters to enlarge the table' : 'Show filters'}>
            {filtersOpen ? '▾ Filters' : '▸ Filters'}
          </button>
          {!filtersOpen && (
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {applied.sport}{applied.name ? ` · "${applied.name}"` : ''}{mappedFilter !== 'all' ? ` · ${mappedFilter === 'mapped' ? 'Matched' : 'Not matched'}` : ''}{special ? ` · ${special === 'rookie' ? 'Rookie' : 'Serial #'}` : ''}{total > 0 ? ` · ${total.toLocaleString()} cards` : ''}
            </span>
          )}
        </div>
      )}

      {/* Filters */}
      {!focusMode && filtersOpen && (
      <div className="opp-toolbar" style={{ marginBottom: '1rem', background: 'var(--card)', borderRadius: 'var(--radius)', border: '1px solid var(--border)', flexWrap: 'wrap' }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Sport</label>
          <select className="opp-filter" value={filters.sport} onChange={e => setFilters(f => ({ ...f, sport: e.target.value }))}>
            <option value="">Select a sport</option>
            <option value="All">All</option>
            {SPORTS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div style={{ flex: 2, minWidth: 180 }}>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Player Name</label>
          <input className="opp-search" placeholder="e.g. Jordan" value={filters.name} onChange={e => setFilters(f => ({ ...f, name: e.target.value }))} onKeyDown={e => e.key === 'Enter' && handleApply()} />
        </div>
        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'flex-end' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Saved Views</label>
            <select
              className="opp-filter"
              value=""
              onChange={e => { if (e.target.value) applyView(e.target.value) }}
              title="Apply a saved view"
            >
              <option value="">{savedViews.length ? 'Apply a view…' : 'No saved views'}</option>
              {savedViews.map(v => <option key={v.name} value={v.name}>{v.name}</option>)}
            </select>
          </div>
          <button className="btn-cancel" onClick={saveCurrentView} title="Save current filters as a view" style={{ padding: '0 0.6rem', fontSize: '0.8rem', minHeight: 0, height: 32, lineHeight: 1 }}>💾 Save View</button>
          {savedViews.length > 0 && (
            <button className="btn-cancel" onClick={() => { const n = window.prompt('Delete which view? Enter exact name:'); if (n) deleteView(n) }} title="Delete a saved view" style={{ padding: '0 0.6rem', fontSize: '0.8rem', minHeight: 0, height: 32, lineHeight: 1 }}>🗑️</button>
          )}
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Per Page</label>
          <select className="opp-filter" value={perpage} onChange={e => { setPerpage(Number(e.target.value)); setPage(1) }}>
            {[25, 50, 100, 150, 200].map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Matched</label>
          <div style={{ display: 'flex', borderRadius: 'var(--radius)', overflow: 'hidden', border: '1px solid var(--border)' }}>
            {[
              { value: 'all', label: 'Show All' },
              { value: 'mapped', label: 'Matched' },
              { value: 'unmapped', label: 'Not Matched' }
            ].map(opt => (
              <button
                key={opt.value}
                onClick={() => { setMappedFilter(opt.value); setPage(1) }}
                style={{
                  padding: '0.35rem 0.6rem',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  border: 'none',
                  cursor: 'pointer',
                  background: mappedFilter === opt.value ? 'var(--blue)' : 'var(--card)',
                  color: mappedFilter === opt.value ? 'white' : 'var(--text-muted)',
                  transition: 'all 0.2s',
                  minHeight: 0, minWidth: 0, height: 28, lineHeight: 1
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Highlights</label>
          <div style={{ display: 'flex', borderRadius: 'var(--radius)', overflow: 'hidden', border: '1px solid var(--border)' }}>
            {[
              { value: null, label: 'All' },
              { value: 'rookie', label: '⭐ Rookie' },
              { value: 'serial', label: "🔢 Serial" }
            ].map(opt => (
              <button
                key={opt.value ?? 'all'}
                onClick={() => { setSpecial(opt.value); setPage(1) }}
                style={{
                  padding: '0.35rem 0.6rem',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  border: 'none',
                  cursor: 'pointer',
                  background: special === opt.value ? 'var(--blue)' : 'var(--card)',
                  color: special === opt.value ? 'white' : 'var(--text-muted)',
                  transition: 'all 0.2s',
                  minHeight: 0, minWidth: 0, height: 28, lineHeight: 1
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end' }}>
          <button 
            className="btn-save" 
            onClick={handleApply}
            style={{ 
              opacity: loading ? 0.6 : 1, 
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'all 0.3s ease',
              background: loading ? 'var(--orange)' : 'var(--blue)',
              minHeight: 0, height: 32, lineHeight: 1, padding: '0 0.9rem'
            }}
            disabled={loading}
          >
            {loading ? '⏳ Applying...' : '✓ Apply'}
          </button>
          <button 
            className="btn-cancel" 
            onClick={handleClear}
            disabled={loading}
            style={{ opacity: loading ? 0.6 : 1, cursor: loading ? 'not-allowed' : 'pointer', minHeight: 0, height: 32, lineHeight: 1, padding: '0 0.9rem' }}
          >
            Clear
          </button>
          {applied.sport && (
            <button 
              className="btn-save" 
              onClick={handleBulkRefresh}
              disabled={bulkRefreshing}
              title="Refresh prices for all mapped cards"
              style={{ opacity: bulkRefreshing ? 0.6 : 1, cursor: bulkRefreshing ? 'not-allowed' : 'pointer', minHeight: 0, height: 32, lineHeight: 1, padding: '0 0.9rem' }}
            >
              {bulkRefreshing ? (bulkProgress ? `⏳ ${bulkProgress.processed}/${bulkProgress.total}` : '⏳ Starting…') : '🔄 Bulk Refresh'}
            </button>
          )}
        </div>
        {total > 0 && <div style={{ marginLeft: 'auto', fontSize: '0.8rem', color: 'var(--text-muted)', alignSelf: 'flex-end' }}>{total.toLocaleString()} cards</div>}
      </div>
      )}

      {/* Active-filter chips */}
      {!focusMode && applied.sport && (applied.name || mappedFilter !== 'all' || special) && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.75rem', alignItems: 'center' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Filters:</span>
          {applied.name && (
            <FilterChip label={`Name: "${applied.name}"`} onRemove={() => { setFilters(f => ({ ...f, name: '' })); setApplied(a => ({ ...a, name: '' })); setPage(1) }} />
          )}
          {mappedFilter !== 'all' && (
            <FilterChip label={mappedFilter === 'mapped' ? 'Matched' : 'Not matched'} onRemove={() => { setMappedFilter('all'); setPage(1) }} />
          )}
          {special && (
            <FilterChip label={special === 'rookie' ? '⭐ Rookie' : '🔢 Serial #'} onRemove={() => { setSpecial(null); setPage(1) }} />
          )}
          <button onClick={handleClear} style={{ background: 'none', border: 'none', color: 'var(--blue)', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', padding: '0.1rem 0.3rem' }}>Clear all</button>
        </div>
      )}

      {!applied.sport && (
        <div className="opp-empty" style={{ background: 'rgba(2,113,235,0.06)', borderRadius: 'var(--radius)', padding: '1.5rem', textAlign: 'center' }}>
          Please select a sport to view your cards.
        </div>
      )}

      {!focusMode && applied.sport && stats && (
        <div style={{ marginBottom: 'var(--sp-6)', opacity: loading ? 0.6 : 1, transition: 'opacity 0.3s ease' }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
            {lastUpdated && (
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                Updated {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
            <button className="btn-cancel" onClick={fetchData} disabled={loading} style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }} title="Refresh KPIs">
              🔄 Refresh
            </button>
          </div>
          {loading
            ? <SkeletonKpis count={8} />
            : (() => {
                const profit = Number(stats.value_sum || 0) - Number(stats.cost_sum || 0)
                const roi = Number(stats.cost_sum) > 0 ? Math.round((profit / Number(stats.cost_sum)) * 100) : null
                const pct = (n) => (stats.total ? `${Math.round((Number(n || 0) / stats.total) * 100)}% of collection` : undefined)
                return (
                  <div className="kpi-groups-row">
                    <div className="kpi-group kpi-group--collection">
                      <button
                        onClick={() => setCollectionKpiOpen(o => !o)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', padding: 0, width: '100%', textAlign: 'left' }}
                        aria-expanded={collectionKpiOpen}
                        title={collectionKpiOpen ? 'Collapse' : 'Expand'}
                      >
                        <span style={{ transition: 'transform 0.2s', transform: collectionKpiOpen ? 'rotate(90deg)' : 'rotate(0deg)', display: 'inline-block', fontSize: '0.7rem', color: 'var(--text-muted)' }}>▶</span>
                        <div className="kpi-group-title" style={{ margin: 0 }}>Collection</div>
                      </button>
                      {collectionKpiOpen && (
                        <div className="kpi-grid--inline">
                          <AnimatedKpiCard label="Total Cards" icon="🃏" rawValue={stats.total} accent="var(--blue)"
                            sparkline={history?.total}
                            onClick={showAllCards} active={special === null && mappedFilter === 'all'} />
                          <AnimatedKpiCard label="Rookie Cards" icon="⭐" rawValue={stats.rookies} accent="var(--green)"
                            subtitle={pct(stats.rookies)}
                            onClick={() => toggleSpecial('rookie')} active={special === 'rookie'} />
                          <AnimatedKpiCard label="Serial #'d" icon="🔢" rawValue={stats.serial} accent="var(--purple)"
                            subtitle={pct(stats.serial)}
                            onClick={() => toggleSpecial('serial')} active={special === 'serial'} />
                          {mapping && (
                            <MappingRing percentage={mapping.percentage} mapped={mapping.mapped_cards} total={mapping.total_cards}
                              onClick={() => toggleMappedFilter('unmapped')} active={mappedFilter === 'unmapped'} />
                          )}
                        </div>
                      )}
                    </div>
                    <div className="kpi-group kpi-group--financials">
                      <button
                        onClick={() => setFinancialsKpiOpen(o => !o)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', padding: 0, width: '100%', textAlign: 'left' }}
                        aria-expanded={financialsKpiOpen}
                        title={financialsKpiOpen ? 'Collapse' : 'Expand'}
                      >
                        <span style={{ transition: 'transform 0.2s', transform: financialsKpiOpen ? 'rotate(90deg)' : 'rotate(0deg)', display: 'inline-block', fontSize: '0.7rem', color: 'var(--text-muted)' }}>▶</span>
                        <div className="kpi-group-title" style={{ margin: 0 }}>Financials</div>
                      </button>
                      {financialsKpiOpen && (
                        <div className="kpi-grid--inline">
                          <AnimatedKpiCard hero label="Total Value" icon="💰" rawValue={stats.value_sum} accent="var(--green)" isFloat
                            sparkline={history?.value} />
                          <AnimatedKpiCard label="Total Cost" icon="🧾" rawValue={stats.cost_sum} accent="var(--orange)" isFloat
                            sparkline={history?.cost} />
                          <AnimatedKpiCard hero label="Profit / Loss" icon={profit >= 0 ? '📈' : '📉'} rawValue={profit}
                            accent={profit >= 0 ? 'var(--green)' : 'var(--red)'} isFloat signed
                            sparkline={history?.profit}
                            trend={roi !== null ? { positive: profit >= 0, text: `${Math.abs(roi)}% ROI` } : undefined} />
                        </div>
                      )}
                    </div>
                  </div>
                )
              })()
          }
        </div>
      )}

      {applied.sport && (
        <div className="opp-section">
          <div className="opp-toolbar-sticky">
            <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
              {total > 0 ? <>{total.toLocaleString()} cards</> : 'No cards'}
            </span>
            <button
              className="btn-cancel"
              onClick={() => { setSortCol('Card'); setSortDir('asc'); setPage(1) }}
              style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem', minHeight: 0, height: 28, lineHeight: 1, ...(sortCol === 'Card' && sortDir === 'asc' ? { background: 'var(--blue)', color: 'white', borderColor: 'var(--blue)' } : {}) }}
              title="Sort by Set (A→Z), then card number — like a binder"
            >📚 Set + #</button>
            {selectedIds.size > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginLeft: '0.75rem', padding: '0.2rem 0.6rem', background: 'rgba(2,113,235,0.08)', border: '1px solid rgba(2,113,235,0.25)', borderRadius: '999px' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--blue)' }}>{selectedIds.size} selected</span>
                <button className="btn-cancel" onClick={bulkDeleteSelected} style={{ padding: '0.15rem 0.5rem', fontSize: '0.72rem', minHeight: 0, height: 26, lineHeight: 1, color: 'var(--red)' }} title="Delete selected cards">🗑️ Delete</button>
                <button className="btn-cancel" onClick={bulkRefreshSelected} disabled={bulkRefreshing} style={{ padding: '0.15rem 0.5rem', fontSize: '0.72rem', minHeight: 0, height: 26, lineHeight: 1 }} title="Refresh prices for selected mapped cards">🔄 Refresh</button>
                {/* Bulk field edit (#2067): set one field on all selected rows */}
                <select value={bulkField} onChange={e => setBulkField(e.target.value)} disabled={bulkSetting} title="Set a field on all selected cards" style={{ height: 26, fontSize: '0.72rem', borderRadius: 4, border: '1px solid var(--gray-400)', background: 'var(--card)', color: 'var(--text)' }}>
                  <option value="">Set field…</option>
                  <option value="PurchaseName">Purchase Name</option>
                  <option value="Cost">Cost</option>
                  <option value="Grade">Grade</option>
                  <option value="GradingCompany">Grading Co.</option>
                  <option value="Type">Type</option>
                  <option value="Graded">Graded</option>
                </select>
                {bulkField && (
                  <>
                    <input value={bulkFieldValue} onChange={e => setBulkFieldValue(e.target.value)} placeholder="value" disabled={bulkSetting}
                      onKeyDown={e => { if (e.key === 'Enter') bulkSetField() }}
                      style={{ height: 26, width: 90, fontSize: '0.72rem', padding: '0 0.35rem', borderRadius: 4, border: '1px solid var(--gray-400)', background: 'var(--card)', color: 'var(--text)' }} />
                    <button className="btn-save" onClick={bulkSetField} disabled={bulkSetting} style={{ padding: '0.15rem 0.5rem', fontSize: '0.72rem', minHeight: 0, height: 26, lineHeight: 1 }} title="Apply to selected">{bulkSetting ? '…' : 'Apply'}</button>
                  </>
                )}
                <button className="btn-cancel" onClick={clearSelection} style={{ padding: '0.15rem 0.5rem', fontSize: '0.72rem', minHeight: 0, height: 26, lineHeight: 1 }} title="Clear selection">Clear</button>
              </div>
            )}
            <div style={{ flex: 1 }} />
            {lastUpdated && (
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                Updated {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
            <button
              className="btn-cancel"
              onClick={() => setFocusMode(f => !f)}
              aria-pressed={focusMode}
              style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem', ...(focusMode ? { background: 'var(--blue)', color: 'white', borderColor: 'var(--blue)' } : {}) }}
              title={focusMode ? 'Show filters & KPIs' : 'Focus mode: hide filters & KPIs to maximize the table'}
            >
              {focusMode ? '🔎 Focus: On' : '🔎 Focus'}
            </button>
            <button className="btn-cancel" onClick={fetchData} disabled={loading} style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }} title="Refresh the list & KPIs">🔄 Refresh</button>
            <div style={{ position: 'relative' }} ref={exportMenuRef}>
              <button className="btn-cancel" onClick={() => setShowExportMenu(s => !s)} aria-expanded={showExportMenu} aria-haspopup="menu" style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }} title="Export options">⬇ Export ▾</button>
              {showExportMenu && (
                <div role="menu" style={{ position: 'absolute', right: 0, top: '100%', marginTop: '0.25rem', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', boxShadow: 'var(--shadow-lg)', zIndex: 60, padding: '0.35rem', minWidth: 190 }}>
                  <button role="menuitem" className="btn-cancel" onClick={() => { exportIndividualCSV(rows); setShowExportMenu(false) }} disabled={!rows.length} style={{ display: 'block', width: '100%', textAlign: 'left', border: 'none', padding: '0.35rem 0.5rem', fontSize: '0.8rem' }} title="Export the current view to CSV">Current view (CSV)</button>
                  <button role="menuitem" className="btn-cancel" onClick={() => { exportFullCollection('csv'); setShowExportMenu(false) }} style={{ display: 'block', width: '100%', textAlign: 'left', border: 'none', padding: '0.35rem 0.5rem', fontSize: '0.8rem' }} title="Export your entire collection to CSV">Full collection (CSV)</button>
                  <button role="menuitem" className="btn-cancel" onClick={() => { exportFullCollection('json'); setShowExportMenu(false) }} style={{ display: 'block', width: '100%', textAlign: 'left', border: 'none', padding: '0.35rem 0.5rem', fontSize: '0.8rem' }} title="Export your entire collection to JSON">Full collection (JSON)</button>
                </div>
              )}
            </div>
            <button className="btn-cancel" onClick={() => setImportOpen(true)} style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }} title="Bulk import/update cards from a CSV">⬆ Import CSV</button>
            <button className="btn-cancel" onClick={() => setMappingOpen(true)} style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }} title="Work through unmapped cards and link each to a price source">🔗 Map Unmapped</button>
            <div style={{ position: 'relative' }} ref={colMenuRef}>
              <button className="btn-cancel" onClick={() => setShowColMenu(s => !s)} aria-expanded={showColMenu} style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }} title="Show/hide columns">⚙ Columns</button>
              {showColMenu && (
                <div style={{ position: 'absolute', right: 0, top: '100%', marginTop: '0.25rem', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', boxShadow: 'var(--shadow-lg)', zIndex: 60, padding: '0.5rem', minWidth: 140 }}>
                  {COLS.map(c => (
                    <label key={c.key} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.25rem 0.3rem', fontSize: '0.8rem', cursor: 'pointer' }}>
                      <input type="checkbox" checked={!!colVisible[c.key]} onChange={() => toggleCol(c.key)} />
                      {c.label}
                    </label>
                  ))}
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.25rem 0.3rem', fontSize: '0.8rem', cursor: 'pointer', borderTop: '1px solid var(--border)', marginTop: '0.25rem', paddingTop: '0.4rem' }}>
                    <input type="checkbox" checked={colVisible.Image !== false} onChange={() => toggleCol('Image')} />
                    Image
                  </label>
                </div>
              )}
            </div>
            <DensityToggle density={density} onChange={setDensity} />
          </div>

          <div ref={tableWrapRef} className="opp-table-wrap" style={{ height: tableHeight ? `${tableHeight}px` : '65vh', maxHeight: 'none' }}>
            {loading ? <SkeletonTable rows={10} cols={10} /> : rows.length === 0 ? (
              <EmptyState icon="🃏" title="No cards found" message="Try adjusting your filters or search for a different player name." />
            ) : isMobile ? (
              <ul className="mcard-list">
                {rows.map(row => {
                  const isMapped = !!row.pricecharting_id || !!row.sportscardspro_id
                  const needsUpdate = !row.UngradedPrice || Number(row.UngradedPrice) === 0
                  const selected = selectedIds.has(row.ID)
                  return (
                    <li key={row.ID} className={`mcard ${selected ? 'is-selected' : ''}`}>
                      <label className="mcard-select" title="Select">
                        <input type="checkbox" checked={selected} onChange={() => toggleSelect(row.ID)} aria-label={`Select ${row.Name}`} />
                      </label>
                      <div className="mcard-thumb" onClick={() => { setSelectedCardForDrawer(row); setDrawerOpen(true) }}>
                        {row.ImageUrl
                          ? <img src={row.ImageUrl} alt={row.Name} loading="lazy" onError={e => { e.target.style.display = 'none' }} />
                          : <span className="mcard-thumb-ph" aria-hidden="true">🃏</span>}
                      </div>
                      <button className="mcard-body" onClick={() => { setSelectedCardForDrawer(row); setDrawerOpen(true) }}>
                        <span className="mcard-name">{row.Name || '—'}</span>
                        <span className="mcard-sub">{[row.Year, row.Card].filter(Boolean).join(' ')}{row.Number ? ` · #${row.Number}` : ''}</span>
                        <span className="mcard-meta">
                          <span className={`mcard-val ${needsUpdate ? 'is-missing' : ''}`}>{needsUpdate ? 'No value' : fcur(row.UngradedPrice)}</span>
                          <span className="mcard-qty">Qty {fnum(row.Qty ?? 1)}</span>
                          {row.GradingCompany ? <span className="mcard-grade">{row.GradingCompany} {row.Grade}</span> : null}
                          <span className={`mcard-map ${isMapped ? 'ok' : 'no'}`} title={isMapped ? 'Price mapped' : 'Not mapped'}>{isMapped ? '✓ mapped' : '✗ unmapped'}</span>
                        </span>
                      </button>
                      <div className="mcard-actions">
                        <button onClick={() => { setSelectedCardForDrawer(row); setDrawerOpen(true) }} aria-label={`View details for ${row.Name}`} title="Details">📋</button>
                        <button onClick={() => openPriceModal(row)} aria-label={`Price lookup for ${row.Name}`} title="Price">💰</button>
                        <button onClick={() => handleDeleteRow(row)} aria-label={`Delete ${row.Name}`} title="Delete">🗑️</button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <table className={`opp-table indcards-table table-density-${density}`} style={{ width: '100%' }}>
                <thead className="sticky-header">
                  <tr>
                    <th style={{ width: 132, minWidth: 132, textAlign: 'center', padding: '0.3rem 0.2rem', fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, position: 'sticky', left: 0, top: 0, background: 'var(--card)', zIndex: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem' }}>
                        <input
                          type="checkbox"
                          title="Select all on this page"
                          checked={rows.length > 0 && rows.every(r => selectedIds.has(r.ID))}
                          ref={el => { if (el) el.indeterminate = rows.some(r => selectedIds.has(r.ID)) && !rows.every(r => selectedIds.has(r.ID)) }}
                          onChange={toggleSelectAllOnPage}
                          style={{ width: 15, height: 15, minWidth: 15, minHeight: 15, maxWidth: 15, maxHeight: 15, margin: 0, padding: 0, cursor: 'pointer', flexShrink: 0, accentColor: 'var(--blue)' }}
                        />
                        Actions
                      </div>
                    </th>
                    {colVisible.Image !== false && <th style={{ width: 56, minWidth: 56, textAlign: 'center' }}>Img</th>}
                    {COLS.filter(c => colVisible[c.key]).map(c => (
                      <th key={c.key} data-col={c.key} aria-sort={c.sortKey && sortCol === c.sortKey ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'} style={{ ...colStyle(c.key), minWidth: c.min, textAlign: c.align || 'left' }}>
                        {c.sortKey ? <SortTh col={c.sortKey} label={c.label} /> : c.label}{resizeHandle(c.key)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, rowIndex) => {
                    const needsUpdate = !row.UngradedPrice || Number(row.UngradedPrice) === 0
                    const isMapped = !!row.pricecharting_id || !!row.sportscardspro_id
                    return (
                      <tr key={row.ID} style={{ background: needsUpdate ? 'rgba(229,62,62,0.05)' : undefined }}>
                        <td data-col="Actions" style={{ width: 132, minWidth: 132, padding: '0.2rem', textAlign: 'center', position: 'sticky', left: 0, background: 'var(--card)', zIndex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.1rem' }}>
                            <input
                              type="checkbox"
                              aria-label={`Select ${row.Name}`}
                              checked={selectedIds.has(row.ID)}
                              onChange={() => toggleSelect(row.ID)}
                              style={{ width: 15, height: 15, minWidth: 15, minHeight: 15, maxWidth: 15, maxHeight: 15, margin: 0, marginRight: '0.15rem', padding: 0, cursor: 'pointer', flexShrink: 0, accentColor: 'var(--blue)' }}
                            />
                            <button
                              onClick={() => { setSelectedCardForDrawer(row); setDrawerOpen(true) }}
                              title="View card details"
                              aria-label={`View details for ${row.Name}`}
                              style={{ background: 'none', border: 'none', fontSize: '0.95rem', cursor: 'pointer', padding: '0.15rem', borderRadius: '3px', transition: 'background 0.2s', color: 'var(--text)', lineHeight: 1 }}
                              onMouseEnter={e => e.target.style.background = 'rgba(2,113,235,0.1)'}
                              onMouseLeave={e => e.target.style.background = 'none'}
                            >📋</button>
                            <button
                              onClick={() => openPriceModal(row)}
                              title="Price lookup"
                              aria-label={`Price lookup for ${row.Name}`}
                              style={{ background: 'none', border: 'none', fontSize: '0.95rem', cursor: 'pointer', padding: '0.15rem', borderRadius: '3px', transition: 'background 0.2s', color: 'var(--text)', lineHeight: 1 }}
                              onMouseEnter={e => e.target.style.background = 'rgba(3,194,82,0.1)'}
                              onMouseLeave={e => e.target.style.background = 'none'}
                            >💰</button>
                            <button
                              onClick={() => handleDeleteRow(row)}
                              title="Delete card"
                              aria-label={`Delete ${row.Name}`}
                              style={{ background: 'none', border: 'none', fontSize: '0.9rem', cursor: 'pointer', padding: '0.15rem', borderRadius: '3px', transition: 'background 0.2s', color: 'var(--text)', lineHeight: 1 }}
                              onMouseEnter={e => e.target.style.background = 'rgba(229,62,62,0.12)'}
                              onMouseLeave={e => e.target.style.background = 'none'}
                            >🗑️</button>
                            <span
                              style={{
                                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                                width: '1.2rem', height: '1.2rem', borderRadius: '999px',
                                fontSize: '0.6rem', fontWeight: 700,
                                background: isMapped ? 'rgba(3,194,82,0.15)' : 'rgba(229,62,62,0.15)',
                                color: isMapped ? 'var(--green)' : 'var(--red)',
                                border: `1px solid ${isMapped ? 'rgba(3,194,82,0.4)' : 'rgba(229,62,62,0.4)'}`
                              }}
                              title={isMapped ? 'Price mapped' : 'Not mapped'}
                            >{isMapped ? '✓' : '✗'}</span>
                          </div>
                        </td>
                        {colVisible.Image !== false && (
                          <td data-col="Image" style={{ width: 56, minWidth: 56, textAlign: 'center', padding: '0.15rem' }}>
                            {row.ImageUrl
                              ? <img src={row.ImageUrl} alt={`${row.Name}`} loading="lazy" onClick={() => setPreviewImg({ url: row.ImageUrl, name: row.Name })} style={{ width: 36, height: 50, objectFit: 'cover', borderRadius: 3, border: '1px solid var(--border)', cursor: 'zoom-in' }} onError={e => { e.target.style.display = 'none' }} />
                              : <span style={{ display: 'inline-flex', width: 36, height: 50, alignItems: 'center', justifyContent: 'center', background: 'var(--gray-100)', borderRadius: 3, fontSize: '1rem' }} title="No image">🃏</span>}
                          </td>
                        )}
                        {COLS.filter(c => colVisible[c.key]).map(c => (
                          <td key={c.key} data-col={c.key} data-label={c.label} style={{
                            ...(c.align === 'right' ? { textAlign: 'right' } : c.align === 'center' ? { textAlign: 'center' } : {}),
                            ...(c.truncate ? { maxWidth: c.max, overflow: 'hidden' } : {}),
                          }}>
                            {c.render
                              ? c.render(row)
                              : (c.key === 'Value' && row.catalog_value != null)
                              ? <span title={`From catalog${row.catalog_card_id ? ` (card #${row.catalog_card_id})` : ''}${row.Grade ? ` · grade ${row.Grade}` : ' · ungraded'}`} style={{ borderBottom: '1px dotted var(--green)', cursor: 'default' }}>{fcur(row.catalog_value)}<span style={{ fontSize: '0.6rem', color: 'var(--green)', marginLeft: 3, verticalAlign: 'super' }}>cat</span></span>
                              : <EditableCell rowId={row.ID} column={c.dataKey} initialValue={row[c.dataKey]} type={c.type} options={c.options} owner={owner} onSaved={handleSaved} truncate={c.truncate} readOnly={c.readOnly} rowIndex={rowIndex} colKey={c.key} title={c.key === 'Value' && row.price_checked_at ? `Value updated ${new Date(row.price_checked_at).toLocaleDateString()}` : (c.key && c.key.startsWith('Ebay') && row.ebay_checked_at ? `eBay snapshot from ${new Date(row.ebay_checked_at).toLocaleDateString()}` : undefined)} />}
                          </td>
                        ))}
                      </tr>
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
              {Array.from({ length: Math.min(5, totalpages) }, (_, i) => {
                const p = Math.max(1, Math.min(page - 2, totalpages - 4)) + i
                return (
                  <button key={p} onClick={() => setPage(p)} style={p === page ? { background: 'var(--blue)', color: 'white', borderColor: 'var(--blue)' } : {}}>
                    {p}
                  </button>
                )
              })}
              <button disabled={page === totalpages} onClick={() => setPage(p => p + 1)}>Next</button>
              <button disabled={page === totalpages} onClick={() => setPage(totalpages)}>Last</button>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Page {page} of {totalpages}</span>
              <input
                type="number" min={1} max={totalpages} value={jumpPage}
                onChange={e => setJumpPage(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { const p = Math.min(Math.max(1, parseInt(jumpPage)), totalpages); setPage(p); setJumpPage('') } }}
                placeholder="Go to..."
                style={{ width: 70, padding: '0.3rem 0.5rem', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius)', fontSize: '0.8rem', background: 'var(--card)', color: 'var(--text)' }}
              />
            </div>
          )}
        </div>
      )}

      {/* CSV import / upsert (#2075) */}
      {importOpen && (
        <MyCardsImportModal owner={owner} onClose={() => setImportOpen(false)} onDone={fetchData} />
      )}

      {/* Mapping assistant (#2076) — pick an unmapped card -> open Find & Link */}
      {mappingOpen && (
        <MappingAssistantModal
          owner={owner}
          sport={applied.sport}
          onClose={() => setMappingOpen(false)}
          onPick={(card) => { setMappingOpen(false); openPriceModal(card) }}
        />
      )}

      {/* Unified Pricing Modal (Value / Find & Link / eBay Listings) */}
      {priceModalOpen && selectedCardForPrice && (
        <CardPricingModal
          card={selectedCardForPrice}
          owner={owner}
          sport={applied.sport}
          onLinked={handlePriceLinked}
          onApplied={handlePriceApplied}
          onStatsSaved={handleEbayStatsSaved}
          onClose={closePriceModal}
        />
      )}

      {/* eBay Push Modal */}
      {ebayModalOpen && selectedCardForEbay && (
        <EbayPushModal
          card={selectedCardForEbay}
          owner={owner}
          onClose={closeEbayModal}
          onPush={(data) => {
            // Optional: handle push response
            console.log('eBay push prepared:', data)
          }}
        />
      )}

      {/* Card Details Drawer */}
      <CardDetailsDrawer
        card={selectedCardForDrawer}
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        sport={applied.sport}
        owner={owner}
        onPriceClick={openPriceModal}
        onEbayClick={openEbayModal}
        onFieldSaved={(id, column, value) => {
          handleSaved(id, column, value)
          // Keep the open drawer's card in sync too
          setSelectedCardForDrawer(prev => prev && prev.ID === id ? { ...prev, [column]: value } : prev)
        }}
      />

      {/* Undo-delete banner (deferred delete window) */}
      {pendingDelete && (
        <div style={{ position: 'fixed', bottom: '1.25rem', left: '50%', transform: 'translateX(-50%)', zIndex: 4000, display: 'flex', alignItems: 'center', gap: '0.75rem', background: 'var(--text)', color: 'var(--card)', padding: '0.6rem 1rem', borderRadius: '999px', boxShadow: '0 6px 24px rgba(0,0,0,0.25)', fontSize: '0.85rem' }} role="status">
          <span>🗑️ Deleted {pendingDelete.rows.length} {pendingDelete.rows.length === 1 ? 'card' : 'cards'}</span>
          <button onClick={undoDelete} style={{ background: 'none', border: 'none', color: 'var(--blue-light, #7fb8ff)', fontWeight: 700, cursor: 'pointer', fontSize: '0.85rem', padding: 0 }}>Undo</button>
        </div>
      )}

      {/* Bulk refresh progress toast */}
      {bulkRefreshing && bulkProgress && (
        <div style={{ position: 'fixed', bottom: '1.25rem', right: '1.25rem', zIndex: 4000, background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', boxShadow: '0 6px 24px rgba(0,0,0,0.18)', padding: '0.75rem 1rem', minWidth: 220 }} role="status">
          <div style={{ fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem' }}>🔄 Refreshing prices… {bulkProgress.processed}/{bulkProgress.total}</div>
          <div style={{ height: 6, background: 'var(--gray-100)', borderRadius: 999, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${bulkProgress.total ? Math.round((bulkProgress.processed / bulkProgress.total) * 100) : 0}%`, background: 'var(--blue)', transition: 'width 0.3s' }} />
          </div>
        </div>
      )}

      {/* Image preview lightbox */}
      {previewImg && (
        <div
          onClick={() => setPreviewImg(null)}
          style={{ position: 'fixed', inset: 0, zIndex: 5000, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem', cursor: 'zoom-out' }}
          role="dialog"
          aria-label="Card image preview"
        >
          <div onClick={e => e.stopPropagation()} style={{ position: 'relative', maxWidth: '90vw', maxHeight: '90vh', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
            <img src={previewImg.url} alt={previewImg.name || 'Card'} style={{ maxWidth: '90vw', maxHeight: '80vh', objectFit: 'contain', borderRadius: 8, boxShadow: '0 8px 40px rgba(0,0,0,0.5)' }} />
            {previewImg.name && <div style={{ color: 'white', fontSize: '0.85rem', textAlign: 'center' }}>{previewImg.name}</div>}
            <button onClick={() => setPreviewImg(null)} style={{ position: 'absolute', top: -12, right: -12, width: 32, height: 32, borderRadius: '50%', border: 'none', background: 'white', color: '#111', fontSize: '1.1rem', cursor: 'pointer', boxShadow: '0 2px 8px rgba(0,0,0,0.3)' }} aria-label="Close preview">✕</button>
          </div>
        </div>
      )}
    </div>
  )
}

export default function IndividualCards(props) {
  return (
    <ErrorBoundary>
      <IndividualCardsInner {...props} />
    </ErrorBoundary>
  )
}
