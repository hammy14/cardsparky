import { readFileSync } from 'node:fs'
import * as XLSX from 'xlsx'

const SRC = 'BB2020Toppsprice-guide-parsed.csv'
const OUT = 'BB2020Toppsprice-guide-parsed.xlsx'

// Faithful CSV parse (quotes, commas/newlines in quotes) -> array of arrays.
function parseCSV(text) {
  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1)
  const rows = []; let f = '', r = [], q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++ } else q = false } else f += c }
    else if (c === '"') q = true
    else if (c === ',') { r.push(f); f = '' }
    else if (c === '\r') { /* skip */ }
    else if (c === '\n') { r.push(f); rows.push(r); r = []; f = '' }
    else f += c
  }
  if (f.length || r.length) { r.push(f); rows.push(r) }
  return rows
}

const aoa = parseCSV(readFileSync(SRC, 'utf8')).filter(r => r.length > 1 || r[0] !== '')

// Build the sheet with EVERY cell as text (type 's') so Excel never auto-coerces
// card numbers (e.g. "TR-2", "1-2") into dates or strips trailing spaces/$.
const ws = {}
const nRows = aoa.length, nCols = aoa[0].length
ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: nRows - 1, c: nCols - 1 } })
for (let R = 0; R < nRows; R++) {
  for (let C = 0; C < nCols; C++) {
    const v = aoa[R][C] ?? ''
    ws[XLSX.utils.encode_cell({ r: R, c: C })] = { t: 's', v: String(v) }
  }
}
// Column widths from content (capped), + autofilter on the header row.
const widths = aoa[0].map((_, C) => {
  let max = 6
  for (let R = 0; R < Math.min(nRows, 2000); R++) max = Math.max(max, String(aoa[R][C] ?? '').length)
  return { wch: Math.min(Math.max(max + 1, 8), 48) }
})
ws['!cols'] = widths
ws['!autofilter'] = { ref: ws['!ref'] }

const wb = XLSX.utils.book_new()
XLSX.utils.book_append_sheet(wb, ws, '2020 Topps')
XLSX.writeFile(wb, OUT)
console.log(`wrote ${OUT}: ${nRows - 1} data rows x ${nCols} cols (all text, autofilter on)`)
