import { useState, useEffect, useCallback, useMemo } from 'react'
import { API } from '../../config/api'
import { useAuth } from '../../context/AuthContext'
import { readTextFileSmart } from '../../utils/readTextFile'

// ── CSV/TSV parsing (self-contained copy of the Set Finder importer) ─────────
// Kept local so this tab works independently; mirrors SetFinder.jsx behavior.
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
function normHeader(h) { return String(h).trim().toLowerCase().replace(/[\s_]/g, '').replace(/\//g, '') }
const SET_COLUMNS = [
  'id', 'PriceInfo', 'TCDB', 'SetName', 'TotalCards', 'Brand', 'Manufacturer',
  'CardType', 'ParallelInsertVariation', 'InsertName', 'Year', 'Category', 'SetType',
  'NoValue', 'PassFail', 'catalog_status', 'CardTypeStatus', 'MFGBrandStatus',
  'SetTypeStatus', 'ReleaseDate', 'SerialTo',
]
const BULK_COL_ALIASES = {}
SET_COLUMNS.forEach(c => { BULK_COL_ALIASES[normHeader(c)] = c })
Object.assign(BULK_COL_ALIASES, { set: 'SetName', mfg: 'Manufacturer', type: 'CardType', variation: 'ParallelInsertVariation', cards: 'TotalCards' })

function parseBulk(text, defaultYear) {
  const lines = text.split(/\r?\n/).filter(l => l.trim() !== '')
  if (!lines.length) return []
  const delim = lines[0].includes('\t') ? '\t' : ','
  const header = splitCsvLine(lines[0], delim).map(normHeader)
  const mapped = header.map(h => BULK_COL_ALIASES[h] || null)
  // If the first row maps to ANY known column it's a header row (so we never
  // import a header line as if it were a "SetName,Year" data row).
  const hasHeader = mapped.some(Boolean)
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
    if (!(obj.id && obj.id.trim()) && !(obj.SetName && obj.SetName.trim())) continue
    // Stamp the default year onto rows that didn't carry their own.
    if (defaultYear && (!obj.Year || !obj.Year.trim())) obj.Year = defaultYear
    rows.push(obj)
  }
  return rows
}

const STATUS_OPTIONS = ['Not Started', 'In Progress', 'Done']
const STATUS_STYLE = {
  'Done':        { background: 'rgba(3,194,82,0.15)',  color: 'var(--green)' },
  'In Progress': { background: 'rgba(255,203,62,0.2)',  color: '#b45309' },
  'Not Started': { background: 'var(--gray-100)',       color: 'var(--text-muted)' },
}

function fnum(n) { return Number(n || 0).toLocaleString() }

function MiniBar({ value, max }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  const color = pct >= 100 ? 'var(--green)' : pct >= 50 ? 'var(--blue)' : 'var(--orange)'
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
      <div style={{ flex: 1, height: 7, background: 'var(--gray-100)', borderRadius: 4, overflow: 'hidden', minWidth: 48 }}>
        <div style={{ width: `${pct}%`, height: '100%', background: color }} />
      </div>
      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', minWidth: 30, textAlign: 'right' }}>{Math.round(pct)}%</span>
    </div>
  )
}

