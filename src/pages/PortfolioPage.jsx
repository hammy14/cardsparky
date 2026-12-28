import { useState, useEffect } from 'react';
import { API } from '../config/api';
import { useAuth } from '../context/AuthContext';
import EbayPushModal from '../components/EbayPushModal';
import EmptyState from '../components/EmptyState';
import SetCompletion from '../components/SetCompletion';
import '../styles/portfolio.css';

const fcur = n => '$' + Number(n ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fnum = n => Number(n ?? 0).toLocaleString();
const pct = n => (Number(n) >= 0 ? '+' : '') + Number(n ?? 0).toFixed(1) + '%';

// Compact breakdown table for the Dashboard (sport / type / manufacturer / timing).
function Breakdown({ title, rows, labelKey, cols }) {
  if (!rows || rows.length === 0) return null;
  return (
    <div className="portfolio-section" style={{ marginTop: '1rem' }}>
      <h3 style={{ marginTop: 0 }}>{title}</h3>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
        <thead>
          <tr style={{ textAlign: 'left', color: 'var(--text-muted)' }}>
            <th style={{ padding: '0.35rem 0.5rem' }}>{cols[0]}</th>
            {cols.slice(1).map(c => <th key={c} style={{ padding: '0.35rem 0.5rem', textAlign: 'right' }}>{c}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} style={{ borderTop: '1px solid var(--border)' }}>
              <td style={{ padding: '0.35rem 0.5rem', fontWeight: 600 }}>{row[labelKey] || '—'}</td>
              <td style={{ padding: '0.35rem 0.5rem', textAlign: 'right' }}>{fnum(row.cards)}</td>
              <td style={{ padding: '0.35rem 0.5rem', textAlign: 'right' }}>{row.value != null ? fcur(row.value) : fcur(row.cost)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function PortfolioPage({ onNavigateToTab } = {}) {
  const { currentUser } = useAuth();
  const owner = currentUser?.owner ?? currentUser?.name ?? '';
  // Card selected for the "List on eBay" flow (task #2364).
  const [ebayCard, setEbayCard] = useState(null);
  const [activeSection, setActiveSection] = useState('dashboard');
  const [portfolioData, setPortfolioData] = useState(null);
  const [pnlData, setPnlData] = useState(null);
  const [registry, setRegistry] = useState(null);
  const [pnlPeriods, setPnlPeriods] = useState(null);
  const [pnlGran, setPnlGran] = useState('month');
  const [benchmark, setBenchmark] = useState(null);
  const [indexes, setIndexes] = useState(null);
  const [predictions, setPredictions] = useState(null);
  const [alerts, setAlerts] = useState(null);
  const [armed, setArmed] = useState(null); // wishlist items with an alert enabled
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const getJson = async (path) => {
      try {
        const r = await fetch(`${API.BASE}${path}`, { signal: controller.signal });
        return r.ok ? await r.json() : null;
      } catch { return null; }
    };
    (async () => {
      setLoading(true);
      setError(null);
      // Core two gate the loading state; the rest fill in independently.
      const [port, pnl] = await Promise.all([
        getJson('/api/portfolio/dashboard'),
        getJson('/api/pnl/dashboard'),
      ]);
      if (!active) return;
      if (!port && !pnl) setError('Failed to load portfolio data');
      setPortfolioData(port);
      setPnlData(pnl);
      setLoading(false);
      // Secondary sections (don't block the page).
      getJson('/api/portfolio/registry').then(d => active && setRegistry(d || []));
      getJson('/api/pnl/by-period?granularity=month').then(d => active && setPnlPeriods(d || { rows: [] }));
      getJson('/api/portfolio/benchmark').then(d => active && setBenchmark(d || {}));
      getJson('/api/portfolio/indexes').then(d => active && setIndexes(d || []));
      getJson('/api/portfolio/predictions').then(d => active && setPredictions(d || []));
      getJson('/api/wishlist/notifications').then(d => active && setAlerts(Array.isArray(d) ? d : []));
      getJson('/api/wishlist').then(d => active && setArmed(Array.isArray(d) ? d.filter(i => i.alert_enabled) : []));
    })();
    return () => { active = false; controller.abort(); };
  }, []);

  const loadPeriods = (g) => {
    setPnlGran(g);
    setPnlPeriods(null);
    fetch(`${API.BASE}/api/pnl/by-period?granularity=${g}`)
      .then(r => (r.ok ? r.json() : { rows: [] }))
      .then(setPnlPeriods)
      .catch(() => setPnlPeriods({ rows: [] }));
  };

  const sections = [
    { key: 'dashboard', label: 'Portfolio Dashboard', icon: '📊' },
    { key: 'pnl', label: 'P&L Analysis', icon: '📈' },
    { key: 'registry', label: 'My Set Completion Analysis', icon: '📋' },
    { key: 'completion', label: 'Card-Level Completion', icon: '🎯' },
    { key: 'benchmark', label: 'Portfolio Benchmarking', icon: '🎯' },
    { key: 'alerts', label: 'Investment Alerts', icon: '🔔' },
    { key: 'indexes', label: 'Market Indexes', icon: '📉' },
    { key: 'pricing', label: 'Predictive Pricing', icon: '🔮' },
  ];

  const pl = pnlData ? Number(pnlData.totalGain ?? 0) : 0;

  return (
    <div className="portfolio-page">
      <div className="portfolio-header">
        <h1>💼 Portfolio & Investments</h1>
        <p>Track your card collection and investment performance</p>
      </div>

      <nav className="portfolio-nav">
        {sections.map(section => (
          <button
            key={section.key}
            className={`portfolio-nav-btn ${activeSection === section.key ? 'active' : ''}`}
            onClick={() => setActiveSection(section.key)}
          >
            {section.icon} {section.label}
          </button>
        ))}
      </nav>

      <div className="portfolio-content">
        {activeSection === 'dashboard' && (
          <div className="portfolio-section">
            <h2>Portfolio Dashboard</h2>
            {loading ? <p>Loading…</p>
              : error ? <p style={{ color: 'var(--red)' }}>{error}</p>
              : !portfolioData ? (
                <p style={{ color: 'var(--red)' }}>
                  We couldn't load your portfolio. Make sure you're signed in on <strong>cardsparky.com</strong> (not <code>www.</code>), then refresh. If it persists, sign out and back in.
                </p>
              )
              : portfolioData.totalCards > 0 ? (
              <div className="dashboard-grid">
                <div className="stat-card"><label>Total Cards</label><p className="stat-value">{fnum(portfolioData.totalCards)}</p></div>
                <div className="stat-card"><label>Portfolio Value</label><p className="stat-value">{fcur(portfolioData.totalValue)}</p></div>
                <div className="stat-card"><label>Average Card Value</label><p className="stat-value">{fcur(portfolioData.avgValue)}</p></div>
                <div className="stat-card"><label>Highest Value Card</label><p className="stat-value">{fcur(portfolioData.maxValue)}</p></div>
                <div className="stat-card"><label>Graded Cards</label><p className="stat-value">{fnum(portfolioData.gradedCards)}</p></div>
                <div className="stat-card"><label>Raw Cards</label><p className="stat-value">{fnum(portfolioData.rawCards)}</p></div>
              </div>
            ) : (
              <EmptyState
                icon="💼"
                title="Your portfolio is empty"
                message="Add cards to your collection and CardSparky builds your portfolio value, P/L, and breakdowns here automatically."
                action={<button className="btn btn--primary btn--sm" onClick={() => onNavigateToTab && onNavigateToTab('mycards')}>＋ Add your first card</button>}
              />
            )}

            {portfolioData && portfolioData.totalCards > 0 && portfolioData.freshness && (
              <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}
                 title="Market values are pulled from SportsCardsPro (sports) and PriceCharting (non-sports) on each price refresh.">
                Values from {portfolioData.freshness.source}
                {portfolioData.freshness.last_checked
                  ? ` · updated ${new Date(portfolioData.freshness.last_checked).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`
                  : ''}
              </p>
            )}

            {portfolioData && portfolioData.totalCards > 0 && (
              <div className="dashboard-breakdowns">
                <Breakdown title="By Sport" rows={portfolioData.bySport} labelKey="sport" cols={['Sport', 'Cards', 'Value']} />
                <Breakdown title="By Card Type" rows={portfolioData.byType} labelKey="type" cols={['Type', 'Cards', 'Value']} />
                <Breakdown title="By Manufacturer" rows={portfolioData.byManufacturer} labelKey="manufacturer" cols={['Manufacturer', 'Cards', 'Value']} />
                <Breakdown title="Acquisitions Over Time" rows={portfolioData.byAcquisition} labelKey="period" cols={['Month', 'Cards', 'Cost']} />
              </div>
            )}
          </div>
        )}

        {activeSection === 'pnl' && (
          <div className="portfolio-section">
            <h2>P&L Analysis</h2>
            {loading ? <p>Loading…</p>
              : error ? <p style={{ color: 'var(--red)' }}>{error}</p>
              : pnlData ? (
              <div className="pnl-grid">
                <div className="pnl-card">
                  <h3>Total Gain/Loss</h3>
                  <p className={`pnl-value ${pl >= 0 ? 'positive' : 'negative'}`}>{(pl >= 0 ? '+' : '') + fcur(pl)}</p>
                  <p className="pnl-percent">{Number(pnlData.gainPercent ?? 0).toFixed(1)}%</p>
                </div>
                <div className="pnl-card"><h3>Realized Gains</h3><p className={`pnl-value ${Number(pnlData.realizedGains) >= 0 ? 'positive' : 'negative'}`}>{fcur(pnlData.realizedGains)}</p></div>
                <div className="pnl-card"><h3>Unrealized Gains</h3><p className={`pnl-value ${Number(pnlData.unrealizedGains) >= 0 ? 'positive' : 'negative'}`}>{fcur(pnlData.unrealizedGains)}</p></div>
                <div className="pnl-card"><h3>Total Invested</h3><p className="pnl-value">{fcur(pnlData.totalInvested)}</p></div>
              </div>
            ) : (
              <p>No P&L data yet — add cards with a cost in <strong>My Cards</strong>.</p>
            )}
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '1rem' }}>
              Unrealized = current value − cost of cards you still hold. Realized = profit on cards marked sold.
            </p>

            {/* By period */}
            <div style={{ marginTop: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
                <h3 style={{ margin: 0 }}>By Period</h3>
                <div style={{ display: 'flex', gap: '0.3rem' }}>
                  {['week', 'month', 'year'].map(g => (
                    <button key={g} onClick={() => loadPeriods(g)}
                      style={{ padding: '0.3rem 0.7rem', borderRadius: 'var(--radius)', border: '1px solid var(--border)', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600, textTransform: 'capitalize', background: pnlGran === g ? 'var(--blue)' : 'var(--card)', color: pnlGran === g ? '#fff' : 'var(--text-muted)' }}>
                      {g}
                    </button>
                  ))}
                </div>
              </div>
              {!pnlPeriods ? <p>Loading…</p>
                : !pnlPeriods.rows || pnlPeriods.rows.length === 0 ? (
                <p style={{ color: 'var(--text-muted)' }}>No dated holdings for this period yet (based on when cards were entered).</p>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '0.35rem 0.5rem' }}>{pnlGran === 'week' ? 'Week' : pnlGran === 'year' ? 'Year' : 'Month'}</th>
                      <th style={{ padding: '0.35rem 0.5rem', textAlign: 'right' }}>Cards</th>
                      <th style={{ padding: '0.35rem 0.5rem', textAlign: 'right' }}>Invested</th>
                      <th style={{ padding: '0.35rem 0.5rem', textAlign: 'right' }}>Current</th>
                      <th style={{ padding: '0.35rem 0.5rem', textAlign: 'right' }}>Unrealized P&L</th>
                      {pnlGran === 'year' && <th style={{ padding: '0.35rem 0.5rem', textAlign: 'right' }}>YoY</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {pnlPeriods.rows.map((row, i) => {
                      const prev = i > 0 ? pnlPeriods.rows[i - 1] : null;
                      const yoy = (pnlGran === 'year' && prev && prev.unrealizedPL !== 0)
                        ? ((row.unrealizedPL - prev.unrealizedPL) / Math.abs(prev.unrealizedPL)) * 100 : null;
                      return (
                        <tr key={row.period} style={{ borderTop: '1px solid var(--border)' }}>
                          <td style={{ padding: '0.35rem 0.5rem', fontWeight: 600 }}>{row.period}</td>
                          <td style={{ padding: '0.35rem 0.5rem', textAlign: 'right' }}>{fnum(row.cards)}</td>
                          <td style={{ padding: '0.35rem 0.5rem', textAlign: 'right' }}>{fcur(row.invested)}</td>
                          <td style={{ padding: '0.35rem 0.5rem', textAlign: 'right' }}>{fcur(row.currentValue)}</td>
                          <td style={{ padding: '0.35rem 0.5rem', textAlign: 'right', color: row.unrealizedPL >= 0 ? 'var(--green)' : 'var(--red)' }}>{(row.unrealizedPL >= 0 ? '+' : '') + fcur(row.unrealizedPL)}</td>
                          {pnlGran === 'year' && <td style={{ padding: '0.35rem 0.5rem', textAlign: 'right', color: 'var(--text-muted)' }}>{yoy == null ? '—' : pct(yoy)}</td>}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                Grouped by when each held card was entered (created date). Year view shows year-over-year change.
              </p>
            </div>
          </div>
        )}

        {activeSection === 'registry' && (
          <div className="portfolio-section">
            <h2>My Set Completion Analysis</h2>
            {loading ? <p>Loading…</p>
              : error ? <p style={{ color: 'var(--red)' }}>{error}</p>
              : registry && registry.length > 0 ? (
              <>
                <p style={{ color: 'var(--text-muted)', marginTop: 0 }}>The sets you're collecting, with completion against the full set checklist where we can match it.</p>
                <div className="registry-matrix-wrap">
                  <table className="registry-matrix">
                    <thead>
                      <tr>
                        <th>Set</th>
                        <th>Sport</th>
                        <th>Completion</th>
                        <th className="rm-num">Graded</th>
                        <th className="rm-num">Value</th>
                        <th className="rm-num"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {registry.map((s, i) => (
                        <tr key={(s.setName || '') + s.year + i}>
                          <td className="rm-set">{[s.year, s.setName].filter(Boolean).join(' ') || '—'}</td>
                          <td>{s.sport || '—'}</td>
                          <td className="rm-completion">
                            {s.setSize ? (
                              <div>
                                <div className="rm-comp-top">
                                  <span>{fnum(s.owned)} / {fnum(s.setSize)}</span>
                                  <span className="rm-pct">{s.completionPct}%</span>
                                </div>
                                <div className="rm-bar"><div style={{ width: `${Math.min(100, s.completionPct)}%`, background: s.completionPct >= 100 ? 'var(--green)' : 'var(--blue)' }} /></div>
                              </div>
                            ) : (
                              <span>{fnum(s.owned)} owned</span>
                            )}
                          </td>
                          <td className="rm-num">{s.graded > 0 ? <>{fnum(s.graded)}{s.avgGrade != null ? ` · GPA ${s.avgGrade.toFixed(1)}` : ''}</> : '—'}</td>
                          <td className="rm-num">{fcur(s.value)}</td>
                          <td className="rm-num"><button className="btn-secondary" onClick={() => onNavigateToTab && onNavigateToTab('setexplorer')}>View</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <p>No sets yet — add cards in <strong>My Cards</strong> and the sets you're building will show up here.</p>
            )}
          </div>
        )}
        {activeSection === 'completion' && <SetCompletion />}
        {activeSection === 'benchmark' && (
          <div className="portfolio-section">
            <h2>Portfolio Benchmarking</h2>
            {!benchmark ? <p>Loading…</p>
              : benchmark.yourChangePct == null ? (
              <p style={{ color: 'var(--text-muted)' }}>Not enough price history yet. Benchmarking needs recorded price snapshots over time — these build up as the scheduled price refresh runs on your mapped cards.</p>
            ) : (
              <div className="benchmark-grid">
                <div className="benchmark-card"><h3>Your Performance</h3><p className="benchmark-value">{pct(benchmark.yourChangePct)}</p><p className="benchmark-label">~30-day change</p></div>
                <div className="benchmark-card"><h3>Market Average</h3><p className="benchmark-value">{benchmark.marketChangePct == null ? '—' : pct(benchmark.marketChangePct)}</p><p className="benchmark-label">~30-day change</p></div>
                <div className="benchmark-card"><h3>Outperformance</h3><p className={`benchmark-value ${Number(benchmark.outperformancePct) >= 0 ? 'positive' : 'negative'}`}>{benchmark.outperformancePct == null ? '—' : pct(benchmark.outperformancePct)}</p><p className="benchmark-label">vs market</p></div>
                <div className="benchmark-card"><h3>Cards with History</h3><p className="benchmark-value">{fnum(benchmark.cardsWithHistory)}</p><p className="benchmark-label">priced over time</p></div>
              </div>
            )}
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '1rem' }}>Based on recorded price snapshots (recent vs ~30 days prior).</p>

            {/* Portfolio composition (always available from your cards) */}
            {benchmark && (benchmark.coverage || benchmark.concentration) && (
              <div className="benchmark-grid" style={{ marginTop: '1rem' }}>
                {benchmark.coverage && (
                  <div className="benchmark-card">
                    <h3>PriceCharting-backed</h3>
                    <p className="benchmark-value">{benchmark.coverage.mappedValuePct == null ? '—' : Math.round(benchmark.coverage.mappedValuePct) + '%'}</p>
                    <p className="benchmark-label">of value ({fnum(benchmark.coverage.mappedCards)}/{fnum(benchmark.coverage.totalCards)} cards mapped)</p>
                  </div>
                )}
                {benchmark.concentration && (
                  <div className="benchmark-card">
                    <h3>Top Sport</h3>
                    <p className="benchmark-value">{benchmark.concentration.topSport || '—'}</p>
                    <p className="benchmark-label">{benchmark.concentration.topSportValuePct == null ? '' : Math.round(benchmark.concentration.topSportValuePct) + '% of value'}</p>
                  </div>
                )}
                {benchmark.concentration && (
                  <div className="benchmark-card">
                    <h3>Diversification</h3>
                    <p className="benchmark-value">{fnum(benchmark.concentration.sportsHeld)}</p>
                    <p className="benchmark-label">sports held</p>
                  </div>
                )}
              </div>
            )}

            {/* By sport: your change vs that sport's market */}
            {benchmark && benchmark.bySport && benchmark.bySport.length > 0 && (
              <div style={{ marginTop: '1.5rem' }}>
                <h3>By Sport (you vs market)</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '0.35rem 0.5rem' }}>Sport</th>
                      <th style={{ padding: '0.35rem 0.5rem', textAlign: 'right' }}>You</th>
                      <th style={{ padding: '0.35rem 0.5rem', textAlign: 'right' }}>Market</th>
                    </tr>
                  </thead>
                  <tbody>
                    {benchmark.bySport.map(s => (
                      <tr key={s.sport} style={{ borderTop: '1px solid var(--border)' }}>
                        <td style={{ padding: '0.35rem 0.5rem', fontWeight: 600 }}>{s.sport}</td>
                        <td style={{ padding: '0.35rem 0.5rem', textAlign: 'right', color: s.yourChangePct >= 0 ? 'var(--green)' : 'var(--red)' }}>{pct(s.yourChangePct)}</td>
                        <td style={{ padding: '0.35rem 0.5rem', textAlign: 'right', color: 'var(--text-muted)' }}>{s.marketChangePct == null ? '—' : pct(s.marketChangePct)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeSection === 'alerts' && (
          <div className="portfolio-section">
            <h2>Investment Alerts</h2>

            {/* Active (armed) alerts — cards you're watching, whether or not they've fired yet */}
            <h3 style={{ margin: '0.25rem 0 0.5rem', fontSize: '1rem' }}>Active alerts</h3>
            {!armed ? <p>Loading…</p>
              : armed.length === 0 ? (
                <p style={{ color: 'var(--text-muted)' }}>No active alerts. Turn on a price-drop alert (🔔) for a card in your <strong>Wishlist</strong> to watch it here.</p>
              ) : (
                <div className="alerts-list">
                  {armed.map(a => {
                    const cur = a.current_price == null ? null : Number(a.current_price);
                    const tgt = a.target_price == null ? null : Number(a.target_price);
                    const met = cur != null && tgt != null && cur <= tgt;
                    return (
                      <div key={a.ID} className={`alert-item ${met ? 'alert-success' : ''}`}>
                        <span className="alert-icon">{met ? '✅' : '🔔'}</span>
                        <div className="alert-content">
                          <h4>{a.Name}</h4>
                          <p>
                            {cur == null ? 'No price yet' : <>Now {fcur(cur)}</>}
                            {tgt != null && <> · target {fcur(tgt)}</>}
                            {' — '}
                            {met ? 'at/below your target' : (tgt == null ? 'set a target price in Wishlist' : 'watching for a drop to target')}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

            {/* Triggered alerts — a price actually dropped to/through target on a refresh */}
            <h3 style={{ margin: '1.25rem 0 0.5rem', fontSize: '1rem' }}>Recent triggers</h3>
            {!alerts ? <p>Loading…</p>
              : alerts.length === 0 ? (
                <p style={{ color: 'var(--text-muted)' }}>No triggers yet — you'll see an entry here when a watched card's price drops to/through its target.</p>
              ) : (
                <div className="alerts-list">
                  {alerts.map(a => (
                    <div key={a.ID} className="alert-item alert-success">
                      <span className="alert-icon">🔔</span>
                      <div className="alert-content">
                        <h4>{a.Name}</h4>
                        <p>Hit your target — now {fcur(a.new_price)}{a.target_price != null && <> (target {fcur(a.target_price)})</>}</p>
                        <p className="alert-time">{a.created_at ? new Date(a.created_at).toLocaleDateString() : ''}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '1rem' }}>
              How it works: alerts use the shared <strong>Wishlist</strong> engine. On each price refresh (the ↻ button in Wishlist, or the nightly server job) each watched card's current price is pulled from SportsCardsPro/PriceCharting and compared to your target. A <strong>trigger</strong> is recorded when the price crosses <em>down</em> to/through the target. A card already at/below target shows as "at/below your target" above but won't re-trigger each run.
            </p>
          </div>
        )}

        {activeSection === 'indexes' && (
          <div className="portfolio-section">
            <h2>Market Indexes</h2>
            {!indexes ? <p>Loading…</p>
              : indexes.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>Indexes build from recorded price history. Once mapped cards have been priced over time, per-sport movement shows here.</p>
            ) : (
              <div className="indexes-grid">
                {indexes.map(ix => {
                  const up = ix.changePct != null && ix.changePct >= 0;
                  return (
                    <div key={ix.sport} className="index-card">
                      <h3>{ix.sport} Index {ix.lowSample && <span title="Thin sample — treat as indicative only" style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--orange, #b8860b)', background: 'rgba(184,134,11,0.12)', borderRadius: 999, padding: '1px 7px', verticalAlign: 'middle' }}>LOW SAMPLE</span>}</h3>
                      <p className="index-value" style={ix.changePct == null ? undefined : { color: up ? 'var(--green, #1e8e4e)' : 'var(--red, #c0392b)' }}>
                        {ix.changePct == null ? (ix.level == null ? '—' : fcur(ix.level)) : `${up ? '▲' : '▼'} ${pct(ix.changePct)}`}
                      </p>
                      <p className="index-change">{ix.changePct == null ? `${fnum(ix.cards)} cards · avg value` : `~30-day · ${fnum(ix.cards)} cards`}</p>
                    </div>
                  );
                })}
              </div>
            )}
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '1rem' }}>Method: average ungraded price of the last ~7 days vs ~30 days prior, per sport, from recorded snapshots. "Avg value" shows until there's enough history for a change %; sports with fewer than 5 priced cards are marked <strong>low sample</strong>.</p>
          </div>
        )}

        {activeSection === 'pricing' && (
          <div className="portfolio-section">
            <h2>Predictive Pricing</h2>
            {!predictions ? <p>Loading…</p>
              : predictions.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>Projections need at least 3 recorded price points on your mapped cards. As price history accumulates, short-horizon projections appear here.</p>
            ) : (
              <div className="pricing-grid">
                {predictions.map(p => {
                  const up = p.projected >= p.current;
                  const movePct = p.current > 0 ? ((p.projected - p.current) / p.current) * 100 : null;
                  const lowConf = p.confidence < 40;
                  return (
                    <div key={p.cardId} className="pricing-card">
                      <h3>{[p.year, p.setName, p.name].filter(Boolean).join(' ')}</h3>
                      <p className="current-price">Current: {fcur(p.current)}</p>
                      <p className="predicted-price" style={{ color: up ? 'var(--green, #1e8e4e)' : 'var(--red, #c0392b)' }}>
                        {up ? '▲' : '▼'} Projected (30d): {fcur(p.projected)}{movePct != null && <span style={{ fontSize: '0.8rem' }}> ({movePct >= 0 ? '+' : ''}{movePct.toFixed(0)}%)</span>}
                      </p>
                      {p.low != null && p.high != null && (
                        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '0.2rem 0' }}>Range: {fcur(p.low)} – {fcur(p.high)}</p>
                      )}
                      <p className="prediction-confidence">
                        Confidence: {p.confidence}% · {p.points} data points
                        {lowConf && <span title="Few data points or a noisy trend — low reliability" style={{ marginLeft: 6, fontSize: '0.65rem', fontWeight: 700, color: 'var(--orange, #b8860b)', background: 'rgba(184,134,11,0.12)', borderRadius: 999, padding: '1px 7px' }}>LOW CONFIDENCE</span>}
                      </p>
                      <button
                        className="btn-list-ebay"
                        onClick={() => setEbayCard({ ID: p.cardId, UngradedPrice: p.current, Name: p.name, Number: '' })}
                      >
                        🛍 List on eBay
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '1rem' }}>Method: least-squares linear trend over each card's recorded snapshots (needs ≥3 points), projected 30 days out; confidence is the fit's R². A projection, not a guarantee — treat <strong>low confidence</strong> items with caution.</p>
          </div>
        )}
      </div>

      {ebayCard && (
        <EbayPushModal
          card={ebayCard}
          owner={owner}
          onClose={() => setEbayCard(null)}
        />
      )}
    </div>
  );
}
