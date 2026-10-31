import { useState } from 'react';
import './PricingTutorialPage.css';

export default function PricingTutorialPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedExample, setSelectedExample] = useState(0);

  const pricingSteps = [
    {
      step: 1,
      title: 'Identify the Card',
      description: 'Know exactly what card you\'re pricing',
      details: [
        'Player name and team',
        'Year and set',
        'Card number',
        'Parallel or special version',
        'Condition (if known)'
      ]
    },
    {
      step: 2,
      title: 'Check Recent Sales',
      description: 'Look at what similar cards actually sold for',
      details: [
        'Use eBay "Sold" listings',
        'Check 130point.com for comps',
        'Look at last 30 days of sales',
        'Filter by condition',
        'Note any outliers'
      ]
    },
    {
      step: 3,
      title: 'Calculate Average',
      description: 'Find the average price of recent sales',
      details: [
        'Remove highest and lowest sales',
        'Average the middle prices',
        'Consider condition differences',
        'Account for shipping costs',
        'Note any trends'
      ]
    },
    {
      step: 4,
      title: 'Adjust for Condition',
      description: 'Adjust price based on card condition',
      details: [
        'Graded cards: Use grade as reference',
        'Raw cards: Compare to graded comps',
        'Centering issues: -5-10%',
        'Corner wear: -10-20%',
        'Surface issues: -15-30%'
      ]
    },
    {
      step: 5,
      title: 'Set Your Price',
      description: 'Price competitively based on your research',
      details: [
        'Match market price for quick sales',
        'Price 5-10% below for faster sales',
        'Price 5-10% above for premium condition',
        'Consider your fees and shipping',
        'Be willing to negotiate'
      ]
    }
  ];

  const commonMistakes = [
    {
      mistake: 'Using Asking Prices',
      why: 'Asking prices are often inflated and don\'t reflect actual sales',
      impact: 'Overpricing your cards, slower sales',
      solution: 'Always use "Sold" listings, not asking prices'
    },
    {
      mistake: 'Ignoring Condition',
      why: 'Condition dramatically affects price',
      impact: 'Pricing cards incorrectly, losing money',
      solution: 'Compare cards of similar condition'
    },
    {
      mistake: 'Not Accounting for Fees',
      why: 'Fees eat into your profit',
      impact: 'Thinking you\'re making profit when you\'re not',
      solution: 'Always subtract fees from your pricing'
    },
    {
      mistake: 'Ignoring Shipping Costs',
      why: 'Shipping costs affect buyer\'s total cost',
      impact: 'Pricing too high, losing sales',
      solution: 'Factor shipping into your pricing'
    },
    {
      mistake: 'Using Old Data',
      why: 'Card prices change constantly',
      impact: 'Pricing based on outdated information',
      solution: 'Check comps within last 30 days'
    },
    {
      mistake: 'Ignoring Market Trends',
      why: 'Some cards are trending up or down',
      impact: 'Missing profit opportunities',
      solution: 'Watch for player hype and market trends'
    }
  ];

  const pricingExamples = [
    {
      card: '2020 Topps Chrome Jasson Dominguez Rookie',
      condition: 'PSA 8',
      recentSales: [
        { price: '$45', date: '3 days ago' },
        { price: '$48', date: '5 days ago' },
        { price: '$42', date: '7 days ago' },
        { price: '$50', date: '10 days ago' },
        { price: '$44', date: '12 days ago' }
      ],
      average: '$45.80',
      recommendation: '$45-48',
      reasoning: 'Average of recent sales is $45.80. Price at $45-48 to be competitive.'
    },
    {
      card: '1989 Topps Ken Griffey Jr. Rookie',
      condition: 'PSA 7',
      recentSales: [
        { price: '$1,200', date: '2 days ago' },
        { price: '$1,150', date: '8 days ago' },
        { price: '$1,300', date: '15 days ago' },
        { price: '$1,100', date: '20 days ago' },
        { price: '$1,250', date: '25 days ago' }
      ],
      average: '$1,200',
      recommendation: '$1,150-1,250',
      reasoning: 'Average is $1,200. Price at $1,150-1,250 depending on exact condition.'
    },
    {
      card: '2023 Panini Prizm Luka Doncic',
      condition: 'Raw (NM)',
      recentSales: [
        { price: '$8', date: '1 day ago' },
        { price: '$9', date: '3 days ago' },
        { price: '$7', date: '5 days ago' },
        { price: '$10', date: '7 days ago' },
        { price: '$8', date: '10 days ago' }
      ],
      average: '$8.40',
      recommendation: '$7-9',
      reasoning: 'Average is $8.40. Price at $7-9 for quick sale, or $9-10 if premium condition.'
    }
  ];

  const conditionAdjustments = [
    { condition: 'PSA 10 (Gem Mint)', adjustment: '+20-30%', description: 'Highest grade, premium price' },
    { condition: 'PSA 9 (Mint)', adjustment: '+10-15%', description: 'Excellent condition' },
    { condition: 'PSA 8 (NM-MT)', adjustment: 'Baseline', description: 'Use as reference point' },
    { condition: 'PSA 7 (NM)', adjustment: '-10-15%', description: 'Minor wear visible' },
    { condition: 'PSA 6 (EX-MT)', adjustment: '-20-30%', description: 'Noticeable wear' },
    { condition: 'PSA 5 (EX)', adjustment: '-30-40%', description: 'Moderate wear' },
    { condition: 'Raw (Ungraded)', adjustment: '-15-25%', description: 'Depends on actual condition' }
  ];

  const resources = [
    {
      name: 'eBay Sold Listings',
      url: 'ebay.com',
      how: 'Search card, click "Sold" filter, sort by recent',
      pros: 'Largest marketplace, most data',
      cons: 'Includes outliers, takes time'
    },
    {
      name: '130point.com',
      url: '130point.com',
      how: 'Search card, view price history',
      pros: 'Automated comps, easy to use',
      cons: 'Limited to some cards'
    },
    {
      name: 'PWCC Marketplace',
      url: 'pwccmarketplace.com',
      how: 'Search card, view auction results',
      pros: 'High-end cards, auction data',
      cons: 'Mostly vintage/high-value'
    },
    {
      name: 'Facebook Groups',
      url: 'facebook.com',
      how: 'Search group, look at recent sales',
      pros: 'Community feedback, local deals',
      cons: 'Less organized, harder to search'
    }
  ];

  return (
    <div className="pricing-tutorial">
      <div className="guide-header">
        <h1>Pricing & Comps Tutorial</h1>
        <p>Learn how to price cards correctly using comparable sales data</p>
      </div>

      <div className="tabs-navigation">
        <button
          className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button
          className={`tab-btn ${activeTab === 'steps' ? 'active' : ''}`}
          onClick={() => setActiveTab('steps')}
        >
          Step-by-Step
        </button>
        <button
          className={`tab-btn ${activeTab === 'examples' ? 'active' : ''}`}
          onClick={() => setActiveTab('examples')}
        >
          Examples
        </button>
        <button
          className={`tab-btn ${activeTab === 'mistakes' ? 'active' : ''}`}
          onClick={() => setActiveTab('mistakes')}
        >
          Common Mistakes
        </button>
        <button
          className={`tab-btn ${activeTab === 'resources' ? 'active' : ''}`}
          onClick={() => setActiveTab('resources')}
        >
          Resources
        </button>
      </div>

      <div className="tab-content">
        {activeTab === 'overview' && (
          <div className="content-section">
            <h2>Pricing Cards: The Basics</h2>
            <p>
              Pricing cards correctly is one of the most important skills for collectors and flippers. 
              The key is using comparable sales (comps) data to determine fair market value.
            </p>

            <div className="key-principles">
              <h3>Key Principles</h3>
              <div className="principles-grid">
                <div className="principle-card">
                  <div className="principle-icon">📊</div>
                  <h4>Use Comps, Not Asking Prices</h4>
                  <p>Asking prices are often inflated. Use actual sold prices to determine value.</p>
                </div>
                <div className="principle-card">
                  <div className="principle-icon">📅</div>
                  <h4>Recent Data Matters</h4>
                  <p>Use sales from the last 30 days. Older data may not reflect current market.</p>
                </div>
                <div className="principle-card">
                  <div className="principle-icon">🔍</div>
                  <h4>Condition is Critical</h4>
                  <p>Condition dramatically affects price. Compare cards of similar condition.</p>
                </div>
                <div className="principle-card">
                  <div className="principle-icon">💰</div>
                  <h4>Account for Fees</h4>
                  <p>Don't forget platform fees, shipping, and taxes when calculating profit.</p>
                </div>
              </div>
            </div>

            <div className="why-pricing-matters">
              <h3>Why Pricing Matters</h3>
              <div className="importance-list">
                <div className="importance-item">
                  <strong>For Sellers:</strong> Correct pricing means faster sales and better profit
                </div>
                <div className="importance-item">
                  <strong>For Buyers:</strong> Correct pricing means you don't overpay
                </div>
                <div className="importance-item">
                  <strong>For Flippers:</strong> Correct pricing is the difference between profit and loss
                </div>
                <div className="importance-item">
                  <strong>For Collectors:</strong> Correct pricing helps you build value over time
                </div>
              </div>
            </div>

            <div className="quick-checklist">
              <h3>Quick Pricing Checklist</h3>
              <div className="checklist">
                <label className="checklist-item">
                  <input type="checkbox" />
                  <span>Identify the exact card (player, year, set, number)</span>
                </label>
                <label className="checklist-item">
                  <input type="checkbox" />
                  <span>Check eBay "Sold" listings for recent sales</span>
                </label>
                <label className="checklist-item">
                  <input type="checkbox" />
                  <span>Look at sales from last 30 days</span>
                </label>
                <label className="checklist-item">
                  <input type="checkbox" />
                  <span>Filter by condition (graded or raw)</span>
                </label>
                <label className="checklist-item">
                  <input type="checkbox" />
                  <span>Calculate average of recent sales</span>
                </label>
                <label className="checklist-item">
                  <input type="checkbox" />
                  <span>Adjust for your card's condition</span>
                </label>
                <label className="checklist-item">
                  <input type="checkbox" />
                  <span>Subtract fees and shipping</span>
                </label>
                <label className="checklist-item">
                  <input type="checkbox" />
                  <span>Set competitive price</span>
                </label>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'steps' && (
          <div className="content-section">
            <h2>5-Step Pricing Process</h2>
            <p>Follow these steps to price any card correctly:</p>

            <div className="steps-container">
              {pricingSteps.map((item, idx) => (
                <div key={idx} className="step-card">
                  <div className="step-header">
                    <div className="step-number">{item.step}</div>
                    <div className="step-title-content">
                      <h3>{item.title}</h3>
                      <p>{item.description}</p>
                    </div>
                  </div>
                  <div className="step-details">
                    <ul>
                      {item.details.map((detail, i) => (
                        <li key={i}>{detail}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>

            <div className="condition-adjustments">
              <h3>Condition Adjustment Guide</h3>
              <p>Use this guide to adjust prices based on card condition:</p>
              <div className="adjustments-table">
                {conditionAdjustments.map((item, idx) => (
                  <div key={idx} className="adjustment-row">
                    <div className="condition">{item.condition}</div>
                    <div className="adjustment">{item.adjustment}</div>
                    <div className="description">{item.description}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'examples' && (
          <div className="content-section">
            <h2>Real-World Pricing Examples</h2>
            <p>Here are real examples of how to price different types of cards:</p>

            <div className="example-selector">
              <div className="selector-buttons">
                {pricingExamples.map((example, idx) => (
                  <button
                    key={idx}
                    className={`selector-btn ${selectedExample === idx ? 'active' : ''}`}
                    onClick={() => setSelectedExample(idx)}
                  >
                    {example.card}
                  </button>
                ))}
              </div>
            </div>

            <div className="example-detail">
              <div className="example-header">
                <h3>{pricingExamples[selectedExample].card}</h3>
                <span className="condition-badge">{pricingExamples[selectedExample].condition}</span>
              </div>

              <div className="recent-sales">
                <h4>Recent Sales (Last 30 Days)</h4>
                <div className="sales-list">
                  {pricingExamples[selectedExample].recentSales.map((sale, idx) => (
                    <div key={idx} className="sale-item">
                      <span className="price">{sale.price}</span>
                      <span className="date">{sale.date}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pricing-analysis">
                <div className="analysis-item">
                  <strong>Average Price:</strong>
                  <span className="value">{pricingExamples[selectedExample].average}</span>
                </div>
                <div className="analysis-item">
                  <strong>Recommended Price:</strong>
                  <span className="value">{pricingExamples[selectedExample].recommendation}</span>
                </div>
              </div>

              <div className="reasoning-box">
                <h4>Why This Price?</h4>
                <p>{pricingExamples[selectedExample].reasoning}</p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'mistakes' && (
          <div className="content-section">
            <h2>Common Pricing Mistakes</h2>
            <p>Avoid these common mistakes when pricing cards:</p>

            <div className="mistakes-grid">
              {commonMistakes.map((item, idx) => (
                <div key={idx} className="mistake-card">
                  <h3>❌ {item.mistake}</h3>
                  <div className="mistake-section">
                    <strong>Why it's wrong:</strong>
                    <p>{item.why}</p>
                  </div>
                  <div className="mistake-section">
                    <strong>Impact:</strong>
                    <p>{item.impact}</p>
                  </div>
                  <div className="mistake-section solution">
                    <strong>✅ Solution:</strong>
                    <p>{item.solution}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'resources' && (
          <div className="content-section">
            <h2>Pricing Resources</h2>
            <p>Use these tools and resources to find accurate pricing data:</p>

            <div className="resources-grid">
              {resources.map((resource, idx) => (
                <div key={idx} className="resource-card">
                  <h3>{resource.name}</h3>
                  <div className="resource-section">
                    <strong>How to Use:</strong>
                    <p>{resource.how}</p>
                  </div>
                  <div className="resource-section">
                    <strong>✅ Pros:</strong>
                    <p>{resource.pros}</p>
                  </div>
                  <div className="resource-section">
                    <strong>⚠️ Cons:</strong>
                    <p>{resource.cons}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="pro-tips">
              <h3>💡 Pro Tips</h3>
              <ul>
                <li>Use multiple sources to cross-check prices</li>
                <li>Watch for seasonal price fluctuations</li>
                <li>Track prices over time to spot trends</li>
                <li>Join collector communities for market insights</li>
                <li>Don't be afraid to adjust prices based on market changes</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