export default function BulkUpdate({ sport }) {
  const { currentUser } = useAuth()
  const owner = currentUser?.owner || currentUser?.display_name || currentUser?.full_name || currentUser?.name || currentUser?.email || ''

  const [rows, setRows]       = useState([])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)
  const [hideDone, setHideDone] = useState(false)
  const [savingYear, setSavingYear] = useState(null)

  // CSV import state
  const [bulkText, setBulkText] = useState('')
  const [bulkYear, setBulkYear] = useState('')
  const [bulkSaving, setBulkSaving] = useState(false)
  const [bulkProgress, setBulkProgress] = useState(null) // { done, total }
  const [markImportedYear, setMarkImportedYear] = useState(true)
  const [deleteText, setDeleteText] = useState('') // paste IDs to delete
  const [deleting, setDeleting] = useState(false)
  const [exportYear, setExportYear] = useState('') // blank = all years
  const [exportBusy, setExportBusy] = useState(false)

  const fetchData = useCallback(() => {
    setLoading(true)
    setError(null)
    fetch(`${API.BASE}/api/${sport.db}/bulkprogress/${sport.table}`)
      .then(r => r.json())
      .then(d => {
        if (d.error) throw new Error(d.error)
        setRows(d.rows || [])
        setSummary(d.summary || null)
        setLoading(false)
      })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [sport.db, sport.table])

  useEffect(() => { fetchData() }, [fetchData])

  async function saveStatus(year, status, notes) {
    setSavingYear(year)
    try {
      const res = await fetch(`${API.BASE}/api/${sport.db}/bulkprogress/${sport.table}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ year, status, notes, owner }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Save failed')
      setRows(rs => rs.map(r => r.year === year
        ? { ...r, status, notes: notes ?? r.notes, statusSaved: true, updatedBy: owner, updatedAt: new Date().toISOString() }
        : r))
    } catch (e) {
      window.alert('Could not save: ' + e.message)
    } finally {
      setSavingYear(null)
    }
  }

  async function handleBulkFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      setBulkText(await readTextFileSmart(file))
    } catch (err) {
      window.alert('Could not read file: ' + err.message)
    }
    e.target.value = ''
  }

  function downloadTemplate() {
    const headers = SET_COLUMNS
    const example = SET_COLUMNS.map(c =>
      c === 'SetName' ? '2025 Topps Chrome' : c === 'Year' ? (bulkYear || '2025') : c === 'CardType' ? 'Base'
        : c === 'Brand' ? 'Topps' : c === 'catalog_status' ? 'none' : ''
    )
    const csv = headers.join(',') + '\n' + example.join(',') + '\n'
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `${sport.table}_template.csv`; a.click()
    URL.revokeObjectURL(url)
  }

  // ── Export current Sets data (new-template columns), optionally by year ─────
  const csvEsc = v => { const s = v == null ? '' : String(v); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s }
  async function exportCsv() {
    setExportBusy(true)
    try {
      const yr = exportYear.trim()
      const qs = yr ? `?year=${encodeURIComponent(yr)}` : ''
      const res = await fetch(`${API.BASE}/api/${sport.db}/research/${sport.table}/export${qs}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Export failed')
      const exportRows = data.rows || []
      if (!exportRows.length) { window.alert(`No sets to export${yr ? ` for ${yr}` : ''}.`); return }
      const csv = SET_COLUMNS.join(',') + '\n' +
        exportRows.map(r => SET_COLUMNS.map(c => csvEsc(r[c])).join(',')).join('\n') + '\n'
      const blob = new Blob([csv], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = `${sport.table}${yr ? '_' + yr : ''}_export.csv`; a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      window.alert('Export failed: ' + e.message)
    } finally {
      setExportBusy(false)
    }
  }

  const parsed = useMemo(() => parseBulk(bulkText, bulkYear), [bulkText, bulkYear])

  async function submitImport() {
    if (!parsed.length) { window.alert('Nothing to import.'); return }
    if (parsed.length > 100000) { window.alert('That is a very large import (>100k rows). Please split the file.'); return }
    setBulkSaving(true)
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
      // Auto-mark the imported year as In Progress so it shows up as worked-on.
      if (markImportedYear && bulkYear.trim()) {
        await saveStatus(bulkYear.trim(), 'In Progress', `Imported ${inserted + updated} rows via Bulk Update`)
      }
      setBulkText('')
      window.alert(`Import complete — inserted ${inserted}, updated ${updated}${skipped ? `, skipped ${skipped}` : ''}.`)
      fetchData()
    } catch (e) {
      window.alert(`Import stopped after ${inserted + updated} row(s): ${e.message}\n\nThose rows were applied. Re-importing the same file is safe — already-applied rows update in place rather than duplicating.`)
      fetchData()
    } finally {
      setBulkSaving(false); setBulkProgress(null)
    }
  }

  // Paste IDs (comma / space / newline separated) -> integers to delete.
  const deleteIds = useMemo(() => {
    return [...new Set(
      deleteText.split(/[^0-9]+/).map(s => parseInt(s, 10)).filter(Number.isInteger)
    )]
  }, [deleteText])

  async function submitDelete() {
    if (!deleteIds.length) { window.alert('No numeric IDs found to delete.'); return }
    if (!window.confirm(`Permanently DELETE ${deleteIds.length} set${deleteIds.length === 1 ? '' : 's'} from ${sport.label} (${sport.table})?\n\nThis cannot be undone.`)) return
    setDeleting(true)
    try {
      const res = await fetch(`${API.BASE}/api/${sport.db}/research/${sport.table}/delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: deleteIds }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Delete failed')
      const notFound = data.requested - data.deleted
      window.alert(`Deleted ${data.deleted} set${data.deleted === 1 ? '' : 's'}${notFound > 0 ? ` (${notFound} ID${notFound === 1 ? '' : 's'} not found)` : ''}.`)
      setDeleteText('')
      fetchData()
    } catch (e) {
      window.alert(`Delete failed: ${e.message}`)
    } finally {
      setDeleting(false)
    }
  }

  const visibleRows = hideDone ? rows.filter(r => r.status !== 'Done') : rows

  if (error) return <div className="opp-error">⚠️ {error}</div>

  return (
    <div>
      {/* Intro */}
      <div style={{ marginBottom: '1rem', fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
        Bulk-import a CSV for <strong>{sport.label}</strong> and track how far along each release <strong>year</strong> is, so you
        don't re-download years that are already finished. Set the <strong>Default Year</strong> before importing to tag the rows
        and auto-flag that year as <em>In&nbsp;Progress</em>. Mark a year <strong>Done</strong> once it's fully built.
      </div>

      {/* Summary KPIs */}
      {summary && (
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          {[
            { label: 'Years Tracked', value: summary.totalYears },
            { label: '✅ Done', value: summary.doneYears, color: 'var(--green)' },
            { label: '🟡 In Progress', value: summary.inProgressYears, color: '#b45309' },
            { label: '⬜ Not Started', value: summary.notStartedYears, color: 'var(--text-muted)' },
            { label: 'Total Sets', value: fnum(summary.totalSets) },
          ].map(k => (
            <div key={k.label} style={{ flex: '1 1 120px', minWidth: 120, background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.6rem 0.8rem' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>{k.label}</div>
              <div style={{ fontSize: '1.3rem', fontWeight: 700, color: k.color || 'var(--text)' }}>{k.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* CSV import panel */}
      <div className="opp-section" style={{ marginBottom: '1.25rem', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem' }}>
        <h3 style={{ margin: '0 0 0.4rem', fontSize: '0.95rem', fontWeight: 700 }}>⬆ Import CSV</h3>
        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '0.6rem', lineHeight: 1.45 }}>
          To change just a few fields, keep <code>id</code> + those columns and delete the rest.
          A <strong>blank cell is left unchanged</strong> — type <code>\N</code> in a cell to actively clear it.
          Rows with an <code>id</code> update that set; rows without an <code>id</code> match an existing set by
          <code> SetName</code>+<code>Year</code> (or insert a new one), so <strong>re-importing the same file is safe</strong> — no duplicates.
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.6rem', marginBottom: '0.6rem', flexWrap: 'wrap' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: 'var(--gray-600)', marginBottom: '0.15rem' }}>Default Year</label>
            <input value={bulkYear} onChange={e => setBulkYear(e.target.value)} placeholder="e.g. 2025"
              style={{ width: 100, padding: '0.3rem 0.4rem', border: '1px solid var(--gray-400)', borderRadius: 4, fontSize: '0.85rem', background: 'var(--card)', color: 'var(--text)' }} />
          </div>
          <button className="btn-cancel" onClick={downloadTemplate} style={{ padding: '0.3rem 0.7rem', fontSize: '0.8rem', height: 32 }}>📄 Template</button>
          <label className="btn-cancel" style={{ padding: '0 0.7rem', fontSize: '0.8rem', height: 32, lineHeight: '32px', cursor: 'pointer' }}>
            📁 Choose CSV
            <input type="file" accept=".csv,.txt,.tsv" onChange={handleBulkFile} style={{ display: 'none' }} />
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            <input type="checkbox" checked={markImportedYear} onChange={e => setMarkImportedYear(e.target.checked)} />
            Flag Default Year as In Progress after import
          </label>
        </div>
        <textarea
          value={bulkText}
          onChange={e => setBulkText(e.target.value)}
          placeholder={"SetName,Year,Brand,CardType\n2025 Topps Chrome,2025,Topps,Base\n2025 Topps Chrome Refractors,2025,Topps,Parallel"}
          rows={7}
          style={{ width: '100%', padding: '0.5rem', border: '1px solid var(--gray-400)', borderRadius: 4, fontSize: '0.85rem', fontFamily: 'monospace', background: 'var(--card)', color: 'var(--text)', resize: 'vertical' }}
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.6rem', flexWrap: 'wrap' }}>
          <button className="btn-save" onClick={submitImport} disabled={bulkSaving || !parsed.length}
            style={{ padding: '0.35rem 0.9rem', fontSize: '0.85rem' }}>
            {bulkSaving ? '⏳ Importing…' : `Import ${parsed.length ? `(${fnum(parsed.length)} rows)` : ''}`}
          </button>
          {bulkProgress && (
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {fnum(bulkProgress.done)} / {fnum(bulkProgress.total)} rows…
            </span>
          )}
          {!bulkSaving && parsed.length > 0 && (
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {parsed.filter(r => r.id && String(r.id).trim()).length} updates ·{' '}
              {parsed.filter(r => !(r.id && String(r.id).trim())).length} new
            </span>
          )}
        </div>
      </div>

      {/* Export panel */}
      <div className="opp-section" style={{ marginBottom: '1.25rem', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem' }}>
        <h3 style={{ margin: '0 0 0.6rem', fontSize: '0.95rem', fontWeight: 700 }}>⬇ Export CSV</h3>
        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.5rem', lineHeight: 1.4 }}>
          Export <strong>{sport.label}</strong> sets in the same template columns (so the file re-imports cleanly).
          Leave the year blank to export every year.
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.6rem', flexWrap: 'wrap' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: 'var(--gray-600)', marginBottom: '0.15rem' }}>Year filter (optional)</label>
            <input value={exportYear} onChange={e => setExportYear(e.target.value)} placeholder="all years"
              style={{ width: 110, padding: '0.3rem 0.4rem', border: '1px solid var(--gray-400)', borderRadius: 4, fontSize: '0.85rem', background: 'var(--card)', color: 'var(--text)' }} />
          </div>
          <button className="btn-save" onClick={exportCsv} disabled={exportBusy} style={{ padding: '0.35rem 0.9rem', fontSize: '0.85rem', height: 32 }}>
            {exportBusy ? '⏳ Exporting…' : `⬇ Export ${exportYear.trim() ? exportYear.trim() : 'all'}`}
          </button>
        </div>
      </div>

      {/* Delete by ID panel */}
      <div className="opp-section" style={{ marginBottom: '1.25rem', background: 'var(--card)', border: '1px solid #ef4444', borderRadius: 'var(--radius)', padding: '1rem' }}>
        <h3 style={{ margin: '0 0 0.4rem', fontSize: '0.95rem', fontWeight: 700, color: '#dc2626' }}>🗑 Delete Sets by ID</h3>
        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.5rem', lineHeight: 1.4 }}>
          Paste the <strong>ID</strong> values to permanently remove from <strong>{sport.label}</strong> ({sport.table}).
          Separate by commas, spaces, or new lines. This cannot be undone.
        </div>
        <textarea
          value={deleteText}
          onChange={e => setDeleteText(e.target.value)}
          placeholder={"101, 102, 103\n204\n305"}
          rows={4}
          style={{ width: '100%', padding: '0.5rem', border: '1px solid var(--gray-400)', borderRadius: 4, fontSize: '0.85rem', fontFamily: 'monospace', background: 'var(--card)', color: 'var(--text)', resize: 'vertical' }}
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.6rem', flexWrap: 'wrap' }}>
          <button
            onClick={submitDelete}
            disabled={deleting || !deleteIds.length}
            style={{ padding: '0.35rem 0.9rem', fontSize: '0.85rem', fontWeight: 700, color: '#fff', background: deleting || !deleteIds.length ? 'var(--gray-400)' : '#dc2626', border: 'none', borderRadius: 4, cursor: deleting || !deleteIds.length ? 'not-allowed' : 'pointer' }}>
            {deleting ? '⏳ Deleting…' : `Delete ${deleteIds.length} ID${deleteIds.length === 1 ? '' : 's'}`}
          </button>
          {deleteIds.length > 0 && (
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {deleteIds.length} unique numeric ID{deleteIds.length === 1 ? '' : 's'} detected
            </span>
          )}
        </div>
      </div>

      {/* Per-year progress table */}
      <div className="opp-section">
        <div className="opp-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0 }}>📅 Progress by Year</h3>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', color: 'var(--text-muted)', cursor: 'pointer' }}>
            <input type="checkbox" checked={hideDone} onChange={e => setHideDone(e.target.checked)} />
            Hide completed years
          </label>
        </div>
        <div className="opp-table-wrap" style={{ maxHeight: '60vh' }}>
          {loading ? <div className="opp-loading">⏳ Loading…</div> : (
            <table className="opp-table">
              <thead className="sticky-header">
                <tr>
                  <th style={{ textAlign: 'left' }}>Year</th>
                  <th style={{ textAlign: 'right' }}>Sets</th>
                  <th style={{ textAlign: 'right' }}>Cards</th>
                  <th style={{ minWidth: 120 }}>Priced</th>
                  <th style={{ textAlign: 'right' }}>Listed</th>
                  <th style={{ textAlign: 'right' }}>Passed</th>
                  <th style={{ textAlign: 'left', minWidth: 130 }}>Status</th>
                  <th style={{ textAlign: 'left', minWidth: 180 }}>Notes</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.length === 0 && (
                  <tr><td colSpan={8} className="opp-empty">No years found{hideDone ? ' (all completed are hidden).' : '.'}</td></tr>
                )}
                {visibleRows.map(r => (
                  <tr key={r.year}>
                    <td style={{ fontWeight: 600 }}>{r.year}</td>
                    <td style={{ textAlign: 'right' }}>{fnum(r.sets)}</td>
                    <td style={{ textAlign: 'right' }}>{fnum(r.totalCards)}</td>
                    <td><MiniBar value={r.priced} max={r.sets} /></td>
                    <td style={{ textAlign: 'right' }}>{fnum(r.listed)}</td>
                    <td style={{ textAlign: 'right' }}>{fnum(r.passed)}</td>
                    <td>
                      <select
                        value={r.status}
                        disabled={savingYear === r.year}
                        onChange={e => saveStatus(r.year, e.target.value, r.notes)}
                        style={{ ...STATUS_STYLE[r.status], border: '1px solid var(--gray-400)', borderRadius: 4, padding: '0.2rem 0.4rem', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
                        title={r.statusSaved ? `Set by ${r.updatedBy || 'unknown'}` : 'Auto (not yet saved)'}
                      >
                        {STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                      </select>
                      {!r.statusSaved && r.status === 'Done' && (
                        <span title="Auto-complete (all sets priced)" style={{ marginLeft: 4, fontSize: '0.7rem', color: 'var(--text-muted)' }}>auto</span>
                      )}
                    </td>
                    <td>
                      <input
                        type="text"
                        defaultValue={r.notes}
                        placeholder="—"
                        onBlur={e => { if (e.target.value !== r.notes) saveStatus(r.year, r.status, e.target.value) }}
                        onKeyDown={e => { if (e.key === 'Enter') e.target.blur() }}
                        style={{ width: '100%', padding: '0.2rem 0.35rem', border: '1px solid var(--gray-400)', borderRadius: 4, fontSize: '0.78rem', background: 'transparent', color: 'var(--text)' }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
