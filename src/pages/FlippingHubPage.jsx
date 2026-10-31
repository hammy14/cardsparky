import { useState } from 'react';
import './FlippingHubPage.css';

export default function FlippingHubPage() {
  const [activeTab, setActiveTab] = useState('overview');

  const flippingProcess = [
    {
      step: 1,
      title: 'Identify Undervalued Cards',
      description: 'Find cards trading below their true value',
      details: [
        'Research player stats and achievements',
        'Check recent price trends',
        'Look for cards with low recent sales',
        'Identify emerging players',
        'Watch for market inefficiencies'
      ],
      tips: [
        'Use price tracking tools',
        'Follow sports news for opportunities',
        'Compare across multiple platforms',
        'Look for seasonal dips',
        'Monitor player performance'
      ]
    },
    {
      step: 2,
      title: 'Buy at the Right Price',
      description: 'Purchase cards at prices that allow for profit',
      details: [
        'Calculate target buy price',
        'Account for all fees upfront',
        'Set maximum purchase price',
        'Wait for price drops',
        'Negotiate when possible'
      ],
      tips: [
        'Use comps to determine fair price',
        'Buy in bulk for discounts',
        'Watch for sales and auctions',
        'Build relationships with sellers',
        'Be patient for deals'
      ]
    },
    {
      step: 3,
      title: 'Account for All Costs',
      description: 'Calculate total cost including fees and shipping',
      details: [
        'Platform fees (10-15%)',
        'Shipping costs',
        'Grading costs (if applicable)',
        'Taxes (varies by location)',
        'Insurance and tracking'
      ],
      tips: [
        'Use ROI calculator',
        'Track all expenses',
        'Factor in worst-case scenario',
        'Don\'t forget hidden costs',
        'Build in profit margin'
      ]
    },
    {
      step: 4,
      title: 'Sell Into Demand',
      description: 'Sell cards when demand is high',
      details: [
        'Time sales around player hype',
        'Sell during peak seasons',
        'Use auctions for hot cards',
        'Fixed price for steady sellers',
        'Take offers strategically'
      ],
      tips: [
        'Watch for player news',
        'Sell during playoff runs',
        'Monitor market trends',
        'Use multiple platforms',
        'Price competitively'
      ]
    }
  ];

  const undervaluationSigns = [
    {
      sign: 'Recent Price Drop',
      description: 'Card price dropped significantly recently',
      opportunity: 'Buy before recovery',
      risk: 'May drop further'
    },
    {
      sign: 'Low Recent Sales',
      description: 'Few sales in last 30 days',
      opportunity: 'Illiquid = undervalued',
      risk: 'Hard to sell'
    },
    {
      sign: 'Emerging Player',
      description: 'Young player with rising stats',
      opportunity: 'Early adoption',
      risk: 'May not pan out'
    },
    {
      sign: 'Seasonal Dip',
      description: 'Off-season price drop',
      opportunity: 'Buy low, sell high',
      risk: 'Timing is critical'
    },
    {
      sign: 'Market Inefficiency',
      description: 'Different prices on different platforms',
      opportunity: 'Arbitrage opportunity',
      risk: 'Fees may eliminate profit'
    },
    {
      sign: 'Overlooked Card',
      description: 'Good card with low demand',
      opportunity: 'Hidden gem',
      risk: 'May stay undervalued'
    }
  ];

  const feeBreakdown = [
    {
      platform: 'eBay',
      finalValue: '12.9%',
      paymentProcessing: '$0.30',
      shipping: 'Varies',
      total: '~15-20%'
    },
    {
      platform: 'Facebook Groups',
      finalValue: '0%',
      paymentProcessing: '2.2% (PayPal)',
      shipping: 'Varies',
      total: '~5-10%'
    },
    {
      platform: 'Card Shows',
      finalValue: '0%',
      paymentProcessing: '0%',
      shipping: 'None',
      total: '0-5%'
    },
    {
      platform: 'COMC',
      finalValue: '10%',
      paymentProcessing: 'Included',
      shipping: 'Flat rate',
      total: '~12-15%'
    }
  ];

  const profitCalculation = [
    {
      scenario: 'Successful Flip',
      buyPrice: '$50',
      fees: '$10 (20%)',
      shippingCost: '$3',
      totalCost: '$63',
      sellPrice: '$100',
      profit: '$37 (59% ROI)',
      timeframe: '2-4 weeks'
    },
    {
      scenario: 'Break Even',
      buyPrice: '$50',
      fees: '$10 (20%)',
      shippingCost: '$3',
      totalCost: '$63',
      sellPrice: '$63',
      profit: '$0 (0% ROI)',
      timeframe: '2-4 weeks'
    },
    {
      scenario: 'Small Loss',
      buyPrice: '$50',
      fees: '$10 (20%)',
      shippingCost: '$3',
      totalCost: '$63',
      sellPrice: '$55',
      profit: '-$8 (-13% ROI)',
      timeframe: '2-4 weeks'
    }
  ];

  const bestPractices = [
    {
      practice: 'Start Small',
      description: 'Begin with low-value cards to learn the process',
      benefit: 'Minimize losses while learning'
    },
    {
      practice: 'Track Everything',
      description: 'Keep detailed records of all purchases and sales',
      benefit: 'Understand what works and what doesn\'t'
    },
    {
      practice: 'Diversify',
      description: 'Don\'t put all money into one card or player',
      benefit: 'Reduce risk of total loss'
    },
    {
      practice: 'Be Patient',
      description: 'Wait for the right opportunity to sell',
      benefit: 'Maximize profit potential'
    },
    {
      practice: 'Quality Over Quantity',
      description: 'Focus on fewer high-quality flips',
      benefit: 'Better ROI than many small flips'
    },
    {
      practice: 'Stay Informed',
      description: 'Follow sports news and market trends',
      benefit: 'Spot opportunities before others'
    }
  ];

  const commonMistakes = [
    {
      mistake: 'Buying at Peak Hype',
      impact: 'Card drops 50-80% when hype fades',
      prevention: 'Wait for hype to settle before buying'
    },
    {
      mistake: 'Ignoring Fees',
      impact: 'Fees eliminate profit margin',
      prevention: 'Always calculate total cost upfront'
    },
    {
      mistake: 'Holding Too Long',
      impact: 'Card value decreases over time',
      prevention: 'Set profit target and sell when reached'
    },
    {
      mistake: 'Poor Condition Cards',
      impact: 'Condition issues reduce value significantly',
      prevention: 'Only buy cards in good condition'
    },
    {
      mistake: 'Emotional Decisions',
      impact: 'Hold losers too long, sell winners too early',
      prevention: 'Follow your plan, not emotions'
    },
    {
      mistake: 'Overleveraging',
      impact: 'Forced to sell at loss due to cash needs',
      prevention: 'Only invest money you can afford to lose'
    }
  ];

  return (
    <div className="flipping-hub">
      <div className="guide-header">
        <h1>How to Flip Cards</h1>
        <p>Learn the complete process of buying undervalued cards and selling for profit</p>
      </div>

      <div className="tabs-navigation">
        <button
          className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button
          className={`tab-btn ${activeTab === 'process' ? 'active' : ''}`}
          onClick={() => setActiveTab('process')}
        >
          4-Step Process
        </button>
        <button
          className={`tab-btn ${activeTab === 'undervaluation' ? 'active' : ''}`}
          onClick={() => setActiveTab('undervaluation')}
        >
          Finding Deals
        </button>
        <button
          className={`tab-btn ${activeTab === 'costs' ? 'active' : ''}`}
          onClick={() => setActiveTab('costs')}
        >
          Costs & Fees
        </button>
        <button
          className={`tab-btn ${activeTab === 'mistakes' ? 'active' : ''}`}
          onClick={() => setActiveTab('mistakes')}
        >
          Common Mistakes
        </button>
      </div>

      <div className="tab-content">
        {activeTab === 'overview' && (
          <div className="content-section">
            <h2>Card Flipping Basics</h2>
            <p>
              Card flipping is the process of buying undervalued cards and selling them for profit. 
              It requires research, patience, and discipline to be successful.
            </p>

            <div className="overview-boxes">
              <div className="overview-box">
                <h3>What is Flipping?</h3>
                <p>
                  Buying cards at below-market prices and selling them at market price or higher. 
                  The goal is to profit from market inefficiencies and timing.
                </p>
              </div>

              <div className="overview-box">
                <h3>Why Flip Cards?</h3>
                <ul>
                  <li>Generate income from card collecting</li>
                  <li>Learn market dynamics</li>
                  <li>Build capital for larger investments</li>
                  <li>Enjoy the challenge and strategy</li>
                  <li>Potential for significant returns</li>
                </ul>
              </div>

              <div className="overview-box">
                <h3>Realistic Expectations</h3>
                <ul>
                  <li>Average ROI: 20-50% per flip</li>
                  <li>Timeframe: 2-8 weeks per flip</li>
                  <li>Success rate: 60-80% of flips profitable</li>
                  <li>Capital needed: $500-$2000 to start</li>
                  <li>Time commitment: 5-10 hours per week</li>
                </ul>
              </div>
            </div>

            <div className="key-principles">
              <h3>Key Principles</h3>
              <div className="principles-grid">
                <div className="principle">
                  <strong>Buy Low</strong>
                  <p>Purchase cards below market value</p>
                </div>
                <div className="principle">
                  <strong>Sell High</strong>
                  <p>Sell when demand is high</p>
                </div>
                <div className="principle">
                  <strong>Account for Costs</strong>
                  <p>Factor in all fees and expenses</p>
                </div>
                <div className="principle">
                  <strong>Manage Risk</strong>
                  <p>Diversify and don't overleverge</p>
                </div>
              </div>
            </div>

            <div className="profit-calculation-section">
              <h3>Profit Calculation Examples</h3>
              <div className="profit-grid">
                {profitCalculation.map((item, idx) => (
                  <div key={idx} className="profit-card">
                    <h4>{item.scenario}</h4>
                    <div className="calc-item">
                      <span>Buy Price:</span>
                      <strong>{item.buyPrice}</strong>
                    </div>
                    <div className="calc-item">
                      <span>Fees:</span>
                      <strong>{item.fees}</strong>
                    </div>
                    <div className="calc-item">
                      <span>Shipping:</span>
                      <strong>{item.shippingCost}</strong>
                    </div>
                    <div className="calc-item total">
                      <span>Total Cost:</span>
                      <strong>{item.totalCost}</strong>
                    </div>
                    <div className="calc-item">
                      <span>Sell Price:</span>
                      <strong>{item.sellPrice}</strong>
                    </div>
                    <div className={`calc-item profit ${item.profit.includes('-') ? 'loss' : 'gain'}`}>
                      <span>Profit:</span>
                      <strong>{item.profit}</strong>
                    </div>
                    <div className="timeframe">{item.timeframe}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'process' && (
          <div className="content-section">
            <h2>The 4-Step Flipping Process</h2>
            <p>Follow these steps to successfully flip cards:</p>

            <div className="process-steps">
              {flippingProcess.map((item, idx) => (
                <div key={idx} className="process-step">
                  <div className="step-header">
                    <div className="step-number">{item.step}</div>
                    <div className="step-info">
                      <h3>{item.title}</h3>
                      <p>{item.description}</p>
                    </div>
                  </div>

                  <div className="step-details">
                    <div className="details-column">
                      <h4>What to Do</h4>
                      <ul>
                        {item.details.map((detail, i) => (
                          <li key={i}>{detail}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="details-column">
                      <h4>💡 Tips</h4>
                      <ul>
                        {item.tips.map((tip, i) => (
                          <li key={i}>{tip}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'undervaluation' && (
          <div className="content-section">
            <h2>Finding Undervalued Cards</h2>
            <p>
              The key to successful flipping is finding cards that are trading below their true value. 
              Here are the signs to look for:
            </p>

            <div className="undervaluation-grid">
              {undervaluationSigns.map((item, idx) => (
                <div key={idx} className="undervaluation-card">
                  <h3>{item.sign}</h3>
                  <p className="description">{item.description}</p>
                  <div className="opportunity">
                    <strong>✅ Opportunity:</strong> {item.opportunity}
                  </div>
                  <div className="risk">
                    <strong>⚠️ Risk:</strong> {item.risk}
                  </div>
                </div>
              ))}
            </div>

            <div className="research-tools">
              <h3>Research Tools</h3>
              <div className="tools-grid">
                <div className="tool">
                  <strong>eBay Sold Listings</strong>
                  <p>Check recent sales to find undervalued cards</p>
                </div>
                <div className="tool">
                  <strong>130point.com</strong>
                  <p>Track price history and trends</p>
                </div>
                <div className="tool">
                  <strong>Sports News</strong>
                  <p>Follow player performance and news</p>
                </div>
                <div className="tool">
                  <strong>Price Tracking</strong>
                  <p>Monitor cards over time for dips</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'costs' && (
          <div className="content-section">
            <h2>Understanding Costs & Fees</h2>
            <p>
              Fees and costs are critical to flipping success. You must account for all costs 
              when calculating potential profit.
            </p>

            <div className="fees-table">
              <div className="table-header">
                <div className="col">Platform</div>
                <div className="col">Final Value Fee</div>
                <div className="col">Payment Processing</div>
                <div className="col">Shipping</div>
                <div className="col">Total</div>
              </div>
              {feeBreakdown.map((item, idx) => (
                <div key={idx} className="table-row">
                  <div className="col">{item.platform}</div>
                  <div className="col">{item.finalValue}</div>
                  <div className="col">{item.paymentProcessing}</div>
                  <div className="col">{item.shipping}</div>
                  <div className="col total">{item.total}</div>
                </div>
              ))}
            </div>

            <div className="cost-categories">
              <h3>Cost Categories to Track</h3>
              <div className="categories-grid">
                <div className="category">
                  <h4>Platform Fees</h4>
                  <p>eBay: 12.9% + $0.30</p>
                  <p>Facebook: 0%</p>
                  <p>Card Shows: 0%</p>
                </div>
                <div className="category">
                  <h4>Shipping Costs</h4>
                  <p>USPS: $1-5</p>
                  <p>UPS/FedEx: $5-15</p>
                  <p>Tracked: +$2-3</p>
                </div>
                <div className="category">
                  <h4>Grading Costs</h4>
                  <p>Budget: $20-30</p>
                  <p>Standard: $50-100</p>
                  <p>Premium: $100+</p>
                </div>
                <div className="category">
                  <h4>Other Costs</h4>
                  <p>Supplies: $1-5</p>
                  <p>Insurance: $1-3</p>
                  <p>Taxes: Varies</p>
                </div>
              </div>
            </div>

            <div className="cost-warning">
              <h3>⚠️ Don't Forget Hidden Costs</h3>
              <ul>
                <li>Packaging materials (sleeves, top loaders, boxes)</li>
                <li>Shipping insurance</li>
                <li>Tracking and signature confirmation</li>
                <li>Sales tax (varies by location)</li>
                <li>Payment processing fees</li>
                <li>Time investment (value your time!)</li>
              </ul>
            </div>
          </div>
        )}

        {activeTab === 'mistakes' && (
          <div className="content-section">
            <h2>Common Flipping Mistakes</h2>
            <p>Learn from these common mistakes to improve your flipping success rate:</p>

            <div className="mistakes-grid">
              {commonMistakes.map((item, idx) => (
                <div key={idx} className="mistake-card">
                  <h3>❌ {item.mistake}</h3>
                  <div className="mistake-item">
                    <strong>Impact:</strong>
                    <p>{item.impact}</p>
                  </div>
                  <div className="mistake-item prevention">
                    <strong>✅ Prevention:</strong>
                    <p>{item.prevention}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="best-practices">
              <h3>Best Practices for Success</h3>
              <div className="practices-grid">
                {bestPractices.map((item, idx) => (
                  <div key={idx} className="practice-card">
                    <h4>{item.practice}</h4>
                    <p className="description">{item.description}</p>
                    <p className="benefit">💡 {item.benefit}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
