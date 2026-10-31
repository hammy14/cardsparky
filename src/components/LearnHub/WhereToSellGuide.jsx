import { PageHeader } from '../MainLayout'
import { Callout } from './ui'
import ComparisonTable from './ComparisonTable'

const COLUMNS = [
  { key: 'name', label: 'Platform', minWidth: 130, sortable: true },
  { key: 'fee', label: 'Seller Fees', minWidth: 220 },
  { key: 'audience', label: 'Audience', minWidth: 150 },
  { key: 'bestFor', label: 'Best For', minWidth: 220 },
]

// Fees/figures last verified June 2026 from public fee pages/calculators.
// Fees change often — always verify current rates on the platform before selling.
const PLATFORMS = [
  { name: 'eBay', fee: '~13.6% + $0.40/order (collectibles ~14.75% incl. surcharge); Store plan lower', payout: '~2 days after delivery', audience: 'Largest general marketplace', bestFor: 'Almost anything raw or graded; best price discovery', pros: ['Huge buyer base', 'Sold-comp data', 'Auctions or fixed price'], cons: ['Higher fees on collectibles', 'Returns/dispute overhead'] },
  { name: 'Whatnot', fee: '~8% commission + 2.9% + $0.30 processing (0% over $1,500 promo)', payout: 'Fast (after delivery confirm)', audience: 'Live-auction collectors', bestFor: 'Live breaks, volume selling, building an audience', pros: ['Engaged live buyers', 'Great for volume', 'Lower fee than eBay collectibles'], cons: ['Requires live streaming', 'Time-intensive'] },
  { name: 'Fanatics Collect', fee: '~6% seller fee (Buy Now, "Great Price" tiers); auctions vary', payout: 'Per platform schedule', audience: 'Premium / Fanatics ecosystem', bestFor: 'Mid-to-high-end singles, vault selling', pros: ['Strong brand & reach', 'Vault integration', 'Competitive fees'], cons: ['Newer marketplace', 'Best for higher-end'] },
  { name: 'Goldin', fee: 'Consignment seller fee varies (often 0–10%+ buyer premium model)', payout: 'After auction settles', audience: 'High-end collectors/investors', bestFor: 'Premium & vintage cards ($500+)', pros: ['Top-tier high-end reach', 'Marketing & authentication'], cons: ['Not for low-value cards', 'Longer timelines'] },
  { name: 'Heritage Auctions', fee: 'Consignment + buyer premium model', payout: 'After auction settles', audience: 'Collectors / auction buyers', bestFor: 'Vintage, rare, high-end pieces', pros: ['Established auction house', 'Strong vintage market'], cons: ['Slow', 'High-end focus'] },
  { name: 'COMC', fee: 'Consignment + processing per card', payout: 'On sale; cash-out fee to withdraw', audience: 'Buyers seeking volume/singles', bestFor: 'Bulk singles, set building, hands-off selling', pros: ['Fully hands-off', 'Good for bulk'], cons: ['Slower sales', 'Processing/cash-out fees'] },
  { name: 'MySlabs', fee: 'Low flat/percentage; direct buyer-seller', payout: 'Direct (PayPal/etc.)', audience: 'Graded-card collectors', bestFor: 'Graded singles, lower fees than eBay', pros: ['Low fees', 'Collector community'], cons: ['Smaller audience', 'More manual'] },
  { name: 'Mercari', fee: '~10% + payment/processing', payout: 'After delivery', audience: 'General resale', bestFor: 'Lower-value cards, casual selling', pros: ['Simple', 'Decent reach'], cons: ['Not card-specialized', 'Lower ceiling'] },
  { name: 'StockX', fee: 'Transaction + payment fee (tiered)', payout: 'After verification', audience: 'Sealed / modern', bestFor: 'Sealed product, standardized items', pros: ['Anonymous, standardized', 'Authentication'], cons: ['Limited to catalog items', 'Not for raw singles'] },
  { name: 'Alt', fee: 'Marketplace + vault fees', payout: 'Instant via vault sales', audience: 'Investors', bestFor: 'High-end vaulted cards, instant liquidity', pros: ['Vault + instant sell', 'Investor tools'], cons: ['High-end focus', 'Fees on vaulting'] },
  { name: 'TCGplayer', fee: '~Commission + payment fee', payout: 'On schedule', audience: 'TCG (Pokémon/Magic/etc.)', bestFor: 'Trading card games, not sports', pros: ['Best for TCG singles', 'Pro seller tools'], cons: ['TCG only'] },
  { name: 'Cardmarket', fee: 'Commission (EU)', payout: 'On schedule', audience: 'European collectors', bestFor: 'Selling into the EU market', pros: ['Largest EU marketplace'], cons: ['EU-focused', 'Shipping/customs'] },
]

export default function WhereToSellGuide() {
  return (
    <div>
      <PageHeader title="🛒 Where to Sell Your Cards" subtitle="Compare the top platforms by fees, audience, and best use." />
      <Callout type="warning" title="Fees change often">
        Figures verified June 2026 from public fee pages/calculators. Always verify current rates on each platform before selling. Sources: eBay Seller Center, Whatnot Help Center, Fanatics Collect Help Center.
      </Callout>

      <div className="opp-section">
        <ComparisonTable columns={COLUMNS} rows={PLATFORMS} titleKey="name" />
      </div>

      <div style={{ marginTop: '1.25rem', padding: '1rem 1.25rem', background: 'rgba(2,113,235,0.06)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', fontSize: '0.9rem' }}>
        <strong>How to choose:</strong> Use <em>eBay</em> for best price discovery on most cards; <em>Whatnot</em> for volume and live selling; <em>Fanatics Collect / Goldin / Heritage</em> for premium and vintage; <em>COMC</em> for hands-off bulk singles; <em>MySlabs</em> for low-fee graded sales. See the <strong>Sell-on-eBay guide</strong> and the <strong>Monetization track</strong> for step-by-step workflows.
      </div>
    </div>
  )
}
