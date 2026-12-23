/**
 * Custom Reports — guided report builder (task #2457).
 *
 * Replaces the old raw-SQL textarea (which sent client SQL to /api/:db/query and
 * exposed internal DB/table names). The user now picks a Sport and a report
 * type; the query is a safe, whitelisted template built server-side
 * (/api/analysis/report). No SQL, no DB names.
 */
import { useState, useEffect } from 'react'
import { sports } from '../../config/sports'
import { API } from '../../config/api'

export default function CustomReports() {
  const [reportTypes, setReportTypes] = useState([])
  const [selectedSport, setSelectedSport] = useState('')
  const [selectedReport, setSelectedReport] = useState('')
  const [results, setResults] = useState(null)
  const [reportLabel, setReportLabel] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetch(`${API.BASE}/api/analysis/report-types`)
      .then(r => r.json())
      .then(d => setReportTypes(d.reports || []))
      .catch(() => setReportTypes([]))
  }, [])

  async function runReport() {
    if (!selectedSport || !selectedReport) return
    setLoading(true); setError(null); setResults(null)
    try {
      const res = await fetch(`${API.BASE}/api/analysis/report?sport=${encodeURIComponent(selectedSport)}&report=${encodeURIComponent(selectedReport)}`)
      const data = await res.json()
      if (!res.ok || data.error) throw new Error(data.error || `Report failed (${res.status})`)
      setResults(data.rows || [])
      setReportLabel(data.report || '')
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  function exportCSV() {
    if (!results?.length) return
    const headers = Object.keys(results[0])
    const csv = [headers, ...results.map(r => headers.map(h => `"${String(r[h] ?? '').replace(/"/g, '""')}"`))].map(r => r.join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = `report_${selectedSport}_${selectedReport}_${Date.now()}.csv`
    a.click()
  }

  return (
    <div>
      <div className="opp-section" style={{ marginBottom: '1.5rem' }}>
        <div className="opp-header"><h3>🔧 Custom Reports</h3></div>
        <div style={{ padding: '1.25rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div style={{ flex: 1, minWidth: 200 }}>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Sport</label>
              <select className="opp-filter" style={{ width: '100%' }} value={selectedSport}
                onChange={e => { setSelectedSport(e.target.value); setResults(null); setError(null) }}>
                <option value="">Select a sport...</option>
                {Object.entries(sports).map(([key, s]) => (
                  <option key={key} value={key}>{s.icon} {s.label}</option>
                ))}
              </select>
            </div>
            <div style={{ flex: 2, minWidth: 200 }}>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Report</label>
              <select className="opp-filter" style={{ width: '100%' }} value={selectedReport}
                onChange={e => { setSelectedReport(e.target.value); setResults(null); setError(null) }}>
                <option value="">Select a report...</option>
                {reportTypes.map(rt => <option key={rt.id} value={rt.id}>{rt.label}</option>)}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button className="btn-save" onClick={runReport} disabled={!selectedSport || !selectedReport || loading}>
              {loading ? '⏳ Running...' : '▶ Run Report'}
            </button>
            {results?.length > 0 && <button className="btn-cancel" onClick={exportCSV}>⬇ Export CSV</button>}
          </div>
        </div>
      </div>

      {error && <div className="opp-error">⚠️ {error}</div>}

      {results && (
        <div className="opp-section">
          <div className="opp-header">
            <h3>{reportLabel || 'Results'}</h3>
            <span className="record-count">{results.length} row{results.length !== 1 ? 's' : ''}</span>
          </div>
          {results.length === 0 ? (
            <div className="opp-empty">No results for this report.</div>
          ) : (() => {
            const cols = Object.keys(results[0])
            const numericCol = col => results.every(r => r[col] == null || r[col] === '' || !isNaN(Number(r[col])))
            const fmt = (col, val) => {
              if (val == null || val === '') return '—'
              if (!isNaN(Number(val))) {
                const n = Number(val)
                return /value/i.test(col)
                  ? '$' + n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                  : n.toLocaleString()
              }
              return val
            }
            return (
              <div className="opp-table-wrap" style={{ maxHeight: '60vh' }}>
                <table className="opp-table">
                  <thead className="sticky-header">
                    <tr>{cols.map(col => <th key={col} style={{ textAlign: numericCol(col) ? 'right' : 'left' }}>{col}</th>)}</tr>
                  </thead>
                  <tbody>
                    {results.map((row, i) => (
                      <tr key={i}>
                        {cols.map(col => (
                          <td key={col} style={{ textAlign: numericCol(col) ? 'right' : 'left' }}>{fmt(col, row[col])}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          })()}
        </div>
      )}
    </div>
  )
}
