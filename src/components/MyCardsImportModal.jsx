import { useState, useMemo } from 'react'
import { API } from '../config/api'

// CSV/Excel import for a user's own collection (#2075). Mirrors the research
// Bulk Update importer: template download, file/paste, live preview, and a
// chunked POST to the owner-scoped /api/mycards/upsert. A row with an `id`
// updates that card; a blank id with a Name/Card inserts a new one.

// Editable CardValue columns the importer understands (id first for updates).
const COLUMNS = [
  'id', 'Sport', 'Year', 'Card', 'Name', 'Number', 'Type', 'Graded', 'GradingCompany', 'Grade',
  'RookieCard', 'SerielNumbered', 'SerialNumber', 'Qty', 'UngradedPrice', 'Cost',
  'PurchaseName', 'ProductType', 'ImageUrl', 'sportscardspro_id', 'pricecharting_id',
]
const ALIASES = {}
const norm = h => String(h).trim().toLowerCase().replace(/[\s_]/g, '').replace(/\//g, '')
COLUMNS.forEach(c => { ALIASES[norm(c)] = c })
Object.assign(ALIASES, { value: 'UngradedPrice', price: 'UngradedPrice', set: 'Card', player: 'Name', num: 'Number', qty: 'Qty' })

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

function parse(text) {
  const lines = text.split(/\r?\n/).filter(l => l.trim() !== '')
  if (!lines.length) return []
  const delim = lines[0].includes('\t') ? '\t' : ','
  const mapped = splitCsvLine(lines[0], delim).map(h => ALIASES[norm(h)] || null)
  if (!mapped.includes('Name') && !mapped.includes('Card') && !mapped.includes('id')) return []
  const rows = []
  for (let i = 1; i < lines.length; i++) {
    const cells = splitCsvLine(lines[i], delim)
    const obj = {}
    mapped.forEach((col, idx) => { if (col) obj[col] = (cells[idx] ?? '').trim() })
    if (!(obj.id && String(obj.id).trim()) && !(obj.Name || obj.Card)) continue
    rows.push(obj)
  }
  return rows
}

export default function MyCardsImportModal({ owner, onClose, onDone }) {
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const [progress, setProgress] = useState(null)

  const rows = useMemo(() => parse(text), [text])
  const updates = rows.filter(r => r.id && String(r.id).trim()).length
  const inserts = rows.length - updates

  function handleFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setText(String(reader.result || ''))
    reader.readAsText(file)
    e.target.value = ''
  }

  function downloadTemplate() {
    const example = COLUMNS.map(c =>
      c === 'Name' ? 'Michael Jordan' : c === 'Card' ? '1986 Fleer' : c === 'Year' ? '1986'
      : c === 'Sport' ? 'Basketball' : c === 'Number' ? '57' : c === 'Qty' ? '1' : '')
    const csv = COLUMNS.join(',') + '\n' + example.join(',') + '\n'
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = 'mycards_template.csv'; a.click()
    URL.revokeObjectURL(url)
  }

  async function submit() {
    if (!rows.length) { window.alert('Nothing to import.'); return }
    if (rows.length > 100000) { window.alert('That is a very large import (>100k rows). Please split the file.'); return }
    setSaving(true)
    const CHUNK = 500
    let ins = 0, upd = 0, skip = 0
    try {
      for (let i = 0; i < rows.length; i += CHUNK) {
        setProgress({ done: i, total: rows.length })
        const chunk = rows.slice(i, i + CHUNK)
        const res = await fetch(`${API.MYCARDS}/upsert`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ owner, rows: chunk }),
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || 'Import failed')
        ins += data.inserted; upd += data.updated; skip += data.skipped
      }
      window.alert(`Import complete — inserted ${ins}, updated ${upd}${skip ? `, skipped ${skip}` : ''}.`)
      onDone?.()
      onClose?.()
    } catch (e) {
      window.alert(`Import stopped after ${ins + upd} row(s): ${e.message}`)
      onDone?.()
    } finally {
      setSaving(false); setProgress(null)
    }
  }

  return (
    <div onClick={() => !saving && onClose?.()}
      style={{ position: 'fixed', inset: 0, zIndex: 5000, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '6vh 1rem', overflowY: 'auto' }}>
      <div onClick={e => e.stopPropagation()}
        style={{ width: 'min(600px, 96vw)', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', boxShadow: '0 12px 48px rgba(0,0,0,0.3)', padding: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>⬆ Import Cards (CSV)</h3>
          <button className="btn-cancel" onClick={() => onClose?.()} disabled={saving} style={{ padding: '0.2rem 0.6rem', fontSize: '0.8rem', height: 28 }}>✕</button>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', marginBottom: '0.6rem', flexWrap: 'wrap' }}>
          <button className="btn-cancel" onClick={downloadTemplate} style={{ padding: '0.3rem 0.7rem', fontSize: '0.8rem', height: 32 }}>📄 Template</button>
          <label className="btn-cancel" style={{ padding: '0 0.7rem', fontSize: '0.8rem', height: 32, lineHeight: '32px', cursor: 'pointer' }}>
            📁 Choose CSV
            <input type="file" accept=".csv,.txt,.tsv" onChange={handleFile} style={{ display: 'none' }} />
          </label>
        </div>
        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '0.5rem', lineHeight: 1.5 }}>
          First row = header. A row with an <code>id</code> <strong>updates</strong> that card (only your own); a blank <code>id</code> with a <code>Name</code>/<code>Card</code> <strong>adds</strong> a new one. Only recognized columns are written.
        </div>
        <textarea
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder={'id,Sport,Year,Card,Name,Number,UngradedPrice\n,Basketball,1986,1986 Fleer,Michael Jordan,57,'}
          rows={8}
          style={{ width: '100%', padding: '0.5rem', border: '1px solid var(--gray-400)', borderRadius: 4, fontSize: '0.85rem', fontFamily: 'monospace', background: 'var(--card)', color: 'var(--text)', resize: 'vertical' }}
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.6rem', flexWrap: 'wrap' }}>
          <button className="btn-save" onClick={submit} disabled={saving || !rows.length} style={{ padding: '0.35rem 0.9rem', fontSize: '0.85rem' }}>
            {saving ? '⏳ Importing…' : `Import ${rows.length ? `(${rows.length} rows)` : ''}`}
          </button>
          {progress && <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{progress.done} / {progress.total} rows…</span>}
          {!saving && rows.length > 0 && (
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{updates} updates · {inserts} new</span>
          )}
        </div>
      </div>
    </div>
  )
}
