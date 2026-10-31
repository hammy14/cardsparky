import { useState } from 'react';
import './MarketplaceGuidePage.css';

export default function MarketplaceGuidePage() {
  const [expandedPlatform, setExpandedPlatform] = useState('ebay');

  const platforms = {
    ebay: {
      name: 'eBay',
      icon: '🌐',
      description: 'Largest online marketplace for cards',
      established: '1998',
      pros: [
        'Largest selection of cards',
        'Competitive pricing',
        'Buyer protection',
        'Auction and fixed-price options',
        'Global reach',
        'Established reputation'
      ],
      cons: [
        'Seller fees (12.9% + $0.30)',
        'Shipping costs can be high',
        'Counterfeit risk',
        'Slow shipping from some sellers',
        'Requires account setup'
      ],
      fees: '12.9% + $0.30 per transaction',
      shipping: 'Varies by seller',
      trust: 'High - Buyer protection',
      bestFor: 'Most card purchases, auctions, bulk buying',
      tips: [
        'Check seller feedback (99%+ required)',
        'Use "Sold" listings to check comps',
        'Watch for auctions ending soon',
        'Buy from established sellers',
        'Use tracked shipping'
      ]
    },
    cardShows: {
      name: 'Card Shows',
      icon: '🏪',
      description: 'In-person card trading events',
      established: 'Ongoing',
      pros: [
        'See cards in person',
        'Negotiate prices',
        'No shipping costs',
        'Immediate gratification',
        'Meet other collectors',
        'Find rare items'
      ],
      cons: [
        'Limited selection at each show',
        'Travel costs',
        'Time commitment',
        'Counterfeit risk',
        'No buyer protection',
        'Prices can be high'
      ],
      fees: 'Admission fee ($5-20)',
      shipping: 'None - take home',
      trust: 'Medium - Depends on dealer',
      bestFor: 'Finding deals, networking, bulk purchases',
      tips: [
        'Inspect cards carefully',
        'Bring magnifying glass',
        'Compare prices across dealers',
        'Negotiate respectfully',
        'Bring cash for better deals'
      ]
    },
    lcs: {
      name: 'Local Card Shops (LCS)',
      icon: '🏬',
      description: 'Independent card shops in your area',
      established: 'Varies',
      pros: [
        'Personal service',
        'Expert advice',
        'See cards in person',
        'Build relationships',
        'Support local business',
        'Immediate purchases'
      ],
      cons: [
        'Limited selection',
        'Higher prices',
        'Inconsistent quality',
        'Limited hours',
        'No online presence',
        'Varies by location'
      ],
      fees: 'None - retail prices',
      shipping: 'None - take home',
      trust: 'High - Reputation-based',
      bestFor: 'Advice, specific cards, building relationships',
      tips: [
        'Build relationships with owners',
        'Ask for recommendations',
        'Ask about bulk discounts',
        'Check their grading standards',
        'Ask about trade-ins'
      ]
    },
    tcgPlayer: {
      name: 'TCGPlayer',
      icon: '🎮',
      description: 'Marketplace for trading card games',
      established: '1998',
      pros: [
        'Huge selection',
        'Competitive pricing',
        'Seller ratings',
        'Bulk buying options',
        'Price tracking',
        'Buyer protection'
      ],
      cons: [
        'Primarily TCG focused',
        'Sports cards limited',
        'Seller fees',
        'Shipping costs',
        'Account required'
      ],
      fees: '8-12% depending on seller',
      shipping: 'Varies by seller',
      trust: 'High - Buyer protection',
      bestFor: 'Trading card games, some sports cards',
      tips: [
        'Filter by condition',
        'Check seller ratings',
        'Use price tracking',
        'Buy from verified sellers',
        'Watch for sales'
      ]
    },
    comc: {
      name: 'COMC (Collectors Outlet)',
      icon: '📦',
      description: 'Consignment marketplace for cards',
      established: '2000',
      pros: [
        'Huge inventory',
        'Consignment model',
        'Grading services',
        'Shipping worldwide',
        'Buyer protection',
        'Vintage card specialist'
      ],
      cons: [
        'Seller fees (10%)',
        'Slower shipping',
        'Account required',
        'Consignment delays',
        'Higher prices'
      ],
      fees: '10% seller fee',
      shipping: 'Flat rate or calculated',
      trust: 'High - Established reputation',
      bestFor: 'Vintage cards, consignment, international',
      tips: [
        'Use their grading service',
        'Check condition carefully',
        'Watch for sales',
        'Use their shipping',
        'Check seller history'
      ]
    },
    facebook: {
      name: 'Facebook Groups',
      icon: '👥',
      description: 'Community-based buying and selling',
      established: 'Ongoing',
      pros: [
        'Direct from collectors',
        'Often lower prices',
        'Community feedback',
        'Negotiate directly',
        'No platform fees',
        'Build relationships'
      ],
      cons: [
        'No buyer protection',
        'Scam risk',
        'Slower transactions',
        'Inconsistent quality',
        'Requires vetting',
        'Payment methods vary'
      ],
      fees: 'None',
      shipping: 'Varies by seller',
      trust: 'Low - Depends on seller',
      bestFor: 'Local deals, community buying, negotiating',
      tips: [
        'Check seller feedback',
        'Use PayPal Goods & Services',
        'Ask for references',
        'Meet in public for local sales',
        'Verify authenticity'
      ]
    }
  };

  const comparisonMetrics = [
    { metric: 'Selection', ebay: '⭐⭐⭐⭐⭐', cardShows: '⭐⭐⭐', lcs: '⭐⭐', tcgPlayer: '⭐⭐⭐⭐', comc: '⭐⭐⭐⭐⭐', facebook: '⭐⭐⭐' },
    { metric: 'Pricing', ebay: '⭐⭐⭐⭐', cardShows: '⭐⭐⭐', lcs: '⭐⭐', tcgPlayer: '⭐⭐⭐⭐', comc: '⭐⭐⭐', facebook: '⭐⭐⭐⭐' },
    { metric: 'Buyer Protection', ebay: '⭐⭐⭐⭐⭐', cardShows: '⭐', lcs: '⭐⭐', tcgPlayer: '⭐⭐⭐⭐', comc: '⭐⭐⭐⭐', facebook: '⭐' },
    { metric: 'Shipping Speed', ebay: '⭐⭐⭐', cardShows: '⭐⭐⭐⭐⭐', lcs: '⭐⭐⭐⭐⭐', tcgPlayer: '⭐⭐⭐', comc: '⭐⭐', facebook: '⭐⭐⭐' },
    { metric: 'Convenience', ebay: '⭐⭐⭐⭐', cardShows: '⭐⭐', lcs: '⭐⭐⭐', tcgPlayer: '⭐⭐⭐⭐', comc: '⭐⭐⭐', facebook: '⭐⭐⭐' },
    { metric: 'Fees', ebay: '⭐⭐', cardShows: '⭐⭐⭐', lcs: '⭐⭐⭐⭐⭐', tcgPlayer: '⭐⭐⭐', comc: '⭐⭐', facebook: '⭐⭐⭐⭐⭐' }
  ];

  const safetyGuidelines = [
    {
      platform: 'eBay',
      guidelines: [
        'Always use tracked shipping',
        'Take photos of cards before shipping',
        'Use PayPal or eBay payment',
        'Check seller feedback',
        'Report suspicious activity'
      ]
    },
    {
      platform: 'Card Shows',
      guidelines: [
        'Inspect cards carefully',
        'Bring magnifying glass',
        'Ask about return policy',
        'Verify authenticity',
        'Get receipt'
      ]
    },
    {
      platform: 'LCS',
      guidelines: [
        'Build relationship with owner',
        'Ask about guarantees',
        'Get receipt',
        'Ask about return policy',
        'Verify authenticity'
      ]
    },
    {
      platform: 'Facebook Groups',
      guidelines: [
        'Use PayPal Goods & Services',
        'Meet in public for local sales',
        'Check seller feedback',
        'Ask for references',
        'Verify authenticity'
      ]
    }
  ];

  const bestForScenarios = [
    { scenario: 'Buying specific card', best: 'eBay', reason: 'Largest selection and price competition' },
    { scenario: 'Finding deals', best: 'Facebook Groups', reason: 'Direct from collectors, often lower prices' },
    { scenario: 'Vintage cards', best: 'COMC', reason: 'Specialty in vintage, large inventory' },
    { scenario: 'Local purchases', best: 'Card Shows/LCS', reason: 'See in person, no shipping' },
    { scenario: 'Bulk buying', best: 'eBay', reason: 'Large lots available' },
    { scenario: 'Trading cards', best: 'TCGPlayer', reason: 'Specialized marketplace' },
    { scenario: 'Negotiating', best: 'Card Shows', reason: 'Direct negotiation possible' },
    { scenario: 'Buyer protection', best: 'eBay', reason: 'Strongest buyer protection' }
  ];

  return (
    <div className="marketplace-guide">
      <div className="guide-header">
        <h1>Marketplace Guide</h1>
        <p>Learn where to buy cards and how to choose the right marketplace for your needs</p>
      </div>

      <div className="platforms-overview">
        <h2>Where to Buy Cards</h2>
        <p>There are many places to buy trading cards. Here's a comprehensive guide to each marketplace:</p>

        <div className="platforms-grid">
          {Object.entries(platforms).map(([key, platform]) => (
            <button
              key={key}
              className={`platform-card ${expandedPlatform === key ? 'expanded' : ''}`}
              onClick={() => setExpandedPlatform(expandedPlatform === key ? null : key)}
            >
              <div className="platform-header">
                <span className="platform-icon">{platform.icon}</span>
                <h3>{platform.name}</h3>
              </div>
              <p className="platform-description">{platform.description}</p>
              <div className="platform-meta">
                <span className="established">Est. {platform.established}</span>
                <span className="fees">{platform.fees}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {expandedPlatform && platforms[expandedPlatform] && (
        <div className="platform-details">
          <div className="details-header">
            <h2>{platforms[expandedPlatform].name}</h2>
            <p>{platforms[expandedPlatform].description}</p>
          </div>

          <div className="details-grid">
            <div className="details-section">
              <h3>✅ Pros</h3>
              <ul>
                {platforms[expandedPlatform].pros.map((pro, idx) => (
                  <li key={idx}>{pro}</li>
                ))}
              </ul>
            </div>

            <div className="details-section">
              <h3>⚠️ Cons</h3>
              <ul>
                {platforms[expandedPlatform].cons.map((con, idx) => (
                  <li key={idx}>{con}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="details-info">
            <div className="info-item">
              <strong>Fees:</strong> {platforms[expandedPlatform].fees}
            </div>
            <div className="info-item">
              <strong>Shipping:</strong> {platforms[expandedPlatform].shipping}
            </div>
            <div className="info-item">
              <strong>Buyer Trust:</strong> {platforms[expandedPlatform].trust}
            </div>
            <div className="info-item">
              <strong>Best For:</strong> {platforms[expandedPlatform].bestFor}
            </div>
          </div>

          <div className="tips-section">
            <h3>💡 Tips for {platforms[expandedPlatform].name}</h3>
            <ul className="tips-list">
              {platforms[expandedPlatform].tips.map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <div className="comparison-section">
        <h2>Platform Comparison</h2>
        <p>How do the major platforms compare across key metrics?</p>

        <div className="comparison-table-container">
          <table className="comparison-table">
            <thead>
              <tr>
                <th>Metric</th>
                <th>eBay</th>
                <th>Card Shows</th>
                <th>LCS</th>
                <th>TCGPlayer</th>
                <th>COMC</th>
                <th>Facebook</th>
              </tr>
            </thead>
            <tbody>
              {comparisonMetrics.map((row, idx) => (
                <tr key={idx}>
                  <td className="metric-name"><strong>{row.metric}</strong></td>
                  <td>{row.ebay}</td>
                  <td>{row.cardShows}</td>
                  <td>{row.lcs}</td>
                  <td>{row.tcgPlayer}</td>
                  <td>{row.comc}</td>
                  <td>{row.facebook}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="best-for-section">
        <h2>Best Marketplace for Your Needs</h2>
        <div className="best-for-grid">
          {bestForScenarios.map((item, idx) => (
            <div key={idx} className="best-for-card">
              <div className="scenario">{item.scenario}</div>
              <div className="best-platform">{item.best}</div>
              <div className="reason">{item.reason}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="safety-section">
        <h2>Safety Guidelines by Platform</h2>
        <div className="safety-grid">
          {safetyGuidelines.map((item, idx) => (
            <div key={idx} className="safety-card">
              <h3>{item.platform}</h3>
              <ul>
                {item.guidelines.map((guideline, i) => (
                  <li key={i}>{guideline}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="strategy-section">
        <h2>Recommended Buying Strategy</h2>
        <div className="strategy-box">
          <div className="strategy-step">
            <div className="step-number">1</div>
            <div className="step-content">
              <h3>Start with eBay</h3>
              <p>Use eBay to learn pricing and find most cards. Buyer protection is strong.</p>
            </div>
          </div>
          <div className="strategy-step">
            <div className="step-number">2</div>
            <div className="step-content">
              <h3>Check Facebook Groups</h3>
              <p>Look for local deals and community sellers. Often cheaper than eBay.</p>
            </div>
          </div>
          <div className="strategy-step">
            <div className="step-number">3</div>
            <div className="step-content">
              <h3>Visit Card Shows</h3>
              <p>Find deals in person and negotiate. No shipping costs.</p>
            </div>
          </div>
          <div className="strategy-step">
            <div className="step-number">4</div>
            <div className="step-content">
              <h3>Build LCS Relationships</h3>
              <p>Get expert advice and build long-term relationships for better deals.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="red-flags-section">
        <h2>🚩 Red Flags to Watch For</h2>
        <div className="red-flags-grid">
          <div className="red-flag">
            <h3>Too Good to Be True Prices</h3>
            <p>If a card is significantly cheaper than comps, it's likely counterfeit or misrepresented.</p>
          </div>
          <div className="red-flag">
            <h3>No Seller Feedback</h3>
            <p>Avoid sellers with no history or negative feedback.</p>
          </div>
          <div className="red-flag">
            <h3>Poor Photos</h3>
            <p>Sellers who won't provide clear photos are hiding something.</p>
          </div>
          <div className="red-flag">
            <h3>Pressure to Buy</h3>
            <p>Legitimate sellers don't pressure you. Take your time.</p>
          </div>
          <div className="red-flag">
            <h3>Unusual Payment Methods</h3>
            <p>Avoid wire transfers or untraceable payment methods.</p>
          </div>
          <div className="red-flag">
            <h3>Vague Descriptions</h3>
            <p>Detailed descriptions are a sign of honest sellers.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
