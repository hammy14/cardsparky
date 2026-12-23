/**
 * Tools > Tax Reporting (task #2488) — real realized-gains report from sold
 * cards (CardValue Sold/Cost/Profit), with a year filter and CSV export.
 * Estimate only, not tax advice.
 */
import { useState, useEffect, useCallback } from 'react';
import { API } from '../../config/api';
import { useAuth } from '../../context/AuthContext';

const fcur = n => '$' + Number(n ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fdate = d => (d ? new Date(d).toLocaleDateString() : '—');

export default function ToolsTaxReport() {
  const { currentUser } = useAuth();
  const owner = currentUser?.owner ?? currentUser?.name ?? '';
  const [year, setYear] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    setLoading(true); setError(null);
    fetch(`${API.BASE}/api/tools/tax-report${year ? `?year=${year}` : ''}`, { credentials: 'include' })
      .then(r => r.json())
      .then(d => { if (d.error) throw new Error(d.error); setData(d); })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [year]);

  useEffect(() => { load(); }, [load]);

  function exportCSV() {
    if (!data?.items?.length) return;
    const cols = ['soldDate', 'card', 'grade', 'cost', 'gain', 'proceeds'];
    const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [cols.join(','), ...data.items.map(r => cols.map(c => esc(r[c])).join(','))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `tax_report_${data.summary.year}.csv`;
    a.click();
  }

  if (loading) return <div className="tools-section"><h2>Tax Reporting</h2><p>Loading…</p></div>;
  if (error) return <div className="tools-section"><h2>Tax Reporting</h2><div className="opp-error">⚠️ {error}</div></div>;

  const s = data.summary;
  return (
    <div className="tools-section">
      <h2>Tax Reporting</h2>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '-0.5rem' }}>
        Realized gains from cards you've marked <strong>Sold</strong>. This is an <strong>estimate, not tax advice</strong>.
      </p>

      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', margin: '0.75rem 0' }}>
        <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>Tax year</label>
        <select className="opp-filter" value={year} onChange={e => setYear(e.target.value)}>
          <option value="">All years</option>
          {(data.years || []).map(y => <option key={y} value={y}>{y}</option>)}
        </select>
        <button className="btn-secondary" onClick={exportCSV} disabled={!data.items.length}>⬇ Export CSV</button>
      </div>

      <div className="tax-summary">
        <div className="tax-card"><h3>Sold Cards</h3><p className="tax-value">{s.soldCount}</p></div>
        <div className="tax-card"><h3>Cost Basis</h3><p className="tax-value">{fcur(s.totalCost)}</p></div>
        <div className="tax-card"><h3>Est. Proceeds</h3><p className="tax-value">{fcur(s.estProceeds)}</p></div>
        <div className="tax-card"><h3>Realized Gain/Loss</h3><p className="tax-value" style={{ color: s.totalGain >= 0 ? 'var(--green)' : 'var(--red)' }}>{s.totalGain >= 0 ? '+' : ''}{fcur(s.totalGain)}</p></div>
      </div>

      <div className="tax-details">
        <h3>Detail</h3>
        {data.items.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No sold cards{year ? ` for ${year}` : ''} yet. Mark cards as Sold in My Cards to populate this report.</p>
        ) : (
          <table>
            <thead><tr><th>Date Sold</th><th>Card</th><th>Grade</th><th style={{ textAlign: 'right' }}>Cost</th><th style={{ textAlign: 'right' }}>Proceeds</th><th style={{ textAlign: 'right' }}>Gain/Loss</th></tr></thead>
            <tbody>
              {data.items.map(r => (
                <tr key={r.id}>
                  <td>{fdate(r.soldDate)}</td>
                  <td>{r.card}</td>
                  <td>{r.grade}</td>
                  <td style={{ textAlign: 'right' }}>{fcur(r.cost)}</td>
                  <td style={{ textAlign: 'right' }}>{fcur(r.proceeds)}</td>
                  <td style={{ textAlign: 'right' }} className={r.gain >= 0 ? 'positive' : 'negative'}>{r.gain >= 0 ? '+' : ''}{fcur(r.gain)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
