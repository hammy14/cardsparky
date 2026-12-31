import { readFileSync, writeFileSync } from 'node:fs'

const SRC = 'BB2020Toppsprice-guide.csv'
const OUT = 'BB2020Toppsprice-guide-parsed.csv'

// RFC4180-ish parser: handles quoted fields, "" escapes, commas + newlines in quotes.
function parseCSV(text) {
  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1) // strip BOM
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

const esc = v => {
  v = v == null ? '' : String(v)
  return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v
}
const toCSV = rows => rows.map(r => r.map(esc).join(',')).join('\n') + '\n'

const bracket = /\[([^\]]+)\]/ // first [...] content
function derive(pn) {
  pn = pn || ''
  const m = pn.match(bracket)
  const settype = m ? m[1].trim() : 'Base'
  let number = ''
  const h = pn.lastIndexOf('#')
  if (h !== -1) number = pn.slice(h + 1).trim().split(/\s+/)[0] || ''
  // Clean name: drop the [variation] and the #number from product-name, leaving
  // just the player/card name (collapse any doubled spaces).
  let name = pn.replace(/\s*\[[^\]]*\]\s*/, ' ')
  const hc = name.lastIndexOf('#')
  if (hc !== -1) name = name.slice(0, hc)
  name = name.replace(/\s{2,}/g, ' ').trim()
  return { settype, number, name }
}

const rows = parseCSV(readFileSync(SRC, 'utf8')).filter(r => r.length > 1 || (r.length === 1 && r[0] !== ''))
const header = rows[0]
const pi = header.indexOf('product-name')
if (pi === -1) throw new Error('no product-name column')

const outRows = [header.slice(0, pi + 1).concat(['set-type', 'number'], header.slice(pi + 1))]
let base = 0, variation = 0, withNum = 0, noNum = 0
const samples = []
for (let i = 1; i < rows.length; i++) {
  const r = rows[i]
  const pn = r[pi] ?? ''
  const { settype, number, name } = derive(pn)
  settype === 'Base' ? base++ : variation++
  number ? withNum++ : noNum++
  // Overwrite product-name with the cleaned name; set-type + number carry the rest.
  const cleaned = r.slice(); cleaned[pi] = name
  outRows.push(cleaned.slice(0, pi + 1).concat([settype, number], cleaned.slice(pi + 1)))
  if (samples.length < 10) samples.push([pn, name, settype, number])
}

writeFileSync(OUT, toCSV(outRows))
console.log('rows written:', outRows.length - 1)
console.log(`set-type: Base=${base} variation=${variation}`)
console.log(`number: present=${withNum} blank=${noNum}`)
console.log('new header:', outRows[0].join(','))
console.log('--- samples (original -> clean name | set-type | number) ---')
for (const [pn, nm, st, n] of samples) console.log(`  "${pn}" -> "${nm}" | "${st}" | "${n}"`)
// show how the comma-in-name (quoted) rows parsed
const commaRows = []
for (let i = 1; i < rows.length && commaRows.length < 4; i++) if ((rows[i][pi] || '').includes(',')) { const d = derive(rows[i][pi]); commaRows.push([rows[i][pi], d.settype, d.number]) }
console.log('--- rows whose product-name contains a comma ---')
for (const [pn, st, n] of commaRows) console.log(`  "${pn}" -> "${st}" | "${n}"`)
