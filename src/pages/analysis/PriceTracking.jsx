/**
 * Price Tracking (Analysis) — task #2454.
 *
 * Replaces the old "Coming Soon" placeholder. Shows the cards in your collection
 * that have accrued price history (>=2 points) and charts a selected card's
 * ungraded value over time, from card_price_history (owner-scoped). Distinct
 * from Portfolio: this is per-card value-over-time tracking, not aggregate P&L.
 */
import { useState, useEffect, useCallback } from 'react';
import { API } from '../../config/api';
import { SkeletonTable } from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';

const fcur = n => '$' + Number(n ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fdate = d => new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: '2-digit' });

function LineChart({ points }) {
  if (!points || points.length < 2) return <div className="opp-empty">Not enough history to chart yet.</div>;
  const W = 640, H = 200, PAD = 36;
  const prices = points.map(p => p.price);
  const min = Math.min(...prices), max = Math.max(...prices);
  const range = max - min || 1;
  const x = i => PAD + (i / (points.length - 1)) * (W - PAD * 2);
  const y = v => H - PAD - ((v - min) / range) * (H - PAD * 2);
  const last = prices[prices.length - 1], first = prices[0];
  const up = last >= first;
  const color = up ? 'var(--green)' : 'var(--red)';
  const path = points.map((p, i) => `${x(i)},${y(p.price)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ maxWidth: W, display: 'block' }} role="img" aria-label="Price over time">
      {/* y gridlines */}
      {[0, 0.5, 1].map(f => {
        const gy = H - PAD - f * (H - PAD * 2);
        const val = min + f * range;
        return (
          <g key={f}>
            <line x1={PAD} y1={gy} x2={W - PAD} y2={gy} stroke="var(--border)" strokeWidth="1" />
            <text x={4} y={gy + 4} fontSize="10" fill="var(--text-muted)">{fcur(val)}</text>
          </g>
        );
      })}
      <polyline points={path} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
      {points.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.price)} r="2.5" fill={color} />)}
      {/* x labels: first & last */}
      <text x={PAD} y={H - 8} fontSize="10" fill="var(--text-muted)">{fdate(points[0].recorded_at)}</text>
      <text x={W - PAD} y={H - 8} fontSize="10" fill="var(--text-muted)" textAnchor="end">{fdate(points[points.length - 1].recorded_at)}</text>
    </svg>
  );
}

export default function PriceTracking() {
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);
  const [series, setSeries] = useState(null);
  const [seriesLoading, setSeriesLoading] = useState(false);

  const load = useCallback(() => {
    setLoading(true); setError(null);
    fetch(`${API.MYCARDS}/price-tracked`)
      .then(r => r.json())
      .then(d => { if (d.error) throw new Error(d.error); setCards(d.cards || []); })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  function openCard(card) {
    setSelected(card); setSeries(null); setSeriesLoading(true);
    fetch(`${API.MYCARDS}/price-tracking/${card.cardId}`)
      .then(r => r.json())
      .then(d => { if (d.error) throw new Error(d.error); setSeries(d.points || []); })
      .catch(e => { setError(e.message); })
      .finally(() => setSeriesLoading(false));
  }

  if (error) return <div className="opp-error">⚠️ {error}</div>;

  return (
    <div>
      {selected && (
        <div className="opp-section" style={{ marginBottom: 'var(--sp-6)', padding: 'var(--sp-6)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--sp-4)', gap: '1rem', flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontWeight: 700 }}>{[selected.year, selected.set, selected.name, selected.number && `#${selected.number}`].filter(Boolean).join(' ')}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {fcur(selected.firstPrice)} → {fcur(selected.lastPrice)}{' '}
                <span style={{ color: selected.changePct >= 0 ? 'var(--green)' : 'var(--red)', fontWeight: 600 }}>
                  ({selected.changePct >= 0 ? '+' : ''}{selected.changePct}%)
                </span> · {selected.points} points
              </div>
            </div>
            <button className="btn-cancel" onClick={() => { setSelected(null); setSeries(null); }}>← Back to list</button>
          </div>
          {seriesLoading ? <div className="opp-loading">⏳ Loading…</div> : <LineChart points={series} />}
        </div>
      )}

      {!selected && (
        <div className="opp-section">
          <div className="opp-header">
            <h3>📈 Price Tracking</h3>
            <span className="record-count">{cards.length} tracked</span>
          </div>
          <div className="opp-table-wrap" style={{ maxHeight: '65vh' }}>
            {loading ? <SkeletonTable rows={8} cols={4} />
              : cards.length === 0 ? (
                <EmptyState icon="📈" title="No price history yet"
                  message="As your cards' prices refresh over time, their value history will appear here to chart. Add cards and refresh prices in My Cards to start tracking." />
              ) : (
                <table className="opp-table">
                  <thead className="sticky-header">
                    <tr>
                      <th style={{ minWidth: 220 }}>Card</th>
                      <th style={{ textAlign: 'right' }}>Latest</th>
                      <th style={{ textAlign: 'right' }}>Change</th>
                      <th style={{ textAlign: 'right' }}>Points</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cards.map(c => (
                      <tr key={c.cardId} className="opp-row-clickable" onClick={() => openCard(c)}>
                        <td style={{ fontWeight: 500 }}>
                          {[c.year, c.set, c.name, c.number && `#${c.number}`].filter(Boolean).join(' ')}
                        </td>
                        <td style={{ textAlign: 'right' }}>{fcur(c.lastPrice)}</td>
                        <td style={{ textAlign: 'right', color: c.changePct >= 0 ? 'var(--green)' : 'var(--red)', fontWeight: 600 }}>
                          {c.changePct >= 0 ? '+' : ''}{c.changePct}%
                        </td>
                        <td style={{ textAlign: 'right' }}>{c.points}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
          </div>
        </div>
      )}
    </div>
  );
}
