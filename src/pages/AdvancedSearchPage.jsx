/**
 * Advanced Search (Discover) — task #2449.
 *
 * Replaces the old broken tab that rendered the AdvancedSearch *widget* with no
 * props (fields.map on undefined -> crash / blank). This is a real page: a
 * cross-sport set search over the catalog, with saved presets reused from the
 * old widget's localStorage key.
 */
import { useState } from 'react';
import { sports } from '../config/sports';
import { API } from '../config/api';
import { PageHeader } from '../components/MainLayout';

const PRESET_KEY = 'cardsparky_search_presets';
const fnum = n => Number(n ?? 0).toLocaleString();

function getPresets() {
  try { return JSON.parse(localStorage.getItem(PRESET_KEY) || '[]'); } catch { return []; }
}

export default function AdvancedSearchPage({ onNavigateToTab } = {}) {
  const [criteria, setCriteria] = useState({ q: '', sport: '', year: '', brand: '' });
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [presets, setPresets] = useState(getPresets);
  const [presetName, setPresetName] = useState('');

  const hasCriteria = Object.values(criteria).some(v => v && String(v).trim());

  function update(key, value) { setCriteria(c => ({ ...c, [key]: value })); }

  async function runSearch() {
    if (!hasCriteria) { setError('Enter at least one search criterion.'); return; }
    setLoading(true); setError(null); setResults(null);
    try {
      const params = new URLSearchParams();
      Object.entries(criteria).forEach(([k, v]) => { if (v && String(v).trim()) params.set(k, v); });
      const r = await fetch(`${API.BASE}/api/analysis/search-sets?${params}`);
      const data = await r.json();
      if (!r.ok || data.error) throw new Error(data.error || `Search failed (${r.status})`);
      setResults(data.results || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  function clearAll() { setCriteria({ q: '', sport: '', year: '', brand: '' }); setResults(null); setError(null); }

  function savePreset() {
    if (!presetName.trim()) return;
    const next = [...presets, { name: presetName.trim(), criteria, created: Date.now() }];
    setPresets(next); localStorage.setItem(PRESET_KEY, JSON.stringify(next)); setPresetName('');
  }
  function loadPreset(p) { setCriteria({ q: '', sport: '', year: '', brand: '', ...p.criteria }); }
  function deletePreset(i) {
    const next = presets.filter((_, idx) => idx !== i);
    setPresets(next); localStorage.setItem(PRESET_KEY, JSON.stringify(next));
  }

  return (
    <div>
      <PageHeader title="🔎 Advanced Search" subtitle="Search sets across every sport by keyword, sport, year, and brand." />

      <div className="opp-section" style={{ marginBottom: '1.25rem' }}>
        <div style={{ padding: '1.25rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '0.75rem' }}>
            <div>
              <label className="as-label">Keyword</label>
              <input className="opp-search" style={{ width: '100%' }} value={criteria.q}
                onChange={e => update('q', e.target.value)}
                onKeyDown={e => e.key === 'Enter' && runSearch()}
                placeholder="Set name…" />
            </div>
            <div>
              <label className="as-label">Sport</label>
              <select className="opp-filter" style={{ width: '100%' }} value={criteria.sport} onChange={e => update('sport', e.target.value)}>
                <option value="">All sports</option>
                {Object.entries(sports).map(([key, s]) => <option key={key} value={key}>{s.icon} {s.label}</option>)}
              </select>
            </div>
            <div>
              <label className="as-label">Year</label>
              <input className="opp-search" style={{ width: '100%' }} value={criteria.year}
                onChange={e => update('year', e.target.value)}
                onKeyDown={e => e.key === 'Enter' && runSearch()}
                placeholder="e.g. 2023" />
            </div>
            <div>
              <label className="as-label">Brand</label>
              <input className="opp-search" style={{ width: '100%' }} value={criteria.brand}
                onChange={e => update('brand', e.target.value)}
                onKeyDown={e => e.key === 'Enter' && runSearch()}
                placeholder="e.g. Topps" />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <button className="btn-save" onClick={runSearch} disabled={loading || !hasCriteria}>
              {loading ? '⏳ Searching…' : '🔎 Search'}
            </button>
            <button className="btn-cancel" onClick={clearAll} disabled={!hasCriteria && !results}>Clear</button>
            {hasCriteria && (
              <div style={{ display: 'flex', gap: '0.4rem', marginLeft: 'auto', alignItems: 'center' }}>
                <input className="opp-search" style={{ width: 140 }} value={presetName}
                  onChange={e => setPresetName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && savePreset()}
                  placeholder="Preset name…" />
                <button className="btn-save" style={{ padding: '0.3rem 0.6rem' }} onClick={savePreset} disabled={!presetName.trim()}>💾 Save</button>
              </div>
            )}
          </div>

          {presets.length > 0 && (
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Presets:</span>
              {presets.map((p, i) => (
                <span key={i} className="as-preset">
                  <button onClick={() => loadPreset(p)}>{p.name}</button>
                  <button onClick={() => deletePreset(i)} title="Delete" className="as-preset-del">✕</button>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {error && <div className="opp-error">⚠️ {error}</div>}

      {results && !error && (
        <div className="opp-section">
          <div className="opp-header">
            <h3>Results</h3>
            <span className="record-count">{results.length} set{results.length !== 1 ? 's' : ''}</span>
          </div>
          {results.length === 0 ? (
            <div className="opp-empty">No sets match your search.</div>
          ) : (
            <div className="opp-table-wrap" style={{ maxHeight: '65vh' }}>
              <table className="opp-table">
                <thead className="sticky-header">
                  <tr>
                    <th style={{ minWidth: 120 }}>Sport</th>
                    <th style={{ width: 70 }}>Year</th>
                    <th style={{ minWidth: 220 }}>Set</th>
                    <th style={{ minWidth: 120 }}>Brand</th>
                    <th style={{ textAlign: 'right' }}>Cards</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r, i) => (
                    <tr key={`${r.sportKey}-${r.id}-${i}`} className="opp-row-clickable"
                      onClick={() => onNavigateToTab?.('setexplorer')}>
                      <td><span style={{ marginRight: 6 }}>{r.icon}</span>{r.sport}</td>
                      <td style={{ color: 'var(--text-muted)' }}>{r.year || '—'}</td>
                      <td style={{ fontWeight: 500 }}>{r.setName || '—'}</td>
                      <td>{r.brand || '—'}</td>
                      <td style={{ textAlign: 'right' }}>{fnum(r.totalCards)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {!results && !error && !loading && (
        <div className="opp-empty" style={{ padding: '2rem', textAlign: 'center' }}>
          🔎 Enter search criteria above to find sets across all sports.
        </div>
      )}
    </div>
  );
}
