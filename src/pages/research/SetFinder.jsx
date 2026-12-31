import { useState, useEffect, useCallback, Fragment } from 'react'
import { API } from '../../config/api'
import { readTextFileSmart } from '../../utils/readTextFile'

const PASSFAIL_OPTS = ['Pass', 'Fail', 'PassPrice', 'PassPrice0', 'Complete', 'Duplicate', 'Error']
const CARD_TYPES = ['Base', 'Parallel', 'Insert']

const PASSFAIL_BADGE = {
  'Pass':       { bg: 'rgba(3,194,82,0.15)', color: 'var(--green)', icon: '✓' },
  'PassPrice':  { bg: 'rgba(3,194,82,0.15)', color: 'var(--green)', icon: '✓$' },
  'PassPrice0': { bg: 'rgba(229,62,62,0.12)', color: 'var(--orange)', icon: '⚠' },
  'Complete':   { bg: 'rgba(2,113,235,0.12)', color: 'var(--blue)', icon: '★' },
  'Fail':       { bg: 'rgba(229,62,62,0.12)', color: 'var(--red, #e53e3e)', icon: '✗' },
  'Error':      { bg: 'rgba(229,62,62,0.15)', color: 'var(--red, #e53e3e)', icon: '!' },
  'Duplicate':  { bg: 'rgba(0,0,0,0.08)', color: 'var(--text-muted)', icon: '⊘' },
}
const STATUS_PILLS = [
  { col: 'SetTypeStatus', short: 'ST' },
  { col: 'MFGBrandStatus', short: 'MB' },
  { col: 'CardTypeStatus', short: 'CT' },
]

const inputStyle = {
  width: '100%', padding: '0.15rem 0.35rem', border: '1px solid var(--gray-400)',
  borderRadius: 4, fontSize: '0.8rem', background: 'transparent', color: 'var(--text)',
}

