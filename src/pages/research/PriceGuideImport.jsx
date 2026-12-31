import { useState, useRef } from 'react'
import * as XLSX from 'xlsx'
import { API } from '../../config/api'

/**
 * Price Guide Import — Admin › Research › <Sport>.
 * Two-step, per-sport catalog build from a PriceCharting price-guide export:
 *   1) Upload the raw price-guide CSV → the browser parses it (adds set-type +
 *      number, cleans the product name) and downloads a review XLSX with an
 *      empty `set_id` column to fill in.
 *   2) Upload the reviewed XLSX back → rows post to /catalog-import/price-guide,
 *      which upserts them into this sport's Cards table and marks each touched
 *      set done (CardList=1 + catalog_status='full').
 */

// ── CSV parsing (RFC4180-ish: quoted fields, "" escapes, commas/newlines in quotes)
function parseCSV(text) {
  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1)
  const rows = []
  let field = '', row = [], inQ = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inQ) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++ } else inQ = false }
      else field += c
    } else {
      if (c === '"') inQ = true
      else if (c === ',') { row.push(field); field = '' }
      else if (c === '\r') { /* skip */ }
      else if (c === '\n') { row.push(field); rows.push(row); row = []; field = '' }
      else field += c
    }
  }
  if (field.length || row.length) { row.push(field); rows.push(row) }
  return rows
}

const bracket = /\[([^\]]+)\]/
// product-name "2020 Ronald Acuna Jr [Chrome] #TR-2" → name/set-type/number.
function derive(pn) {
  pn = pn || ''
  const m = pn.match(bracket)
  const settype = m ? m[1].trim() : 'Base'
  let number = ''
  const h = pn.lastIndexOf('#')
  if (h !== -1) number = pn.slice(h + 1).trim().split(/\s+/)[0] || ''
  let name = pn.replace(/\s*\[[^\]]*\]\s*/, ' ')
  const hc = name.lastIndexOf('#')
  if (hc !== -1) name = name.slice(0, hc)
  name = name.replace(/\s{2,}/g, ' ').trim()
  return { settype, number, name }
}

// "$0.99 " → 0.99 ; "" → '' (blank cell).
const money = v => {
  const s = String(v == null ? '' : v).replace(/[$,\s]/g, '')
  return s === '' || isNaN(Number(s)) ? '' : Number(s)
}

// Columns written to the review XLSX. These exact headers are read back on
// import, so keep them in sync with the server's price-guide route.
const OUT_HEADERS = [
  'set_id', 'Number', 'Name', 'set-type', 'loose_price', 'graded_price',
  'sales_volume', 'retail_loose_buy', 'retail_loose_sell', 'release_date',
  'sportscardspro_id', 'source',
]

