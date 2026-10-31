import { PageHeader } from '../MainLayout'

// External research/price tools. Links open in a new tab. Verify availability/pricing on each site.
const GROUPS = [
  {
    label: 'Sold-price comps (start here)',
    tools: [
      { name: 'eBay Sold Listings', url: 'https://www.ebay.com', cost: 'Free', best: 'The truest real-world price signal — filter to Sold/Completed.', complements: 'Use to set UngradedPrice and validate CardSparky price mappings.' },
      { name: '130point', url: 'https://130point.com', cost: 'Free', best: 'Aggregates eBay + auction sold data including best-offer accepted prices.', complements: 'Cross-check comps before recording a value in My Cards.' },
    ],
  },
  {
    label: 'Market trackers & indexes',
    tools: [
      { name: 'Card Ladder', url: 'https://www.cardladder.com', cost: 'Paid (freemium)', best: 'Historical price charts, indexes, and population-aware tracking.', complements: 'Identify trends; record targets/goals in CardSparky Portfolio.' },
      { name: 'Market Movers (SportsCardInvestor)', url: 'https://www.sportscardinvestor.com', cost: 'Paid', best: 'Daily movers, alerts, and trend analysis for sports cards.', complements: 'Spot momentum, then track holdings in My Cards.' },
    ],
  },
  {
    label: 'Price guides & databases',
    tools: [
      { name: 'PriceCharting / SportsCardPro', url: 'https://www.pricecharting.com', cost: 'Freemium + API', best: 'Broad price database with an API (CardSparky maps to it).', complements: 'Directly powers CardSparky price mapping & refresh.' },
      { name: 'PSA Price Guide', url: 'https://www.psacard.com/priceguide', cost: 'Free', best: 'Graded-card values and population reports by PSA grade.', complements: 'Estimate graded value vs your raw cards.' },
      { name: 'Beckett Price Guide', url: 'https://www.beckett.com', cost: 'Paid', best: 'Long-running price guide, strong on vintage and checklists.', complements: 'Checklist/variation lookups for accurate entry.' },
    ],
  },
  {
    label: 'Auction-house data',
    tools: [
      { name: 'Goldin (sold/auction archive)', url: 'https://goldin.co', cost: 'Free to browse', best: 'Realized prices for premium and high-end cards.', complements: 'Benchmark high-end pieces before listing.' },
      { name: 'Fanatics Collect / PWCC data', url: 'https://www.fanaticscollect.com', cost: 'Free to browse', best: 'Marketplace + auction sold data for mid/high-end.', complements: 'Compare venues for where to sell.' },
    ],
  },
  {
    label: 'TCG & international',
    tools: [
      { name: 'TCGplayer', url: 'https://www.tcgplayer.com', cost: 'Free', best: 'Market prices for Pokémon, Magic, and other TCGs.', complements: 'Value TCG singles in your collection.' },
      { name: 'Cardmarket', url: 'https://www.cardmarket.com', cost: 'Free', best: 'Largest European marketplace and price reference.', complements: 'Gauge EU demand and pricing.' },
    ],
  },
]

export default function ResearchToolsGuide() {
  return (
    <div>
      <PageHeader title="🔍 Research Tools & Sites" subtitle="Where to research prices and trends — and how each pairs with CardSparky." />
      <div style={{ padding: '0.5rem 0 1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
        Tip: start with <strong>sold</strong> comps (eBay Sold, 130point), then confirm trends with a tracker. CardSparky's price mapping pulls from PriceCharting/SportsCardPro so your collection values stay close to market.
      </div>
      {GROUPS.map(g => (
        <div key={g.label} className="opp-section" style={{ marginBottom: '1.25rem' }}>
          <div className="opp-header"><h3>{g.label}</h3></div>
          <div style={{ padding: '0.5rem 1.5rem 1rem' }}>
            {g.tools.map(t => (
              <div key={t.name} style={{ padding: '0.6rem 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <a href={t.url} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 700, color: 'var(--blue)' }}>{t.name} ↗</a>
                  <span className="badge" style={{ fontSize: '0.65rem', background: 'var(--gray-100)', color: 'var(--text-muted)' }}>{t.cost}</span>
                </div>
                <div style={{ fontSize: '0.85rem', marginTop: '0.2rem' }}>{t.best}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>↳ With CardSparky: {t.complements}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
