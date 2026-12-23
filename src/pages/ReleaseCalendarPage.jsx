/**
 * Release Calendar (task #2492) — admin-curated upcoming releases with a sport
 * filter and both a tabular and a month-grouped "calendar" view.
 * Data: GET /api/release-calendar (admin-curated; no free official feed exists).
 */
import { useState, useEffect, useCallback } from 'react';
import { API } from '../config/api';
import { sports } from '../config/sports';

const fdate = d => (d ? new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'TBD');
const monthKey = d => (d ? new Date(d).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : 'Date TBD');

export default function ReleaseCalendarPage() {
  const [sport, setSport] = useState('All');
  const [view, setView] = useState('table'); // 'table' | 'calendar'
  const [releases, setReleases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    setLoading(true); setError(null);
    fetch(`${API.BASE}/api/release-calendar${sport !== 'All' ? `?sport=${encodeURIComponent(sport)}` : ''}`)
      .then(r => r.json())
      .then(d => { if (d.error) throw new Error(d.error); setReleases(d.releases || []); })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [sport]);

  useEffect(() => { load(); }, [load]);

  // Group by month for the calendar view
  const byMonth = releases.reduce((acc, r) => {
    const k = monthKey(r.release_date);
    (acc[k] = acc[k] || []).push(r);
    return acc;
  }, {});

  return (
    <div className="tools-section">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        <h2 style={{ margin: 0, flex: 1 }}>Release Calendar</h2>
        <select className="opp-filter" value={sport} onChange={e => setSport(e.target.value)}>
          <option value="All">All sports</option>
          {Object.entries(sports).map(([key, s]) => <option key={key} value={s.label}>{s.icon} {s.label}</option>)}
        </select>
        <div className="rc-view-toggle">
          <button className={view === 'table' ? 'active' : ''} onClick={() => setView('table')}>Table</button>
          <button className={view === 'calendar' ? 'active' : ''} onClick={() => setView('calendar')}>Calendar</button>
        </div>
      </div>

      {loading ? <p>⏳ Loading…</p>
        : error ? <div className="opp-error">⚠️ {error}</div>
        : releases.length === 0 ? (
          <div className="opp-empty" style={{ padding: '2rem', textAlign: 'center' }}>
            📅 No upcoming releases listed{sport !== 'All' ? ` for ${sport}` : ''} yet.
          </div>
        ) : view === 'table' ? (
          <div className="opp-table-wrap" style={{ maxHeight: '60vh' }}>
            <table className="opp-table">
              <thead className="sticky-header">
                <tr><th>Date</th><th>Sport</th><th>Product</th><th>Manufacturer</th><th>Notes</th></tr>
              </thead>
              <tbody>
                {releases.map(r => (
                  <tr key={r.id}>
                    <td>{fdate(r.release_date)}</td>
                    <td>{r.sport || '—'}</td>
                    <td style={{ fontWeight: 500 }}>{r.product}</td>
                    <td>{r.manufacturer || '—'}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{r.notes || ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rc-calendar">
            {Object.entries(byMonth).map(([month, items]) => (
              <div key={month} className="rc-month">
                <h3>{month}</h3>
                {items.map(r => (
                  <div key={r.id} className="rc-entry">
                    <span className="rc-day">{r.release_date ? new Date(r.release_date).getDate() : '—'}</span>
                    <span className="rc-product">{r.product}{r.sport ? ` · ${r.sport}` : ''}</span>
                    <span className="rc-mfg">{r.manufacturer || ''}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
    </div>
  );
}
