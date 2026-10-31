import { useState, useMemo } from 'react'
import { PageHeader } from '../components/MainLayout'

const TRADING_TERMS = [
  {
    id: 'comps',
    term: 'Comps (Comparables)',
    icon: '📊',
    definition: 'Recent sold listings of similar cards used to determine fair market value.',
    details: 'Comps are the most reliable way to value a card. Always check recent sold prices on eBay, not asking prices. Look for cards with the same condition, parallel, and serial number.',
    example: 'Checking 5 recent sales of the same card to determine its current value',
    category: 'Pricing'
  },
  {
    id: 'raw',
    term: 'Raw Card',
    icon: '📄',
    definition: 'An ungraded card that has not been professionally evaluated or slabbed.',
    details: 'Raw cards are typically less expensive than graded versions. They\'re a good option for collectors on a budget or for cards that don\'t justify grading costs.',
    example: 'A card in your collection that you haven\'t sent to a grader',
    category: 'Condition'
  },
  {
    id: 'slabbed',
    term: 'Slabbed Card',
    icon: '🔒',
    definition: 'A professionally graded card sealed in a protective case with a grade visible on the label.',
    details: 'Slabbed cards are authenticated and graded. They command higher prices due to the authentication and protection. The grade significantly impacts value.',
    example: 'A PSA 9 card in a protective slab',
    category: 'Condition'
  },
  {
    id: 'pop-report',
    term: 'Pop Report',
    icon: '📈',
    definition: 'A report showing how many copies of a card have been graded at each grade level by a grading company.',
    details: 'Pop reports help you understand rarity. A card with a low pop count at high grades is rarer and more valuable. PSA and BGS publish pop reports.',
    example: 'Pop report showing only 2 PSA 10s exist of a specific card',
    category: 'Grading'
  },
  {
    id: 'bin',
    term: 'BIN (Buy It Now)',
    icon: '🛒',
    definition: 'A fixed price listing where you can purchase the item immediately without bidding.',
    details: 'BIN prices are set by the seller. You can often negotiate BIN prices by making an offer. BIN is faster than auctions but may be more expensive.',
    example: 'Clicking "Buy It Now" for $50 instead of bidding in an auction',
    category: 'Marketplace'
  },
  {
    id: 'auction',
    term: 'Auction',
    icon: '🔨',
    definition: 'A sale where buyers bid against each other, with the highest bid winning.',
    details: 'Auctions can result in great deals if there\'s low competition, or high prices if there\'s high demand. Auctions typically last 7 days on eBay.',
    example: 'Bidding on a card starting at $10 and winning at $45',
    category: 'Marketplace'
  },
  {
    id: 'consignment',
    term: 'Consignment',
    icon: '🤝',
    definition: 'Selling your cards through a third party who takes a commission on the sale.',
    details: 'Consignment shops or online platforms sell your cards for you. They take a percentage (typically 10-30%) of the sale price. Good for high-value cards.',
    example: 'Sending cards to a consignment shop that sells them and sends you 80% of proceeds',
    category: 'Selling'
  },
  {
    id: 'lot',
    term: 'Lot',
    icon: '📦',
    definition: 'A group of cards sold together as a single item.',
    details: 'Lots can be a good way to sell bulk cards quickly. However, individual cards typically sell for more than cards in a lot.',
    example: 'Selling 100 base cards as a single lot for $20',
    category: 'Selling'
  },
  {
    id: 'surface',
    term: 'Surface',
    icon: '🪞',
    definition: 'The condition of the card\'s front and back surface, including scratches, print spots, and wear.',
    details: 'Surface quality is one of the four main grading criteria. A clean surface is highly desirable and significantly impacts card value.',
    example: 'A card with a pristine surface vs. one with visible scratches',
    category: 'Condition'
  },
  {
    id: 'centering',
    term: 'Centering',
    icon: '⚖️',
    definition: 'How well the image is centered on the card. Perfect centering means equal white borders on all sides.',
    details: 'Off-center cards are worth less. Centering is one of the four main grading criteria. Even slight off-centering can reduce value.',
    example: 'A card with perfect centering vs. one with borders 2mm off on one side',
    category: 'Condition'
  },
  {
    id: 'edges',
    term: 'Edges',
    icon: '✂️',
    definition: 'The condition of the card\'s edges. Clean edges indicate better condition.',
    details: 'Worn, chipped, or discolored edges reduce value. Edges are one of the four main grading criteria. Sharp edges are highly desirable.',
    example: 'Sharp, clean edges vs. worn or chipped edges',
    category: 'Condition'
  },
  {
    id: 'corners',
    term: 'Corners',
    icon: '📐',
    definition: 'The condition of the four corners of the card. Sharp corners indicate better condition.',
    details: 'Rounded or worn corners reduce card value. Corners are one of the four main grading criteria. Sharp corners are essential for high grades.',
    example: 'Sharp corners vs. rounded or worn corners',
    category: 'Condition'
  },
  {
    id: 'offer',
    term: 'Make an Offer',
    icon: '💬',
    definition: 'Submitting a lower price to a seller for a BIN listing.',
    details: 'Many sellers accept offers below their asking price. Making an offer is a good way to negotiate. Sellers can accept, decline, or counter-offer.',
    example: 'Making an offer of $40 on a $50 BIN listing',
    category: 'Marketplace'
  },
  {
    id: 'shipping',
    term: 'Shipping',
    icon: '📦',
    definition: 'The cost and method of delivering the card to the buyer.',
    details: 'Shipping costs vary by method (USPS, UPS, FedEx) and destination. Factor shipping into your total cost when buying. Always use tracked shipping.',
    example: 'USPS First Class Mail for $3 or Priority Mail for $8',
    category: 'Marketplace'
  },
  {
    id: 'feedback',
    term: 'Feedback / Seller Rating',
    icon: '⭐',
    definition: 'Reviews and ratings from previous buyers indicating seller reliability.',
    details: 'Check seller feedback before buying. Look for 98%+ positive feedback. Read recent feedback comments to ensure good service.',
    example: 'A seller with 99.5% positive feedback and 10,000+ sales',
    category: 'Marketplace'
  },
  {
    id: 'authentication',
    term: 'Authentication',
    icon: '✅',
    definition: 'Verification that a card is genuine and not counterfeit.',
    details: 'Professional graders authenticate cards as part of the grading process. Always buy from reputable sellers to ensure authenticity.',
    example: 'PSA authentication confirming a card is genuine',
    category: 'Grading'
  },
  {
    id: 'condition-grade',
    term: 'Condition Grade',
    icon: '🏆',
    definition: 'A numerical rating (1-10) assigned by professional graders indicating card condition.',
    details: 'Grades range from 1 (Poor) to 10 (Gem Mint). Higher grades command significantly higher prices. PSA, BGS, and SGC are major graders.',
    example: 'PSA 9 (Mint) vs. PSA 7 (Near Mint) - the 9 is worth much more',
    category: 'Grading'
  },
  {
    id: 'trimmed',
    term: 'Trimmed Card',
    icon: '✂️',
    definition: 'A card that has been illegally cut down to hide damage or improve centering.',
    details: 'Trimmed cards are fraudulent and worthless. Professional graders can detect trimming. Avoid buying from sellers with trimmed card reports.',
    example: 'A card cut down to hide worn edges',
    category: 'Fraud'
  },
  {
    id: 'altered',
    term: 'Altered Card',
    icon: '🎨',
    definition: 'A card that has been modified or repaired to hide damage or improve appearance.',
    details: 'Alterations include touch-ups, repairs, or modifications. Altered cards are fraudulent. Professional graders can detect most alterations.',
    example: 'A card with touched-up corners or repaired damage',
    category: 'Fraud'
  },
  {
    id: 'counterfeit',
    term: 'Counterfeit Card',
    icon: '❌',
    definition: 'A fake card made to look like an authentic card.',
    details: 'Counterfeits have poor print quality, wrong stock feel, and incorrect fonts. Buy from reputable sellers and check for authentication.',
    example: 'A fake card with blurry printing and wrong colors',
    category: 'Fraud'
  },
  {
    id: 'grading-cost',
    term: 'Grading Cost',
    icon: '💰',
    definition: 'The fee charged by professional graders to evaluate and grade a card.',
    details: 'Grading costs range from $20-$300+ depending on card value and turnaround time. Only grade cards where the value justifies the cost.',
    example: 'PSA charging $50 to grade a card worth $200',
    category: 'Grading'
  }
]