export default function PriceGuideImport({ sport }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const [stage1, setStage1] = useState(null) // { count, file }
  const [result, setResult] = useState(null) // import response
  const csvRef = useRef(null)
  const xlsxRef = useRef(null)

  // ── Step 1: CSV → review XLSX ──────────────────────────────────────────────
  async function onCsv(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setErr(null); setResult(null); setStage1(null); setBusy(true)
    try {
      const text = await file.text()
      const rows = parseCSV(text).filter(r => r.length > 1 || (r.length === 1 && r[0] !== ''))
      if (!rows.length) throw new Error('Empty file')
      const header = rows[0]
      const col = name => header.indexOf(name)
      const pi = col('product-name')
      if (pi === -1) throw new Error('No "product-name" column — is this a PriceCharting price-guide export?')
      const ci = { console: col('console-name'), loose: col('loose-price'), graded: col('graded-price'),
        vol: col('sales-volume'), rlb: col('retail-loose-buy'), rls: col('retail-loose-sell'),
        rel: col('release-date'), id: col('id') }
      const out = [OUT_HEADERS]
      for (let i = 1; i < rows.length; i++) {
        const r = rows[i]
        const { settype, number, name } = derive(r[pi] ?? '')
        out.push([
          '', String(number), name, settype,
          money(r[ci.loose]), money(r[ci.graded]), money(r[ci.vol]),
          money(r[ci.rlb]), money(r[ci.rls]),
          String(r[ci.rel] ?? '').trim(),
          String(r[ci.id] ?? '').trim(),
          String(r[ci.console] ?? '').trim(),
        ])
      }
      const ws = XLSX.utils.aoa_to_sheet(out)
      ws['!autofilter'] = { ref: ws['!ref'] }
      ws['!cols'] = OUT_HEADERS.map(h => ({ wch: h === 'Name' ? 32 : h === 'source' ? 26 : 14 }))
      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(wb, ws, 'Import')
      const base = file.name.replace(/\.csv$/i, '')
      XLSX.writeFile(wb, `${base}-review.xlsx`)
      setStage1({ count: out.length - 1, file: file.name })
    } catch (ex) {
      setErr(ex.message)
    } finally {
      setBusy(false)
      if (csvRef.current) csvRef.current.value = ''
    }
  }

  // ── Step 2: reviewed XLSX → Cards ──────────────────────────────────────────
  async function onXlsx(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setErr(null); setResult(null); setBusy(true)
    try {
      const buf = await file.arrayBuffer()
      // Pass bytes explicitly as an array — without a type, SheetJS falls back to
      // atob() in Safari, which throws "The string did not match the expected
      // pattern." Chrome happens to auto-detect an ArrayBuffer, Safari doesn't.
      const wb = XLSX.read(new Uint8Array(buf), { type: 'array' })
      const ws = wb.Sheets[wb.SheetNames[0]]
      const rows = XLSX.utils.sheet_to_json(ws, { defval: '' })
      if (!rows.length) throw new Error('No rows found in the first sheet')
      if (!rows.some(r => parseInt(r.set_id, 10))) {
        throw new Error('No set_id filled in — add the set_id for each row before importing.')
      }
      const payload = rows.map(r => ({
        set_id: r.set_id,
        Number: r.Number,
        Name: r.Name,
        loose_price: r.loose_price,
        graded_price: r.graded_price,
        sales_volume: r.sales_volume,
        retail_loose_buy: r.retail_loose_buy,
        retail_loose_sell: r.retail_loose_sell,
        release_date: r.release_date,
        sportscardspro_id: r.sportscardspro_id,
      }))
      const res = await fetch(`${API.BASE}/api/catalog-import/price-guide`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sport: sport.key || sport.label, rows: payload }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Import failed')
      setResult(data)
    } catch (ex) {
      setErr(ex.message)
    } finally {
      setBusy(false)
      if (xlsxRef.current) xlsxRef.current.value = ''
    }
  }

  const card = { border: '1px solid var(--border)', borderRadius: 8, padding: '1rem 1.25rem', marginBottom: '1rem', background: 'var(--surface, #fff)' }

  return (
    <div style={{ maxWidth: 760 }}>
      <h3 style={{ marginTop: 0 }}>📘 Price Guide Import — {sport.label}</h3>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
        Builds the <code>{sport.db}.Cards</code> catalog directly from a PriceCharting price-guide export.
      </p>

      <div data-tour="pg-step1" style={card}>
        <strong>Step 1 · Upload price-guide CSV → review sheet</strong>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', margin: '0.4rem 0 0.75rem' }}>
          Pick the raw <code>…price-guide.csv</code>. A review <code>.xlsx</code> downloads with
          <code> set-type</code>, <code>number</code> and a blank <strong>set_id</strong> column.
          Fill in the <strong>set_id</strong> for each row (filter by <code>set-type</code> and fill down),
          then upload it in Step 2.
        </p>
        <input ref={csvRef} type="file" accept=".csv,text/csv" onChange={onCsv} disabled={busy} />
        {stage1 && (
          <p style={{ color: 'var(--green, #137333)', fontSize: '0.85rem', marginTop: '0.6rem' }}>
            ✓ Parsed {stage1.count.toLocaleString()} rows from <code>{stage1.file}</code> — review sheet downloaded.
          </p>
        )}
      </div>

      <div data-tour="pg-step2" style={card}>
        <strong>Step 2 · Upload reviewed XLSX → build catalog</strong>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', margin: '0.4rem 0 0.75rem' }}>
          Upload the sheet back once <strong>set_id</strong> is filled. Rows upsert into
          <code> Cards</code>; each set touched is marked done (CardList ✓ + completion indicator).
          Rows with no set_id or no card number are skipped.
        </p>
        <input ref={xlsxRef} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={onXlsx} disabled={busy} />
        {result && (
          <div style={{ marginTop: '0.75rem', fontSize: '0.85rem' }}>
            <p style={{ color: 'var(--green, #137333)', margin: 0 }}>
              ✓ Imported <strong>{result.committed.toLocaleString()}</strong> cards into {result.setsFlipped.length} set(s) · marked done: {result.setsFlipped.join(', ') || '—'}
            </p>
            {(result.skipped?.noSetId || result.skipped?.noNumber) ? (
              <p style={{ color: 'var(--text-muted)', margin: '0.3rem 0 0' }}>
                Skipped {result.skipped.noSetId} with no set_id, {result.skipped.noNumber} with no card number.
              </p>
            ) : null}
          </div>
        )}
      </div>

      {busy && <p style={{ color: 'var(--text-muted)' }}>Working…</p>}
      {err && <p style={{ color: 'var(--red, #c5221f)' }}>⚠ {err}</p>}
    </div>
  )
}
