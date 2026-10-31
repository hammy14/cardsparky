import { useState } from 'react'

// Reusable comparison table: sortable on desktop, stacked cards on mobile.
// columns: [{ key, label, align?, minWidth?, sortable?, highlight? }]
// rows: array of objects keyed by column.key. titleKey = which column titles the mobile card.
export default function ComparisonTable({ columns, rows, titleKey }) {
  const [sortKey, setSortKey] = useState(null)
  const [sortDir, setSortDir] = useState('asc')
  const [openRow, setOpenRow] = useState(null)
  const title = titleKey || columns[0]?.key

  function toggleSort(col) {
    if (!col.sortable) return
    if (sortKey === col.key) setSortDir(d => (d === 'asc' ? 'desc' : 'asc'))
    else { setSortKey(col.key); setSortDir('asc') }
  }

  let sorted = rows
  if (sortKey) {
    sorted = [...rows].sort((a, b) => {
      const av = a[sortKey] ?? '', bv = b[sortKey] ?? ''
      const cmp = String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: 'base' })
      return sortDir === 'asc' ? cmp : -cmp
    })
  }

  return (
    <>
      {/* Desktop table */}
      <div className="learn-compare-desktop opp-table-wrap">
        <table className="opp-table">
          <thead className="sticky-header">
            <tr>
              {columns.map(c => (
                <th key={c.key} onClick={() => toggleSort(c)}
                  aria-sort={sortKey === c.key ? (sortDir === 'asc' ? 'ascending' : 'descending') : (c.sortable ? 'none' : undefined)}
                  style={{ minWidth: c.minWidth, textAlign: c.align || 'left', cursor: c.sortable ? 'pointer' : 'default', whiteSpace: 'nowrap' }}>
                  {c.label}{c.sortable ? ` ${sortKey === c.key ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}` : ''}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((r, i) => (
              <tr key={i}>
                {columns.map(c => (
                  <td key={c.key} style={{ textAlign: c.align || 'left', fontSize: '0.85rem', fontWeight: c.key === title ? 700 : 400, background: c.highlight && r[c.highlight] ? 'rgba(3,194,82,0.06)' : undefined }}>
                    {r[c.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="learn-compare-mobile">
        {sorted.map((r, i) => (
          <div key={i} style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.75rem 1rem', marginBottom: '0.5rem' }}>
            <button onClick={() => setOpenRow(openRow === i ? null : i)}
              style={{ width: '100%', display: 'flex', justifyContent: 'space-between', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700, color: 'var(--text)' }}>
              <span>{r[title]}</span><span>{openRow === i ? '−' : '+'}</span>
            </button>
            {openRow === i && (
              <div style={{ marginTop: '0.5rem', fontSize: '0.85rem' }}>
                {columns.filter(c => c.key !== title).map(c => (
                  <div key={c.key} style={{ marginBottom: '0.2rem' }}><strong>{c.label}:</strong> {r[c.key]}</div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  )
}