const CATEGORIES = ['All', 'Pricing', 'Condition', 'Marketplace', 'Grading', 'Selling', 'Fraud']

export default function BuySellGlossaryPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [expandedTerm, setExpandedTerm] = useState(null)

  const filteredTerms = useMemo(() => {
    return TRADING_TERMS.filter(term => {
      const matchesSearch = term.term.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           term.definition.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesCategory = selectedCategory === 'All' || term.category === selectedCategory
      return matchesSearch && matchesCategory
    })
  }, [searchTerm, selectedCategory])

  return (
    <div>
      <PageHeader 
        title="💳 Buy/Sell Glossary" 
        subtitle="Learn the terminology for buying and selling trading cards"
      />

      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem 1.5rem' }}>
        {/* Search Bar */}
        <div style={{ marginBottom: '2rem' }}>
          <input
            type="text"
            placeholder="Search trading terms..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              padding: '0.75rem 1rem',
              fontSize: 'var(--text-base)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              background: 'var(--card)',
              color: 'var(--text)',
              marginBottom: '1rem'
            }}
          />
          <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>
            Found {filteredTerms.length} of {TRADING_TERMS.length} terms
          </p>
        </div>

        {/* Category Filter */}
        <div style={{ marginBottom: '2rem' }}>
          <h3 style={{ marginBottom: '0.75rem', color: 'var(--text)' }}>Filter by Category</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: 'var(--radius)',
                  border: selectedCategory === cat ? 'none' : '1px solid var(--border)',
                  background: selectedCategory === cat ? 'var(--brand)' : 'var(--card)',
                  color: selectedCategory === cat ? 'white' : 'var(--text)',
                  cursor: 'pointer',
                  fontSize: 'var(--text-sm)',
                  fontWeight: '500',
                  transition: 'all 0.2s'
                }}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Trading Terms */}
        <div style={{ display: 'grid', gap: '1rem' }}>
          {filteredTerms.length > 0 ? (
            filteredTerms.map(term => (
              <div
                key={term.id}
                onClick={() => setExpandedTerm(expandedTerm === term.id ? null : term.id)}
                style={{
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)',
                  padding: '1.25rem',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  borderLeft: `4px solid var(--brand)`
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.boxShadow = 'var(--shadow)'
                  e.currentTarget.style.transform = 'translateX(4px)'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.boxShadow = 'var(--shadow-sm)'
                  e.currentTarget.style.transform = 'translateX(0)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '1.5rem' }}>{term.icon}</span>
                  <div style={{ flex: 1 }}>
                    <h3 style={{ margin: 0, color: 'var(--text)', fontSize: 'var(--text-md)' }}>
                      {term.term}
                    </h3>
                    <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      {term.category}
                    </span>
                  </div>
                  <span style={{ fontSize: '1.2rem', color: 'var(--text-muted)' }}>
                    {expandedTerm === term.id ? '▼' : '▶'}
                  </span>
                </div>

                <p style={{ margin: '0.5rem 0 0 0', color: 'var(--text)', lineHeight: '1.6' }}>
                  {term.definition}
                </p>

                {expandedTerm === term.id && (
                  <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
                    <div style={{ marginBottom: '0.75rem' }}>
                      <h4 style={{ margin: '0 0 0.25rem 0', color: 'var(--text)', fontSize: 'var(--text-sm)' }}>
                        More Details
                      </h4>
                      <p style={{ margin: 0, color: 'var(--text)', fontSize: 'var(--text-sm)', lineHeight: '1.6' }}>
                        {term.details}
                      </p>
                    </div>
                    <div>
                      <h4 style={{ margin: '0.75rem 0 0.25rem 0', color: 'var(--text)', fontSize: 'var(--text-sm)' }}>
                        Example
                      </h4>
                      <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 'var(--text-sm)', fontStyle: 'italic' }}>
                        {term.example}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ))
          ) : (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
              <p>No terms found matching your search.</p>
            </div>
          )}
        </div>

        {/* Tips */}
        <div style={{ background: 'rgba(27,42,107,0.08)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1.5rem', marginTop: '2rem' }}>
          <h3 style={{ marginBottom: '0.75rem', color: 'var(--text)' }}>💡 Buying & Selling Tips</h3>
          <ul style={{ paddingLeft: '1.25rem', color: 'var(--text)', lineHeight: '1.8', margin: 0 }}>
            <li><strong>Always check comps</strong> before buying or selling to ensure fair pricing</li>
            <li><strong>Verify seller feedback</strong> - look for 98%+ positive ratings</li>
            <li><strong>Use tracked shipping</strong> - always protect your investment</li>
            <li><strong>Inspect condition carefully</strong> - centering, corners, edges, and surface matter</li>
            <li><strong>Beware of fakes</strong> - buy from reputable sellers and check for authentication</li>
            <li><strong>Factor in all costs</strong> - shipping, fees, and grading when calculating profit</li>
          </ul>
        </div>

        {/* Print Button */}
        <div style={{ textAlign: 'center', marginTop: '2rem' }}>
          <button
            onClick={() => window.print()}
            style={{
              padding: '0.75rem 1.5rem',
              background: 'var(--brand)',
              color: 'white',
              border: 'none',
              borderRadius: 'var(--radius)',
              cursor: 'pointer',
              fontSize: 'var(--text-base)',
              fontWeight: '600'
            }}
          >
            🖨️ Print Glossary
          </button>
        </div>
      </div>
    </div>
  )
}
