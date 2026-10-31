import { PageHeader } from '../MainLayout'

const STAGES = [
  {
    icon: '🌱', title: 'Stage 1 — Side Hustle', tag: '$0–$500/mo',
    points: [
      'Flip cards you already know; reinvest profits instead of withdrawing.',
      'Source locally and online: retail, shows, eBay underpriced listings.',
      'Track every buy/sell in CardSparky to learn your real ROI.',
      'Keep capital small ($200–$1,000) while you learn the market.',
    ],
  },
  {
    icon: '📈', title: 'Stage 2 — Part-Time Business', tag: '$500–$3,000/mo',
    points: [
      'Specialize in a niche where you have an edge (player, set, sport, era).',
      'Build inventory turnover discipline — avoid dead stock.',
      'Add consignment/grading to capture more margin on the right cards.',
      'Separate business funds; start real recordkeeping for taxes.',
    ],
  },
  {
    icon: '🚀', title: 'Stage 3 — Full-Time', tag: '$3,000+/mo',
    points: [
      'Scale sourcing (shows, group breaks, bulk deals, direct relationships).',
      'Diversify sales channels (eBay, Whatnot live, consignment) to manage risk.',
      'Manage cash flow and inventory like a business; reinvest deliberately.',
      'Treat taxes, insurance, and bookkeeping as core operations.',
    ],
  },
]

const RISKS = [
  'The market is cyclical — cards can drop sharply; never risk money you need.',
  'Liquidity varies; high-end cards can take time to sell at full value.',
  'Fees, shipping, and grading erode margins — always do the full math.',
  'Income is variable, not guaranteed; build a buffer before going full-time.',
]

export default function MonetizationTrack({ navigateToSection } = {}) {
  const related = [
    ['flipping-hub', 'Flipping Hub'],
    ['roi-calculator', 'ROI Calculator'],
    ['timing-guide', 'Timing the Market'],
    ['where-to-sell', 'Where to Sell'],
    ['sell-on-ebay', 'Sell on eBay'],
    ['taxes', 'Taxes & Recordkeeping'],
    ['profit-case-studies', 'Profit Case Studies'],
  ]
  return (
    <div>
      <PageHeader title="💵 Monetization: Side-Hustle → Full-Time" subtitle="A realistic progression from extra cash to a real card business." />
      {STAGES.map(s => (
        <div key={s.title} className="opp-section" style={{ marginBottom: '1rem' }}>
          <div className="opp-header">
            <h3>{s.icon} {s.title}</h3>
            <span className="badge" style={{ background: 'rgba(3,194,82,0.15)', color: 'var(--green)' }}>{s.tag}</span>
          </div>
          <ul style={{ margin: 0, padding: '0.75rem 1.5rem 1rem 2.5rem' }}>
            {s.points.map((p, i) => <li key={i} style={{ marginBottom: '0.3rem' }}>{p}</li>)}
          </ul>
        </div>
      ))}

      <div className="opp-section" style={{ marginBottom: '1rem' }}>
        <div className="opp-header"><h3>⚠️ Realistic expectations & risks</h3></div>
        <ul style={{ margin: 0, padding: '0.75rem 1.5rem 1rem 2.5rem' }}>
          {RISKS.map((r, i) => <li key={i} style={{ marginBottom: '0.3rem', color: 'var(--text-muted)' }}>{r}</li>)}
        </ul>
      </div>

      <div className="opp-section">
        <div className="opp-header"><h3>📚 Build your skills</h3></div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', padding: '1rem 1.5rem' }}>
          {related.map(([key, label]) => (
            <button key={key} onClick={() => navigateToSection && navigateToSection(key)}
              style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.5rem 0.75rem', cursor: 'pointer', fontSize: '0.85rem', color: 'var(--text)' }}>
              {label} →
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
