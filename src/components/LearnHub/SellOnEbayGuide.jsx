import { PageHeader } from '../MainLayout'

function goToTab(tab) {
  window.dispatchEvent(new CustomEvent('cs-navigate-tab', { detail: tab }))
}

// eBay fee figures verified June 2026 — verify current rates at ebay.com/sellercenter.
const STEPS = [
  { n: 1, title: 'Prep & identify the card', body: 'Confirm year, set, player, card number, and parallel/variation. Accurate details = accurate comps and better search visibility.', cta: { label: 'Add it to My Cards', tab: 'mycards' } },
  { n: 2, title: 'Price with sold comps', body: 'Check eBay Sold listings and 130point for recent sales of the exact card/grade. Price at or slightly below the recent median for a faster sale.', cta: { label: 'See research tools', section: 'research-tools' } },
  { n: 3, title: 'Photograph it', body: 'Shoot front and back in even, glare-free light on a neutral background. Show corners and any flaws honestly. Good photos directly raise final price.', cta: { label: 'Photo guide', section: 'photo-guide' } },
  { n: 4, title: 'Write the listing', body: 'Title formula: Year + Set + Player + Card# + Parallel + Grade. Fill item specifics (sport, player, grade, etc.) — they power eBay search filters.' },
  { n: 5, title: 'Choose format & price', body: 'Auction for hot/uncertain cards; fixed-price (Buy It Now) with Best Offer for steady items. Factor fees into your floor price (see below).' },
  { n: 6, title: 'Account for fees', body: 'eBay final value fee is ~13.6% + $0.40/order on most categories; trading cards run higher (~14.75% incl. the collectibles surcharge). eBay Store subscribers pay a lower rate (~12.7%). Promoted Listings add an optional ad rate on top.' },
  { n: 7, title: 'Ship safely', body: 'Low value: PWE (plain white envelope) — cheap but uninsured. Mid/high value: BMWT (bubble mailer with tracking) inside a top-loader + team bag; high value: add insurance/signature. Ship within your stated handling time.' },
  { n: 8, title: 'Handle returns & buyers', body: 'Respond fast, be honest in descriptions to avoid "not as described" cases, and keep records of every sale.', cta: { label: 'Taxes & recordkeeping', section: 'taxes' } },
  { n: 9, title: 'List & manage in CardSparky', body: 'Use the eBay Manager to push cards from your collection to eBay and track listings.', cta: { label: 'Open eBay Manager', tab: 'ebay' } },
]

export default function SellOnEbayGuide({ navigateToSection } = {}) {
  return (
    <div>
      <PageHeader title="🛍️ Sell on eBay to Make Money" subtitle="A step-by-step workflow for listing cards profitably." />
      <div style={{ padding: '0.25rem 0 1rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
        ⏱ eBay fee figures verified June 2026. Verify current rates at eBay Seller Center before pricing.
      </div>
      <div className="opp-section">
        <ol style={{ margin: 0, padding: '0.5rem 0', listStyle: 'none' }}>
          {STEPS.map(s => (
            <li key={s.n} style={{ display: 'flex', gap: '0.9rem', padding: '0.9rem 1.5rem', borderBottom: '1px solid var(--border)' }}>
              <span style={{ flexShrink: 0, width: 28, height: 28, borderRadius: '50%', background: 'var(--blue)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>{s.n}</span>
              <div>
                <div style={{ fontWeight: 700 }}>{s.title}</div>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>{s.body}</div>
                {s.cta && (
                  <button
                    onClick={() => s.cta.tab ? goToTab(s.cta.tab) : (navigateToSection && navigateToSection(s.cta.section))}
                    style={{ marginTop: '0.5rem', background: 'none', border: '1px solid var(--blue)', color: 'var(--blue)', borderRadius: 'var(--radius)', padding: '0.3rem 0.7rem', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 }}
                  >
                    {s.cta.label} →
                  </button>
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>
      <div style={{ marginTop: '1.25rem', padding: '1rem 1.25rem', background: 'rgba(3,194,82,0.08)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', fontSize: '0.9rem' }}>
        <strong>Net payout math:</strong> Sale price − (~14.75% collectibles fee + $0.40) − shipping − cost basis = profit. Build this into your floor price so every sale is profitable. Ready to scale? See the <strong>Monetization track</strong>.
      </div>
    </div>
  )
}