// ── Bulk-add CSV/TSV parsing helpers ────────────────────────────────────────
// Split one CSV/TSV line, honoring quoted fields ("a, b" stays one cell).
function splitCsvLine(line, delim) {
  const out = []
  let cur = '', inQ = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (inQ) {
      if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++ } else inQ = false }
      else cur += c
    } else if (c === '"') { inQ = true }
    else if (c === delim) { out.push(cur); cur = '' }
    else cur += c
  }
  out.push(cur)
  return out
}
// Normalize a header cell for alias lookup: lowercase, strip spaces/_ and slashes.
function normHeader(h) { return String(h).trim().toLowerCase().replace(/[\s_]/g, '').replace(/\//g, '') }
// All 32 Sets columns (DB order) — drives the import template + header mapping.
const SET_COLUMNS = [
  'id', 'PriceInfo', 'CardList', 'TCDB', 'SetName', 'TotalValue', 'TotalCards', 'Memorabilia',
  'Rookie', 'Autograph', 'Serial', 'Brand', 'Manufacturer', 'CardType', 'ParallelInsertVariation',
  'InsertName', 'Average', 'Link', 'Checklist', 'Name', 'Year', 'Category', 'SetType', 'NoValue',
  'UpdatedBy', 'PassFail', 'CardTypeStatus', 'MFGBrandStatus', 'SetTypeStatus', 'ReleaseDate', 'SerialTo',
]
// Recognized header → DB column (built from real columns + a few friendly aliases).
const BULK_COL_ALIASES = {}
SET_COLUMNS.forEach(c => { BULK_COL_ALIASES[normHeader(c)] = c })
Object.assign(BULK_COL_ALIASES, { set: 'SetName', mfg: 'Manufacturer', type: 'CardType', variation: 'ParallelInsertVariation', cards: 'TotalCards' })
// Small action buttons (Link/Find Mfg-Brand) match the old Edit button's height.
const miniBtnStyle = { padding: '0.2rem 0.7rem', fontSize: '0.75rem', minHeight: 0, minWidth: 0, height: 24, lineHeight: 1, border: '1px solid var(--gray-500, #64748b)', flex: '0 0 auto', width: 'fit-content', whiteSpace: 'nowrap' }
// Thin bordered container that visually groups the fields tied to one status
// checkbox (MB / CT / ST), so it's clear which fields each flag covers.
const groupStyle = { display: 'flex', gap: '0.4rem', alignItems: 'flex-end', border: '1px solid var(--gray-400)', borderRadius: 'var(--radius)', padding: '0.35rem 0.5rem', background: 'var(--gray-50)' }
// Same card, tinted light green when its status flag (MB/CT/ST) is Completed.
const groupStyleDone = { ...groupStyle, background: 'rgba(3,194,82,0.12)', borderColor: 'rgba(3,194,82,0.45)' }
// Tiny copy/paste buttons for the release-date clipboard.
const dateBtnStyle = { padding: '0 0.35rem', height: 24, minHeight: 0, lineHeight: 1, fontSize: '0.8rem', cursor: 'pointer', border: '1px solid var(--gray-400)', borderRadius: 4, background: 'var(--card)', color: 'var(--text-muted)' }

// Every field on this page saves itself immediately (blur / change) — there
// is no expand, no Edit button, and no Save button. All fields for a set are
// always visible and always live.

function EditableText({ rowId, column, initialValue, onSave }) {
  const [val, setVal] = useState(initialValue ?? '')
  const [status, setStatus] = useState(null) // 'saving' | 'saved' | 'error'

  useEffect(() => { setVal(initialValue ?? '') }, [initialValue])

  async function handleBlur() {
    if (val === (initialValue ?? '')) return
    setStatus('saving')
    try {
      await onSave(rowId, column, val)
      setStatus('saved')
      setTimeout(() => setStatus(null), 1000)
    } catch {
      setStatus('error')
      setTimeout(() => setStatus(null), 1500)
    }
  }

  const bg = status === 'saving' ? 'rgba(2,113,235,0.08)'
           : status === 'error'  ? 'rgba(229,62,62,0.12)'
           : status === 'saved'  ? 'rgba(3,194,82,0.1)'
           : 'transparent'

  return (
    <input
      type="text"
      value={val}
      onChange={e => setVal(e.target.value)}
      onBlur={handleBlur}
      onKeyDown={e => { if (e.key === 'Enter') e.target.blur() }}
      placeholder="—"
      style={{ ...inputStyle, background: bg, transition: 'background 0.3s' }}
    />
  )
}

function EditableNumber({ rowId, column, initialValue, onSave, max }) {
  const [val, setVal] = useState(initialValue ?? 0)
  const [status, setStatus] = useState(null)

  useEffect(() => { setVal(initialValue ?? 0) }, [initialValue])

  async function handleBlur() {
    let parsed = parseInt(val) || 0
    if (max != null && parsed > max) parsed = max
    setVal(parsed)
    if (parsed === Number(initialValue ?? 0)) return
    setStatus('saving')
    try {
      await onSave(rowId, column, parsed)
      setStatus('saved')
      setTimeout(() => setStatus(null), 1000)
    } catch {
      setStatus('error')
      setTimeout(() => setStatus(null), 1500)
    }
  }

  const bg = status === 'saving' ? 'rgba(2,113,235,0.08)'
           : status === 'error'  ? 'rgba(229,62,62,0.12)'
           : status === 'saved'  ? 'rgba(3,194,82,0.1)'
           : 'transparent'

  return (
    <input
      type="number" min="0" max={max}
      value={val}
      onChange={e => setVal(e.target.value)}
      onBlur={handleBlur}
      onKeyDown={e => { if (e.key === 'Enter') e.target.blur() }}
      style={{ ...inputStyle, width: 70, background: bg, transition: 'background 0.3s' }}
    />
  )
}

function EditableSelect({ rowId, column, initialValue, options, onSave }) {
  const [val, setVal] = useState(initialValue ?? options[0])
  useEffect(() => { setVal(initialValue ?? options[0]) }, [initialValue])
  async function handleChange(e) {
    const next = e.target.value
    setVal(next)
    await onSave(rowId, column, next)
  }
  return (
    <select value={val} onChange={handleChange} style={inputStyle}>
      {options.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
  )
}

function FieldCell({ label, children, width = 60, style }) {
  return (
    <div style={{ width, minWidth: width, flex: '0 0 auto', ...style }}>
      <label style={{ display: 'block', fontSize: '0.65rem', fontWeight: 700, color: 'var(--gray-600)', marginBottom: '0.15rem' }}>{label}</label>
      {children}
    </div>
  )
}

function InlineDoneCheckbox({ rowId, column, checked, onSave }) {
  const [busy, setBusy] = useState(false)
  async function handleChange(e) {
    const val = e.target.checked ? 1 : 0 // status cols are tinyint 1/0 (#2088)
    setBusy(true)
    try { await onSave(rowId, column, val) } finally { setBusy(false) }
  }
  return (
    <input type="checkbox" checked={!!checked} disabled={busy} onChange={handleChange}
      title={checked ? 'Completed' : 'Mark done'}
      style={{ width: 14, height: 14, minWidth: 14, minHeight: 14, margin: 0, accentColor: 'var(--blue)', cursor: 'pointer' }} />
  )
}

// Boolean (1/0) checkbox — like InlineDoneCheckbox but stores tinyint 1/0
// instead of the 'Completed'/'New' status strings. Used for TCDB.
function BoolCheckbox({ rowId, column, checked, onSave }) {
  const [busy, setBusy] = useState(false)
  async function handleChange(e) {
    const val = e.target.checked ? 1 : 0
    setBusy(true)
    try { await onSave(rowId, column, val) } finally { setBusy(false) }
  }
  return (
    <input type="checkbox" checked={!!checked} disabled={busy} onChange={handleChange}
      style={{ width: 14, height: 14, minWidth: 14, minHeight: 14, margin: 0, accentColor: 'var(--blue)', cursor: 'pointer' }} />
  )
}

// Normalize a DB DATE value (mysql2 returns a JS Date) to a YYYY-MM-DD string
// for <input type="date">, using local parts to avoid a UTC off-by-one.
function toDateInput(v) {
  if (!v) return ''
  // API sends an ISO string ("2025-10-31T00:00:00.000Z") or plain "2025-10-31".
  // Take the calendar date part verbatim — do NOT run it through new Date(),
  // which reinterprets UTC midnight in local time and rolls the day backward.
  if (typeof v === 'string') {
    const m = v.match(/^(\d{4})-(\d{2})-(\d{2})/)
    return m ? `${m[1]}-${m[2]}-${m[3]}` : ''
  }
  // A real Date object (mysql2 gives DATE as UTC-midnight) — use UTC parts.
  if (v instanceof Date && !isNaN(v.getTime())) {
    return `${v.getUTCFullYear()}-${String(v.getUTCMonth() + 1).padStart(2, '0')}-${String(v.getUTCDate()).padStart(2, '0')}`
  }
  return ''
}

function EditableDate({ rowId, column, initialValue, onSave }) {
  const [val, setVal] = useState(toDateInput(initialValue))
  const [status, setStatus] = useState(null)
  useEffect(() => { setVal(toDateInput(initialValue)) }, [initialValue])
  async function handleBlur() {
    if (val === toDateInput(initialValue)) return
    setStatus('saving')
    try { await onSave(rowId, column, val); setStatus('saved'); setTimeout(() => setStatus(null), 1000) }
    catch { setStatus('error'); setTimeout(() => setStatus(null), 1500) }
  }
  const bg = status === 'saving' ? 'rgba(2,113,235,0.08)'
           : status === 'error'  ? 'rgba(229,62,62,0.12)'
           : status === 'saved'  ? 'rgba(3,194,82,0.1)'
           : 'transparent'
  return (
    <input type="date" value={val} onChange={e => setVal(e.target.value)} onBlur={handleBlur}
      style={{ ...inputStyle, background: bg, transition: 'background 0.3s' }} />
  )
}

export default function SetFinder({ sport, variant = 'setfinder' }) {
  // Set Finder and TCDB are one tab now: `view` toggles between the full
  // editor and the TCDB-focused layout (which hides the Link/List cards).
  const [view, setView] = useState(variant)
  const isTcdb = view === 'tcdb'
  const [rows, setRows]       = useState([])
  const [total, setTotal]     = useState(0)
  const [years, setYears]     = useState([])
  const [brands, setBrands]   = useState([])
  const [mfgs, setMfgs]       = useState([])
  const [page, setPage]       = useState(1)
  const [perpage, setPerpage] = useState(50)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)
  const [filters, setFilters] = useState({ fsearch: '', fyear: '', fbrand: '', fmfg: '' })
  const [applied, setApplied] = useState({ fsearch: '', fyear: '', fbrand: '', fmfg: '' })
  // Focus mode hides the filter section so the sets table fills the screen.
  const [focusMode, setFocusMode] = useState(() => localStorage.getItem('cs_setfinder_focus') === '1')
  useEffect(() => { localStorage.setItem('cs_setfinder_focus', focusMode ? '1' : '0') }, [focusMode])
  // A one-slot clipboard for release dates so a date can be copied once and
  // pasted onto any other set (sets in the same release share a date).
  const [copiedDate, setCopiedDate] = useState('')
  // Sort control (default = server's Year DESC, SetName ASC).
  const [sort, setSort] = useState({ col: '', dir: 'asc' })
  // Bulk-add modal state.
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkText, setBulkText] = useState('')
  // #2790 — set completion / missing-card modal
  const [compSet, setCompSet] = useState(null)   // { id, name }
  const [compData, setCompData] = useState(null)  // set-missing response
  async function openCompletion(row) {
    setCompSet({ id: row.id, name: row.SetName }); setCompData(null)
    try {
      const r = await fetch(`${API.BASE}/api/portfolio/set-missing?sport=${encodeURIComponent(sport.label)}&setId=${row.id}`)
      setCompData(r.ok ? await r.json() : { error: true })
    } catch { setCompData({ error: true }) }
  }
  const [bulkYear, setBulkYear] = useState('')
  const [bulkSaving, setBulkSaving] = useState(false)
  const [bulkProgress, setBulkProgress] = useState(null) // { done, total }

  const totalpages = Math.ceil(total / perpage)

  const fetchData = useCallback(() => {
    setLoading(true)
    const params = new URLSearchParams({ page, perpage, ...applied })
    if (sort.col) { params.set('sort', sort.col); params.set('dir', sort.dir) }
    fetch(`${API.BASE}/api/${sport.db}/setfinder/${sport.table}?${params}`)
      .then(r => r.json())
      .then(d => {
        if (d.error) throw new Error(d.error)
        setRows(d.rows); setTotal(d.total)
        setYears(d.years || []); setBrands(d.brands || []); setMfgs(d.manufacturers || [])
        setLoading(false)
      })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [sport.db, sport.table, page, perpage, applied, sort.col, sort.dir])

  useEffect(() => { fetchData() }, [fetchData])

  // Single-column autosave used by every field on this page.
  async function saveField(id, column, value) {
    const res = await fetch(`${API.BASE}/api/${sport.db}/research/${sport.table}/batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ updates: [{ id, column, value }], endpoint: 'setfinder' }),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Save failed')
    setRows(r => r.map(x => x.id === id ? { ...x, [column]: value } : x))
  }

  // Add a new set — prompts for a name, defaults its Year to the current Year
  // filter, then prepends it so it's immediately editable at the top.
  async function addSet() {
    const name = window.prompt('New set name:')
    if (!name || !name.trim()) return
    try {
      const res = await fetch(`${API.BASE}/api/${sport.db}/research/${sport.table}/add`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ SetName: name.trim(), Year: applied.fyear || '' }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Add failed')
      setRows(r => [{
        id: data.id, SetName: name.trim(), Year: applied.fyear || '',
        CardType: 'Base', CardTypeStatus: 0, MFGBrandStatus: 0, SetTypeStatus: 0,
        PassFail: '', PriceInfo: 0, CardList: 0, TCDB: 0,
      }, ...r])
      setTotal(t => t + 1)
    } catch (e) {
      window.alert('Could not add set: ' + e.message)
    }
  }

  // Parse the bulk box. Two modes, auto-detected:
  //  • Header row present (names include Set Name): full CSV/TSV import mapping
  //    every recognized column (Brand, Manufacturer, Card Type, etc.).
  //  • No header: each line is just a Set Name (optional ", Year").
  // Delimiter is auto-detected (tab if the first line has one, else comma) and
  // quoted CSV fields are handled.
  function parseBulk(text, defaultYear) {
    const lines = text.split(/\r?\n/).filter(l => l.trim() !== '')
    if (!lines.length) return []
    const delim = lines[0].includes('\t') ? '\t' : ','
    const header = splitCsvLine(lines[0], delim).map(normHeader)
    const mapped = header.map(h => BULK_COL_ALIASES[h] || null)
    // Header mode when the first row names the key columns (SetName or id).
    const hasHeader = mapped.includes('SetName') || mapped.includes('id')
    if (!hasHeader) {
      return lines.map(line => {
        const p = splitCsvLine(line, delim)
        return { SetName: (p[0] || '').trim(), Year: (p[1] || '').trim() || defaultYear || '' }
      }).filter(s => s.SetName)
    }
    const rows = []
    for (let i = 1; i < lines.length; i++) {
      const cells = splitCsvLine(lines[i], delim)
      const obj = {}
      mapped.forEach((col, idx) => { if (col) obj[col] = (cells[idx] ?? '').trim() })
      // Keep only rows that either update an existing set (id) or name a new one.
      if (!(obj.id && obj.id.trim()) && !(obj.SetName && obj.SetName.trim())) continue
      rows.push(obj)
    }
    return rows
  }

  // Load a chosen .csv/.txt file into the paste box (reuses the same parser).
  async function handleBulkFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      setBulkText(await readTextFileSmart(file))
    } catch (err) {
      window.alert('Could not read file: ' + err.message)
    }
    e.target.value = '' // allow re-selecting the same file
  }

  // Download a starter CSV with the recognized headers + one example row.
  function downloadTemplate() {
    const headers = SET_COLUMNS
    const example = SET_COLUMNS.map(c =>
      c === 'SetName' ? '2025 Topps Chrome' : c === 'Year' ? '2025' : c === 'CardType' ? 'Base' : c === 'Brand' ? 'Topps' : ''
    )
    const csv = headers.join(',') + '\n' + example.join(',') + '\n'
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `${sport.table}_template.csv`; a.click()
    URL.revokeObjectURL(url)
  }

  async function submitBulkAdd() {
    const parsed = parseBulk(bulkText, bulkYear)
    if (!parsed.length) { window.alert('Nothing to import.'); return }
    if (parsed.length > 100000) { window.alert('That is a very large import (>100k rows). Please split the file.'); return }
    setBulkSaving(true)
    // Send in chunks so any size works without a giant request or timeout.
    // Each chunk is atomic on the server; if one fails, earlier chunks stay committed.
    const CHUNK = 500
    let inserted = 0, updated = 0, skipped = 0
    try {
      for (let i = 0; i < parsed.length; i += CHUNK) {
        setBulkProgress({ done: i, total: parsed.length })
        const chunk = parsed.slice(i, i + CHUNK)
        const res = await fetch(`${API.BASE}/api/${sport.db}/research/${sport.table}/upsert`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rows: chunk }),
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || 'Import failed')
        inserted += data.inserted; updated += data.updated; skipped += data.skipped
      }
      setBulkOpen(false); setBulkText(''); setBulkYear('')
      window.alert(`Import complete — inserted ${inserted}, updated ${updated}${skipped ? `, skipped ${skipped}` : ''}.`)
      fetchData() // refresh so both new + updated sets reflect
    } catch (e) {
      window.alert(`Import stopped after ${inserted + updated} row(s): ${e.message}`)
      fetchData()
    } finally {
      setBulkSaving(false); setBulkProgress(null)
    }
  }

  function handleApply() { setApplied({ ...filters }); setPage(1) }
  function handleClear() {
    const d = { fsearch: '', fyear: '', fbrand: '', fmfg: '' }
    setFilters(d); setApplied(d); setPage(1)
  }

  if (error) return <div className="opp-error">⚠️ {error}</div>

  return (
    <div>
      {/* View toggle (Set Finder / TCDB) + Focus toggle + intro / active-filter summary */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'inline-flex', border: '1px solid var(--border)', borderRadius: 6, overflow: 'hidden' }} title="Switch between the full Set Finder editor and the TCDB-focused view">
          {['setfinder', 'tcdb'].map(v => (
            <button key={v} onClick={() => setView(v)}
              style={{ padding: '0.25rem 0.7rem', fontSize: '0.8rem', border: 'none', height: 30, lineHeight: 1, cursor: 'pointer',
                background: view === v ? 'var(--blue)' : 'var(--card)', color: view === v ? '#fff' : 'var(--text)', fontWeight: view === v ? 700 : 500 }}>
              {v === 'tcdb' ? 'TCDB' : 'Set Finder'}
            </button>
          ))}
        </div>
        <button
          className="btn-cancel"
          onClick={() => setFocusMode(f => !f)}
          aria-pressed={focusMode}
          style={{ padding: '0.25rem 0.7rem', fontSize: '0.8rem', minHeight: 0, height: 30, lineHeight: 1, ...(focusMode ? { background: 'var(--blue)', color: 'white', borderColor: 'var(--blue)' } : {}) }}
          title={focusMode ? 'Show the filter section' : 'Hide the filter section to focus on the table'}
        >
          {focusMode ? '🔎 Focus: On' : '🔎 Focus'}
        </button>
        <button className="btn-save" onClick={addSet} style={{ padding: '0.25rem 0.7rem', fontSize: '0.8rem', minHeight: 0, height: 30, lineHeight: 1 }} title="Add a new set to this sport">
          ➕ Add Set
        </button>
        <button className="btn-cancel" onClick={() => { setBulkYear(applied.fyear || ''); setBulkOpen(true) }} style={{ padding: '0.25rem 0.7rem', fontSize: '0.8rem', minHeight: 0, height: 30, lineHeight: 1 }} title="Import a CSV/template to add new sets or update existing ones by ID">
          ⬆ Bulk Add / Update
        </button>
        <button
          className="btn-cancel"
          onClick={() => { setSort(s => s.col === 'SetName' ? { col: 'SetName', dir: s.dir === 'asc' ? 'desc' : 'asc' } : { col: 'SetName', dir: 'asc' }); setPage(1) }}
          style={{ padding: '0.25rem 0.7rem', fontSize: '0.8rem', minHeight: 0, height: 30, lineHeight: 1, ...(sort.col === 'SetName' ? { borderColor: 'var(--blue)', color: 'var(--blue)' } : {}) }}
          title="Sort by Set Name"
        >
          Set Name {sort.col === 'SetName' ? (sort.dir === 'asc' ? '↑' : '↓') : '↕'}
        </button>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          {focusMode
            ? `Filters hidden${[applied.fyear, applied.fbrand, applied.fmfg, applied.fsearch && `"${applied.fsearch}"`].filter(Boolean).length ? ' · ' + [applied.fyear, applied.fbrand, applied.fmfg, applied.fsearch && `"${applied.fsearch}"`].filter(Boolean).join(' · ') : ''} · ${total.toLocaleString()} sets`
            : 'Filter sets by Year, Brand, and Manufacturer. Every field saves automatically when you leave it.'}
        </span>
        {copiedDate && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', fontWeight: 600, color: 'var(--blue)', background: 'rgba(2,113,235,0.1)', border: '1px solid rgba(2,113,235,0.25)', borderRadius: '999px', padding: '0.15rem 0.6rem' }}>
            📋 Copied date: {copiedDate}
            <button onClick={() => setCopiedDate('')} title="Clear copied date" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--blue)', padding: 0, fontSize: '0.85rem', lineHeight: 1 }}>×</button>
          </span>
        )}
      </div>

      {/* Filters */}
      {!focusMode && (
      <div className="opp-toolbar" style={{ marginBottom: '1rem', background: 'var(--card)', borderRadius: 'var(--radius)', border: '1px solid var(--border)', flexWrap: 'wrap' }}>
        <div style={{ flex: 2, minWidth: 180 }}>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Search Set Name</label>
          <input className="opp-search" placeholder="Search..." value={filters.fsearch}
            onChange={e => setFilters(f => ({ ...f, fsearch: e.target.value }))}
            onKeyDown={e => e.key === 'Enter' && handleApply()} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Year</label>
          <select className="opp-filter" value={filters.fyear} onChange={e => setFilters(f => ({ ...f, fyear: e.target.value }))}>
            <option value="">All Years</option>
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Brand</label>
          <select className="opp-filter" value={filters.fbrand} onChange={e => setFilters(f => ({ ...f, fbrand: e.target.value }))}>
            <option value="">All Brands</option>
            {brands.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Manufacturer</label>
          <select className="opp-filter" value={filters.fmfg} onChange={e => setFilters(f => ({ ...f, fmfg: e.target.value }))}>
            <option value="">All Manufacturers</option>
            {mfgs.map(m => <option key={m} value={m}>{m}</option>)}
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
      )}

      {/* Results — every field is a live, always-visible, autosaving input */}
      <div className="opp-section">
        <div className="opp-table-wrap" style={{ maxHeight: '70vh' }}>
          {loading ? <div className="opp-loading">⏳ Loading...</div> : (
            <table className="opp-table opp-table--compact">
              <tbody>
                {rows.length === 0 && <tr><td className="opp-empty">No sets match the current filters.</td></tr>}
                {rows.map(row => (
                  <Fragment key={row.id}>
                    {/* Row 1: Set Name + lookup buttons (status now shown by card highlights) */}
                    <tr className="setfinder-row-1">
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', fontWeight: 500, fontSize: '0.85rem' }}>
                          <span>{row.SetName}</span>
                          {!isTcdb && row.Link && (
                            <button className="btn-cancel" style={miniBtnStyle} title="Open reference link"
                              onClick={() => window.open(row.Link, '_blank', 'width=1100,height=760,resizable,scrollbars')}>
                              🔗 Link
                            </button>
                          )}
                          <button className="btn-cancel" style={miniBtnStyle} title="Google: who is the manufacturer and brand for this set"
                            onClick={() => window.open(
                              `https://www.google.com/search?q=${encodeURIComponent(`Who is the manufacturer and Brand for ${row.SetName}`)}`,
                              'MfgBrandSearch', 'width=1000,height=760,resizable,scrollbars'
                            )}>
                            🔎 Find Mfg/Brand
                          </button>
                          <FieldCell label="Year" width={70}><EditableText rowId={row.id} column="Year" initialValue={row.Year} onSave={saveField} /></FieldCell>
                          <FieldCell label="ID" width={70}>
                            <span title="Set ID (for linking card lists)" style={{ fontSize: '0.8rem', fontFamily: 'monospace', color: 'var(--text-muted)', userSelect: 'all', padding: '0.2rem 0.35rem', display: 'inline-block' }}>{row.id}</span>
                          </FieldCell>
                          <FieldCell label="Cards" width={90}>
                            <button className="btn btn--secondary btn--sm" title="Catalog size, owned & missing cards" onClick={() => openCompletion(row)}>🎯 Cards</button>
                          </FieldCell>
                        </div>
                      </td>
                    </tr>
                    {/* Row 2: MB / CT / ST / Counts / List — each in its own card */}
                    <tr className="setfinder-row-2">
                      <td>
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
                          {/* MB group — Brand + Manufacturer + MB✓ */}
                          <div style={row.MFGBrandStatus == 1 ? groupStyleDone : groupStyle}>
                            <FieldCell label="Brand" width={140}><EditableText rowId={row.id} column="Brand" initialValue={row.Brand} onSave={saveField} /></FieldCell>
                            <FieldCell label="Manufacturer" width={160}><EditableText rowId={row.id} column="Manufacturer" initialValue={row.Manufacturer} onSave={saveField} /></FieldCell>
                            <FieldCell label="MB✓" width={30}><InlineDoneCheckbox rowId={row.id} column="MFGBrandStatus" checked={row.MFGBrandStatus == 1} onSave={saveField} /></FieldCell>
                          </div>
                          {/* CT group — Base: hide both extras · Parallel: show Variation only · Insert: show both */}
                          <div style={row.CardTypeStatus == 1 ? groupStyleDone : groupStyle}>
                            <FieldCell label="Card Type" width={78}><EditableSelect rowId={row.id} column="CardType" initialValue={row.CardType} options={CARD_TYPES} onSave={saveField} /></FieldCell>
                            {(row.CardType || 'Base') !== 'Base' && (
                              <FieldCell label="Parallel/Insert Variation" width={170}><EditableText rowId={row.id} column="ParallelInsertVariation" initialValue={row.ParallelInsertVariation} onSave={saveField} /></FieldCell>
                            )}
                            {(row.CardType || 'Base') === 'Insert' && (
                              <FieldCell label="Insert Name" width={150}><EditableText rowId={row.id} column="InsertName" initialValue={row.InsertName} onSave={saveField} /></FieldCell>
                            )}
                            <FieldCell label="CT✓" width={30}><InlineDoneCheckbox rowId={row.id} column="CardTypeStatus" checked={row.CardTypeStatus == 1} onSave={saveField} /></FieldCell>
                          </div>
                          {/* ST group — Set Type + Category + ST✓ */}
                          <div style={row.SetTypeStatus == 1 ? groupStyleDone : groupStyle}>
                            <FieldCell label="Set Type" width={70}><EditableText rowId={row.id} column="SetType" initialValue={row.SetType} onSave={saveField} /></FieldCell>
                            <FieldCell label="Category" width={70}><EditableText rowId={row.id} column="Category" initialValue={row.Category} onSave={saveField} /></FieldCell>
                            <FieldCell label="ST✓" width={30}><InlineDoneCheckbox rowId={row.id} column="SetTypeStatus" checked={row.SetTypeStatus == 1} onSave={saveField} /></FieldCell>
                          </div>
                          {/* Cards + Serial To (Memo/Rookie/Auto/Serial live in the Numbers Update tab) */}
                          <div style={groupStyle}>
                            <FieldCell label="Cards" width={60}><EditableNumber rowId={row.id} column="TotalCards" initialValue={row.TotalCards} onSave={saveField} /></FieldCell>
                            <FieldCell label="Serial To" width={70}><EditableNumber rowId={row.id} column="SerialTo" initialValue={row.SerialTo} onSave={saveField} max={999999} /></FieldCell>
                          </div>
                          {/* List card — green when checklist done (hidden in TCDB view) */}
                          {!isTcdb && (
                            <div style={row.CardList == 1 ? groupStyleDone : groupStyle}>
                              <FieldCell label="List" width={44}><EditableSelect rowId={row.id} column="CardList" initialValue={String(row.CardList ?? 0)} options={['1', '0']} onSave={saveField} /></FieldCell>
                            </div>
                          )}
                          {/* TCDB card — green when checked */}
                          <div style={row.TCDB == 1 ? groupStyleDone : groupStyle}>
                            <FieldCell label="TCDB" width={40}><BoolCheckbox rowId={row.id} column="TCDB" checked={row.TCDB == 1} onSave={saveField} /></FieldCell>
                          </div>
                          {/* Pass/Fail + Price card — green when PassPrice + Price complete (hidden in TCDB view) */}
                          {!isTcdb && (
                            <div style={(row.PassFail === 'PassPrice' && row.PriceInfo == 1) ? groupStyleDone : groupStyle}>
                              <FieldCell label="Pass/Fail" width={110}><EditableSelect rowId={row.id} column="PassFail" initialValue={row.PassFail} options={PASSFAIL_OPTS} onSave={saveField} /></FieldCell>
                              <FieldCell label="Price" width={44}><EditableSelect rowId={row.id} column="PriceInfo" initialValue={String(row.PriceInfo ?? 0)} options={['1', '0']} onSave={saveField} /></FieldCell>
                            </div>
                          )}
                          {/* Release Date card — green when filled · copy/paste between sets */}
                          <div style={row.ReleaseDate ? groupStyleDone : groupStyle}>
                            <FieldCell label="Release Date" width={120}><EditableDate rowId={row.id} column="ReleaseDate" initialValue={row.ReleaseDate} onSave={saveField} /></FieldCell>
                            <button type="button" title="Copy this release date" disabled={!row.ReleaseDate}
                              onClick={() => setCopiedDate(toDateInput(row.ReleaseDate))}
                              style={{ ...dateBtnStyle, opacity: row.ReleaseDate ? 1 : 0.4, cursor: row.ReleaseDate ? 'pointer' : 'not-allowed' }}>⧉</button>
                            {copiedDate && (
                              <button type="button" title={`Paste ${copiedDate}`}
                                onClick={() => saveField(row.id, 'ReleaseDate', copiedDate)}
                                style={{ ...dateBtnStyle, borderColor: 'var(--blue)', color: 'var(--blue)' }}>📋</button>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  </Fragment>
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

      {/* Bulk Add modal */}
      {bulkOpen && (
        <div onClick={() => !bulkSaving && setBulkOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 5000, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '6vh 1rem', overflowY: 'auto' }}>
          <div onClick={e => e.stopPropagation()}
            style={{ width: 'min(560px, 96vw)', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', boxShadow: '0 12px 48px rgba(0,0,0,0.3)', padding: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>⬆ Bulk Add / Update Sets</h3>
              <button className="btn-cancel" onClick={() => setBulkOpen(false)} disabled={bulkSaving} style={{ padding: '0.2rem 0.6rem', fontSize: '0.8rem', minHeight: 0, height: 28, lineHeight: 1 }}>✕</button>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.6rem', marginBottom: '0.6rem', flexWrap: 'wrap' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: 'var(--gray-600)', marginBottom: '0.15rem' }}>Default Year</label>
                <input value={bulkYear} onChange={e => setBulkYear(e.target.value)} placeholder="e.g. 2025"
                  style={{ ...inputStyle, width: 90, border: '1px solid var(--gray-400)' }} />
              </div>
              <button className="btn-cancel" onClick={downloadTemplate} style={{ padding: '0.25rem 0.6rem', fontSize: '0.78rem', minHeight: 0, height: 30, lineHeight: 1 }}>📄 Template</button>
              <label className="btn-cancel" style={{ padding: '0 0.6rem', fontSize: '0.78rem', height: 30, lineHeight: '30px', cursor: 'pointer', display: 'inline-block' }}>
                📁 Import CSV
                <input type="file" accept=".csv,.txt,.tsv" onChange={handleBulkFile} style={{ display: 'none' }} />
              </label>
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '0.5rem', lineHeight: 1.5 }}>
              Grab the <strong>📄 Template</strong> (all fields), edit in Excel/Sheets, then paste rows or <strong>📁 Import CSV</strong>. First row = header; only the columns you include are written. A row with an <code>id</code> <strong>updates</strong> that set; a blank <code>id</code> with a <code>SetName</code> <strong>adds</strong> a new one. (No header at all → each line is just a set name.)
            </div>
            <textarea
              value={bulkText}
              onChange={e => setBulkText(e.target.value)}
              placeholder={"SetName,Year,Brand,CardType\n2025 Topps Chrome,2025,Topps,Base\n2025 Topps Chrome Refractors,2025,Topps,Parallel"}
              rows={9}
              style={{ width: '100%', padding: '0.5rem', border: '1px solid var(--gray-400)', borderRadius: 4, fontSize: '0.85rem', fontFamily: 'monospace', background: 'var(--card)', color: 'var(--text)', resize: 'vertical' }}
            />
            {(() => {
              const parsed = parseBulk(bulkText, bulkYear)
              if (!parsed.length) return null
              const cols = ['SetName', 'Year', 'Brand', 'CardType']
              const upd = parsed.filter(r => r.id && String(r.id).trim()).length
              return (
                <div style={{ marginTop: '0.6rem', border: '1px solid var(--border)', borderRadius: 4, maxHeight: 170, overflow: 'auto' }}>
                  <table className="opp-table" style={{ fontSize: '0.75rem' }}>
                    <thead className="sticky-header"><tr>
                      <th style={{ textAlign: 'left', padding: '0.2rem 0.4rem' }}>Action</th>
                      {cols.map(c => <th key={c} style={{ textAlign: 'left', padding: '0.2rem 0.4rem' }}>{c}</th>)}
                    </tr></thead>
                    <tbody>
                      {parsed.slice(0, 8).map((r, i) => {
                        const isUpd = r.id && String(r.id).trim()
                        return (
                          <tr key={i}>
                            <td style={{ padding: '0.15rem 0.4rem', whiteSpace: 'nowrap', color: isUpd ? 'var(--blue)' : 'var(--green)', fontWeight: 600 }}>{isUpd ? `Update #${r.id}` : 'New'}</td>
                            {cols.map(c => <td key={c} style={{ padding: '0.15rem 0.4rem', whiteSpace: 'nowrap' }}>{r[c] || ''}</td>)}
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                  <div style={{ padding: '0.25rem 0.4rem', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    {parsed.length} row(s) · {upd} update, {parsed.length - upd} new{parsed.length > 8 ? ' · showing first 8' : ''}
                  </div>
                </div>
              )
            })()}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.75rem' }}>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {parseBulk(bulkText, bulkYear).length} row(s) ready
              </span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button className="btn-cancel" onClick={() => setBulkOpen(false)} disabled={bulkSaving}>Cancel</button>
                <button className="btn-save" onClick={submitBulkAdd} disabled={bulkSaving}>
                  {bulkSaving
                    ? (bulkProgress ? `⏳ Importing ${bulkProgress.done}/${bulkProgress.total}…` : '⏳ Importing…')
                    : `Import ${parseBulk(bulkText, bulkYear).length} Rows`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* #2790 — set completion / missing cards */}
      {compSet && (
        <div className="cmd-overlay" onClick={() => setCompSet(null)} style={{ zIndex: 3000 }}>
          <div className="cmd" onClick={e => e.stopPropagation()} role="dialog" aria-label="Set completion" style={{ maxWidth: 560, width: '94vw', maxHeight: '85vh', overflowY: 'auto', padding: '1rem 1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
              <h3 style={{ margin: 0 }}>🎯 {compSet.name}</h3>
              <button className="btn btn--ghost btn--sm" onClick={() => setCompSet(null)}>✕</button>
            </div>
            {compData === null ? <p className="catsync-sub">Loading…</p>
              : compData.error ? <p className="catsync-sub">Couldn't load completion.</p>
              : compData.catalogSize === 0 ? <p className="catsync-sub">This set isn't catalogued yet — import its cards via the Set-card Importer, then completion and the missing list show here.</p>
              : (
                <>
                  <p style={{ margin: '0.5rem 0' }}><b>{compData.owned}</b> of <b>{compData.catalogSize}</b> cards owned · <b>{compData.missing.length}</b> missing ({Math.round((compData.owned / compData.catalogSize) * 100)}%)</p>
                  {compData.missing.length === 0 ? <p className="catsync-ok">Complete 🎉</p> : (
                    <div className="imp-grid-wrap" style={{ maxHeight: '55vh' }}>
                      <table className="imp-grid">
                        <thead><tr><th>#</th><th>Name</th><th>Variation</th><th>Loose</th></tr></thead>
                        <tbody>
                          {compData.missing.map(c => (
                            <tr key={c.catalog_card_id}><td>{c.Number}</td><td>{c.Name}</td><td>{c.Variation}</td><td>{c.loose_price != null ? `$${Number(c.loose_price).toFixed(2)}` : ''}</td></tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              )}
          </div>
        </div>
      )}
    </div>
  )
}
