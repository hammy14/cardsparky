import { useState, useEffect } from 'react';
import { API } from '../config/api';
import '../styles/portfolio.css';

const fcur = n => '$' + Number(n ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fnum = n => Number(n ?? 0).toLocaleString();
const pct = n => (Number(n) >= 0 ? '+' : '') + Number(n ?? 0).toFixed(1) + '%';

export default function PortfolioPage({ onNavigateToTab } = {}) {
  const [activeSection, setActiveSection] = useState('dashboard');
  const [portfolioData, setPortfolioData] = useState(null);
  const [pnlData, setPnlData] = useState(null);
  const [registry, setRegistry] = useState(null);
  const [benchmark, setBenchmark] = useState(null);
  const [indexes, setIndexes] = useState(null);
  const [predictions, setPredictions] = useState(null);
  const [alerts, setAlerts] = useState(null);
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
      getJson('/api/portfolio/benchmark').then(d => active && setBenchmark(d || {}));
      getJson('/api/portfolio/indexes').then(d => active && setIndexes(d || []));
      getJson('/api/portfolio/predictions').then(d => active && setPredictions(d || []));
      getJson('/api/wishlist/notifications').then(d => active && setAlerts(Array.isArray(d) ? d : []));
    })();
    return () => { active = false; controller.abort(); };
  }, []);

  const sections = [
    { key: 'dashboard', label: 'Portfolio Dashboard', icon: '📊' },
    { key: 'pnl', label: 'P&L Analysis', icon: '📈' },
    { key: 'registry', label: 'Set Registry', icon: '📋' },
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
              : portfolioData && portfolioData.totalCards > 0 ? (
              <div className="dashboard-grid">
                <div className="stat-card"><label>Total Cards</label><p className="stat-value">{fnum(portfolioData.totalCards)}</p></div>
                <div className="stat-card"><label>Portfolio Value</label><p className="stat-value">{fcur(portfolioData.totalValue)}</p></div>
                <div className="stat-card"><label>Average Card Value</label><p className="stat-value">{fcur(portfolioData.avgValue)}</p></div>
                <div className="stat-card"><label>Highest Value Card</label><p className="stat-value">{fcur(portfolioData.maxValue)}</p></div>
                <div className="stat-card"><label>Graded Cards</label><p className="stat-value">{fnum(portfolioData.gradedCards)}</p></div>
                <div className="stat-card"><label>Raw Cards</label><p className="stat-value">{fnum(portfolioData.rawCards)}</p></div>
              </div>
            ) : (
              <p>No cards yet — add cards in <strong>My Cards</strong> to see your portfolio here.</p>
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
          </div>
        )}

        {activeSection === 'registry' && (
          <div className="portfolio-section">
            <h2>Set Registry</h2>
            {loading ? <p>Loading…</p>
              : error ? <p style={{ color: 'var(--red)' }}>{error}</p>
              : registry && registry.length > 0 ? (
              <>
                <p style={{ color: 'var(--text-muted)', marginTop: 0 }}>The sets you're collecting, from your own cards.</p>
                <div className="registry-list">
                  {registry.map((s, i) => (
                    <div key={(s.setName || '') + s.year + i} className="registry-card">
                      <h3>{[s.year, s.setName].filter(Boolean).join(' ')}</h3>
                      <p>{s.sport || '—'}</p>
                      <p>Cards owned: <strong>{fnum(s.owned)}</strong>{s.graded > 0 && <> · {fnum(s.graded)} graded</>}</p>
                      <p>Value: <strong>{fcur(s.value)}</strong></p>
                      {s.avgGrade != null && <p>Avg grade (GPA): <strong>{s.avgGrade.toFixed(1)}</strong></p>}
                      <button className="btn-secondary" onClick={() => onNavigateToTab && onNavigateToTab('setexplorer')}>View in Set Explorer</button>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p>No sets yet — add cards in <strong>My Cards</strong> and the sets you're building will show up here.</p>
            )}
          </div>
        )}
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
          </div>
        )}

        {activeSection === 'alerts' && (
          <div className="portfolio-section">
            <h2>Investment Alerts</h2>
            {!alerts ? <p>Loading…</p>
              : alerts.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No alerts yet. Turn on a price-drop alert for a card in your <strong>Wishlist</strong> — alerts fire when it hits your target, and show up here.</p>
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
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '1rem' }}>Alerts are managed in the Wishlist (one shared alert engine).</p>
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
                {indexes.map(ix => (
                  <div key={ix.sport} className="index-card">
                    <h3>{ix.sport} Index</h3>
                    <p className="index-value">{ix.changePct == null ? (ix.level == null ? '—' : fcur(ix.level)) : pct(ix.changePct)}</p>
                    <p className="index-change">{ix.changePct == null ? `${fnum(ix.cards)} cards · avg value` : `~30-day · ${fnum(ix.cards)} cards`}</p>
                  </div>
                ))}
              </div>
            )}
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '1rem' }}>Movement from recorded price snapshots; "avg value" shown until there's enough history for a change %.</p>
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
                {predictions.map(p => (
                  <div key={p.cardId} className="pricing-card">
                    <h3>{[p.year, p.setName, p.name].filter(Boolean).join(' ')}</h3>
                    <p className="current-price">Current: {fcur(p.current)}</p>
                    <p className="predicted-price">Projected (30 days): {fcur(p.projected)}</p>
                    <p className="prediction-confidence">Confidence: {p.confidence}% · {p.points} data points</p>
                  </div>
                ))}
              </div>
            )}
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '1rem' }}>Linear trend from your recorded price history — a projection, not a guarantee.</p>
          </div>
        )}
      </div>
    </div>
  );
}
