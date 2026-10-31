import { useState } from 'react';
import './SinglesVsWaxPage.css';

export default function SinglesVsWaxPage() {
  const [activeTab, setActiveTab] = useState('comparison');
  const [selectedSport, setSelectedSport] = useState('baseball');

  const comparisonData = [
    {
      aspect: 'Cost Control',
      singles: 'Know exact price before buying',
      wax: 'Unknown value until opened'
    },
    {
      aspect: 'Value for Money',
      singles: 'Better ROI for specific cards',
      wax: 'Often overpay for commons'
    },
    {
      aspect: 'Fun Factor',
      singles: 'Targeted collecting',
      wax: 'Excitement of pulling cards'
    },
    {
      aspect: 'Time Investment',
      singles: 'Quick purchases',
      wax: 'Time to open and sort'
    },
    {
      aspect: 'Resale Value',
      singles: 'Easier to sell individually',
      wax: 'Harder to move bulk commons'
    },
    {
      aspect: 'Learning Curve',
      singles: 'Need to know what to buy',
      wax: 'No research needed'
    },
    {
      aspect: 'Variety',
      singles: 'Unlimited options',
      wax: 'Limited to product'
    },
    {
      aspect: 'Bulk Buying',
      singles: 'Difficult for large quantities',
      wax: 'Easy to buy cases'
    }
  ];

  const probabilityData = {
    baseball: {
      product: 'Topps Series 1 (2024)',
      packSize: 10,
      packPrice: 4.99,
      cardsPerPack: 10,
      starterCards: 'Mostly commons (90%)',
      parallels: '~8-9% chance',
      inserts: '~1-2% chance',
      hits: 'Rare (< 0.5%)'
    },
    basketball: {
      product: 'Panini Hoops (2024)',
      packSize: 5,
      packPrice: 3.99,
      cardsPerPack: 5,
      starterCards: 'Mostly commons (85%)',
      parallels: '~10-12% chance',
      inserts: '~2-3% chance',
      hits: 'Rare (< 1%)'
    },
    football: {
      product: 'Panini Score (2024)',
      packSize: 10,
      packPrice: 4.99,
      cardsPerPack: 10,
      starterCards: 'Mostly commons (88%)',
      parallels: '~9-10% chance',
      inserts: '~1-2% chance',
      hits: 'Rare (< 0.5%)'
    }
  };

  const roiComparison = [
    {
      scenario: 'Buying 1 Box of Wax ($100)',
      breakdown: [
        '100 cards total',
        '~85 commons (worth $0.10-0.25 each = $8-21)',
        '~12 parallels (worth $0.50-2 each = $6-24)',
        '~2-3 inserts (worth $1-5 each = $2-15)',
        'Rare hit (worth $5-50 = $5-50)'
      ],
      totalValue: '$21-110',
      roi: '-10% to +10%',
      verdict: 'Highly variable, often negative'
    },
    {
      scenario: 'Buying $100 of Singles',
      breakdown: [
        'Buy 20 cards at $5 each',
        'Or 50 cards at $2 each',
        'Or 100 cards at $1 each',
        'All cards you actually want',
        'No wasted commons'
      ],
      totalValue: '$100-150+',
      roi: '+0% to +50%',
      verdict: 'Predictable, usually positive'
    }
  ];

  const costBreakdown = {
    wax: {
      title: 'Wax Box ($100)',
      items: [
        { label: 'Box Cost', value: '$100' },
        { label: 'Cards Pulled', value: '100 cards' },
        { label: 'Cost Per Card', value: '$1.00' },
        { label: 'Average Card Value', value: '$0.50-1.00' },
        { label: 'Expected Return', value: '$50-100' },
        { label: 'Profit/Loss', value: '-$0 to -$50' }
      ]
    },
    singles: {
      title: 'Singles Purchase ($100)',
      items: [
        { label: 'Purchase Cost', value: '$100' },
        { label: 'Cards Bought', value: '20-100 cards' },
        { label: 'Cost Per Card', value: '$1.00-5.00' },
        { label: 'Average Card Value', value: '$1.50-6.00' },
        { label: 'Expected Return', value: '$100-150' },
        { label: 'Profit/Loss', value: '+$0 to +$50' }
      ]
    }
  };

  const decisionMatrix = [
    {
      scenario: 'You want specific cards',
      recommendation: 'SINGLES',
      reason: 'Wax is inefficient for targeting specific players'
    },
    {
      scenario: 'You want to maximize value',
      recommendation: 'SINGLES',
      reason: 'Singles give better ROI and less waste'
    },
    {
      scenario: 'You want the thrill of opening',
      recommendation: 'WAX',
      reason: 'Opening packs is fun; budget for entertainment'
    },
    {
      scenario: 'You have limited budget',
      recommendation: 'SINGLES',
      reason: 'Every dollar counts; avoid wasted commons'
    },
    {
      scenario: 'You want to learn the market',
      recommendation: 'SINGLES',
      reason: 'Buying singles teaches you pricing'
    },
    {
      scenario: 'You want to flip for profit',
      recommendation: 'SINGLES',
      reason: 'Wax rarely produces profit'
    },
    {
      scenario: 'You want to build a collection',
      recommendation: 'SINGLES',
      reason: 'Targeted singles build better collections'
    },
    {
      scenario: 'You want to try a new sport',
      recommendation: 'WAX',
      reason: 'Wax is good for exploration'
    }
  ];

  const bestPractices = [
    {
      title: 'The Hybrid Approach',
      description: 'Spend 80% on singles, 20% on wax for fun',
      icon: '⚖️'
    },
    {
      title: 'Buy Singles from Reputable Sellers',
      description: 'Check feedback and authentication before buying',
      icon: '✅'
    },
    {
      title: 'Use Comps to Price Singles',
      description: 'Check recent sales to ensure fair pricing',
      icon: '💰'
    },
    {
      title: 'Avoid Wax for Investment',
      description: 'Wax is entertainment, not investment',
      icon: '🎲'
    },
    {
      title: 'Buy Wax for Specific Products',
      description: 'Only buy wax you actually want to open',
      icon: '📦'
    },
    {
      title: 'Track Your Spending',
      description: 'Monitor ROI to see what works',
      icon: '📊'
    }
  ];

  return (
    <div className="singles-vs-wax">
      <div className="guide-header">
        <h1>Singles vs. Wax: Which Should You Buy?</h1>
        <p>Understand the pros and cons of buying individual cards vs. unopened packs and boxes</p>
      </div>

      <div className="tabs-navigation">
        <button
          className={`tab-btn ${activeTab === 'comparison' ? 'active' : ''}`}
          onClick={() => setActiveTab('comparison')}
        >
          Comparison
        </button>
        <button
          className={`tab-btn ${activeTab === 'probability' ? 'active' : ''}`}
          onClick={() => setActiveTab('probability')}
        >
          Probability
        </button>
        <button
          className={`tab-btn ${activeTab === 'roi' ? 'active' : ''}`}
          onClick={() => setActiveTab('roi')}
        >
          ROI Analysis
        </button>
        <button
          className={`tab-btn ${activeTab === 'decision' ? 'active' : ''}`}
          onClick={() => setActiveTab('decision')}
        >
          Decision Guide
        </button>
        <button
          className={`tab-btn ${activeTab === 'tips' ? 'active' : ''}`}
          onClick={() => setActiveTab('tips')}
        >
          Best Practices
        </button>
      </div>

      <div className="tab-content">
        {activeTab === 'comparison' && (
          <div className="content-section">
            <h2>Singles vs. Wax Comparison</h2>
            <p>
              Here's how singles and wax compare across key factors:
            </p>

            <div className="comparison-table-container">
              <table className="comparison-table">
                <thead>
                  <tr>
                    <th>Aspect</th>
                    <th className="singles-col">Singles</th>
                    <th className="wax-col">Wax</th>
                  </tr>
                </thead>
                <tbody>
                  {comparisonData.map((row, idx) => (
                    <tr key={idx}>
                      <td className="aspect-col"><strong>{row.aspect}</strong></td>
                      <td className="singles-col">✅ {row.singles}</td>
                      <td className="wax-col">📦 {row.wax}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="verdict-box">
              <h3>The Verdict</h3>
              <p>
                <strong>For Value:</strong> Singles win. You know what you're getting and can control your spending.
              </p>
              <p>
                <strong>For Fun:</strong> Wax wins. Opening packs is exciting and unpredictable.
              </p>
              <p>
                <strong>For Beginners:</strong> Start with singles to learn the market, then add wax for entertainment.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'probability' && (
          <div className="content-section">
            <h2>What Are Your Odds?</h2>
            <p>
              Understanding pack odds helps you make informed decisions about wax purchases.
            </p>

            <div className="sport-selector">
              <label>Select a sport to see typical pack odds:</label>
              <div className="sport-buttons">
                {Object.keys(probabilityData).map(sport => (
                  <button
                    key={sport}
                    className={`sport-btn ${selectedSport === sport ? 'active' : ''}`}
                    onClick={() => setSelectedSport(sport)}
                  >
                    {sport.charAt(0).toUpperCase() + sport.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            <div className="probability-card">
              <h3>{probabilityData[selectedSport].product}</h3>
              <div className="probability-grid">
                <div className="prob-item">
                  <strong>Pack Price:</strong>
                  <span>${probabilityData[selectedSport].packPrice}</span>
                </div>
                <div className="prob-item">
                  <strong>Cards Per Pack:</strong>
                  <span>{probabilityData[selectedSport].cardsPerPack}</span>
                </div>
                <div className="prob-item">
                  <strong>Cost Per Card:</strong>
                  <span>${(probabilityData[selectedSport].packPrice / probabilityData[selectedSport].cardsPerPack).toFixed(2)}</span>
                </div>
              </div>

              <div className="odds-breakdown">
                <h4>Typical Pack Contents:</h4>
                <div className="odds-item">
                  <span className="odds-label">Commons:</span>
                  <span className="odds-value">{probabilityData[selectedSport].starterCards}</span>
                </div>
                <div className="odds-item">
                  <span className="odds-label">Parallels:</span>
                  <span className="odds-value">{probabilityData[selectedSport].parallels}</span>
                </div>
                <div className="odds-item">
                  <span className="odds-label">Inserts:</span>
                  <span className="odds-value">{probabilityData[selectedSport].inserts}</span>
                </div>
                <div className="odds-item">
                  <span className="odds-label">Hits (Autos/Relics):</span>
                  <span className="odds-value">{probabilityData[selectedSport].hits}</span>
                </div>
              </div>

              <div className="odds-warning">
                <strong>⚠️ Reality Check:</strong> Most packs contain mostly commons worth $0.10-0.25 each. 
                You're essentially paying $5 for $0.50-1.00 worth of cards.
              </div>
            </div>
          </div>
        )}

        {activeTab === 'roi' && (
          <div className="content-section">
            <h2>ROI Comparison: $100 Spent</h2>
            <p>
              Let's compare the return on investment for $100 spent on wax vs. singles:
            </p>

            <div className="roi-comparison">
              {roiComparison.map((scenario, idx) => (
                <div key={idx} className="roi-card">
                  <h3>{scenario.scenario}</h3>
                  <div className="breakdown">
                    <strong>Breakdown:</strong>
                    <ul>
                      {scenario.breakdown.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="roi-metrics">
                    <div className="metric">
                      <strong>Total Value:</strong>
                      <span>{scenario.totalValue}</span>
                    </div>
                    <div className="metric">
                      <strong>ROI:</strong>
                      <span>{scenario.roi}</span>
                    </div>
                  </div>
                  <div className={`verdict ${idx === 0 ? 'negative' : 'positive'}`}>
                    {scenario.verdict}
                  </div>
                </div>
              ))}
            </div>

            <div className="cost-breakdown-section">
              <h3>Cost Breakdown</h3>
              <div className="cost-grid">
                {Object.entries(costBreakdown).map(([key, data]) => (
                  <div key={key} className="cost-card">
                    <h4>{data.title}</h4>
                    <div className="cost-items">
                      {data.items.map((item, idx) => (
                        <div key={idx} className="cost-item">
                          <span className="label">{item.label}</span>
                          <span className="value">{item.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'decision' && (
          <div className="content-section">
            <h2>Decision Matrix: When to Buy What</h2>
            <p>
              Use this guide to decide whether singles or wax is right for your situation:
            </p>

            <div className="decision-grid">
              {decisionMatrix.map((item, idx) => (
                <div key={idx} className="decision-item">
                  <div className="scenario">{item.scenario}</div>
                  <div className={`recommendation ${item.recommendation.toLowerCase()}`}>
                    {item.recommendation}
                  </div>
                  <div className="reason">{item.reason}</div>
                </div>
              ))}
            </div>

            <div className="decision-summary">
              <h3>Quick Decision Guide</h3>
              <div className="summary-box singles-box">
                <h4>Choose SINGLES if:</h4>
                <ul>
                  <li>You want specific cards</li>
                  <li>You have a limited budget</li>
                  <li>You want to maximize value</li>
                  <li>You're flipping for profit</li>
                  <li>You want to learn pricing</li>
                </ul>
              </div>
              <div className="summary-box wax-box">
                <h4>Choose WAX if:</h4>
                <ul>
                  <li>You want the thrill of opening</li>
                  <li>You're exploring a new sport</li>
                  <li>You have extra budget for fun</li>
                  <li>You want to discover surprises</li>
                  <li>You're buying for entertainment</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'tips' && (
          <div className="content-section">
            <h2>Best Practices</h2>
            <p>
              Here are the best practices for buying singles and wax:
            </p>

            <div className="practices-grid">
              {bestPractices.map((practice, idx) => (
                <div key={idx} className="practice-card">
                  <div className="practice-icon">{practice.icon}</div>
                  <h3>{practice.title}</h3>
                  <p>{practice.description}</p>
                </div>
              ))}
            </div>

            <div className="strategy-box">
              <h3>💡 Recommended Strategy for Beginners</h3>
              <div className="strategy-steps">
                <div className="step">
                  <div className="step-number">1</div>
                  <div className="step-content">
                    <strong>Start with Singles (70% of budget)</strong>
                    <p>Buy cards you actually want. Learn pricing and the market.</p>
                  </div>
                </div>
                <div className="step">
                  <div className="step-number">2</div>
                  <div className="step-content">
                    <strong>Add Wax for Fun (30% of budget)</strong>
                    <p>Budget for entertainment. Don't expect profit.</p>
                  </div>
                </div>
                <div className="step">
                  <div className="step-number">3</div>
                  <div className="step-content">
                    <strong>Track Your Results</strong>
                    <p>Monitor what works. Adjust your strategy based on ROI.</p>
                  </div>
                </div>
                <div className="step">
                  <div className="step-number">4</div>
                  <div className="step-content">
                    <strong>Scale What Works</strong>
                    <p>Once you find profitable strategies, scale them up.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
