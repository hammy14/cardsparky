import { PageHeader } from '../MainLayout'

function goToTab(tab) {
  window.dispatchEvent(new CustomEvent('cs-navigate-tab', { detail: tab }))
}

const STEPS = [
  { n: 1, title: 'Add your cards', body: 'Go to My Cards → Add Cards. Use the quantity stepper to create multiple rows of the same card, and reused fields (Sport, Year, Set, Name) carry over for fast entry. Bulk mode and CSV template are available for big imports.', tab: 'mycards' },
  { n: 2, title: 'Map prices', body: 'Open Individual Cards and use the price lookup to link each card to SportsCardPro/PriceCharting. Mapped cards show a ✓ and can be auto-refreshed.', tab: 'mycards' },
  { n: 3, title: 'Refresh values', body: 'Use Bulk Refresh to pull the latest prices for all mapped cards in a sport, so your collection value stays close to market.', tab: 'mycards' },
  { n: 4, title: 'Monitor with summaries', body: 'All Card Summary (by sport), Purchase Name, and Player Summary show totals, value, cost, and profit/loss. The Collection Insights panel gives a health score and your top value cards.', tab: 'mycards' },
  { n: 5, title: 'Analyze & track over time', body: 'Use the Portfolio and Analysis tabs to watch value and performance, and save filtered views in Individual Cards for quick repeat checks.', tab: 'portfolio' },
]

const HEALTH = [
  'Price mapped % — how much of your collection is linked to a price source.',
  'Has value % — cards with a non-zero value.',
  'Has cost % — cards with a recorded cost basis (needed for true P/L).',
]

export default function TrackWithCardSparky() {
  return (
    <div>
      <PageHeader title="📊 Track & Monitor Your Cards with CardSparky" subtitle="Turn your collection into a tracked, valued portfolio." />

      <div className="opp-section" style={{ marginBottom: '1rem' }}>
        <div className="opp-header"><h3>⏱ First 15 minutes — quick start</h3></div>
        <ol style={{ margin: 0, padding: '0.75rem 1.5rem 1rem 2.5rem' }}>
          <li>Add 5–10 of your best cards in My Cards.</li>
          <li>Map their prices via the price lookup.</li>
          <li>Run a Bulk Refresh for that sport.</li>
          <li>Open All Card Summary and check your total value and P/L.</li>
          <li>Review the Collection Insights health score and fix any "needs price" cards.</li>
        </ol>
      </div>

      <div className="opp-section" style={{ marginBottom: '1rem' }}>
        <ol style={{ margin: 0, padding: '0.5rem 0', listStyle: 'none' }}>
          {STEPS.map(s => (
            <li key={s.n} style={{ display: 'flex', gap: '0.9rem', padding: '0.9rem 1.5rem', borderBottom: '1px solid var(--border)' }}>
              <span style={{ flexShrink: 0, width: 28, height: 28, borderRadius: '50%', background: 'var(--blue)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>{s.n}</span>
              <div>
                <div style={{ fontWeight: 700 }}>{s.title}</div>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>{s.body}</div>
                <button onClick={() => goToTab(s.tab)} style={{ marginTop: '0.5rem', background: 'none', border: '1px solid var(--blue)', color: 'var(--blue)', borderRadius: 'var(--radius)', padding: '0.3rem 0.7rem', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 }}>
                  Open {s.tab === 'mycards' ? 'My Cards' : 'Portfolio'} →
                </button>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="opp-section">
        <div className="opp-header"><h3>💡 What the health score means</h3></div>
        <ul style={{ margin: 0, padding: '0.75rem 1.5rem 1rem 2.5rem' }}>
          {HEALTH.map((h, i) => <li key={i} style={{ marginBottom: '0.3rem' }}>{h}</li>)}
        </ul>
        <div style={{ padding: '0 1.5rem 1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          A higher health score means more of your collection is mapped, valued, and cost-tracked — which makes your totals and profit/loss accurate.
        </div>
      </div>
    </div>
  )
}
