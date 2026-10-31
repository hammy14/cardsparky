import { useState } from 'react';
import './Grading101ExpandedPage.css';

export default function Grading101ExpandedPage() {
  const [activeTab, setActiveTab] = useState('what-is-grading');
  const [expandedCompany, setExpandedCompany] = useState('psa');

  const gradingCompanies = {
    psa: {
      name: 'PSA (Professional Sports Authenticator)',
      founded: '1991',
      reputation: 'Industry leader, most trusted by collectors',
      turnaround: '~40-60 business days (Regular); faster tiers cost more',
      cost: '$79.99-$599+ per card (Value tiers paused since June 2026)',
      scale: '1-10 (1 = Poor, 10 = Gem Mint)',
      pros: [
        'Most recognized and trusted brand',
        'Consistent grading standards',
        'Strong resale value',
        'Excellent holder design',
        'Comprehensive authentication'
      ],
      cons: [
        'Most expensive option, especially with Value tiers paused',
        'Longer turnaround times amid a 10M+ card backlog',
        'Backlog during busy seasons',
        'Stricter grading standards'
      ],
      bestFor: 'High-value cards, investment pieces, vintage cards'
    },
    bgs: {
      name: 'BGS (Beckett Grading Services)',
      founded: '1999',
      reputation: 'Second most popular, strong in vintage cards and modern subgrades',
      turnaround: '15-45 days (varies by service level)',
      cost: '$15-$150+ per card',
      scale: '1-10 (1 = Poor, 10 = Gem Mint), plus subgrades and Black Label',
      pros: [
        'Excellent for vintage cards',
        'Slightly cheaper than PSA',
        'Strong authentication',
        'Good holder design',
        'Established reputation'
      ],
      cons: [
        'Slightly less consistent than PSA',
        'Longer turnaround times',
        'Smaller resale market than PSA',
        'Can be harder to find BGS cards'
      ],
      bestFor: 'Vintage cards, budget-conscious collectors, BGS specialists'
    },
    sgc: {
      name: 'SGC (Sportscard Guaranty Company)',
      founded: '1998',
      reputation: 'Specialty grader, strong in vintage and modern',
      turnaround: '20-60 days (varies by service level)',
      cost: '$10-$100+ per card',
      scale: '1-10 (1 = Poor, 10 = Gem Mint)',
      pros: [
        'Good for vintage cards',
        'Competitive pricing',
        'Unique holder design',
        'Growing reputation',
        'Good authentication'
      ],
      cons: [
        'Smaller market than PSA/BGS',
        'Less consistent grading',
        'Longer turnaround times',
        'Lower resale value than PSA'
      ],
      bestFor: 'Budget grading, vintage cards, specialty collectors'
    },
    cgc: {
      name: 'CGC Cards (Certified Guaranty Company)',
      founded: '2020',
      reputation: 'Backed by CGC (absorbed CSG); growing market share',
      turnaround: '10-20 days (varies by service level)',
      cost: '$5-$50+ per card',
      scale: '1-10 (1 = Poor, 10 = Gem Mint)',
      pros: [
        'Most affordable option',
        'Fastest turnaround times',
        'Growing reputation',
        'Good for modern cards',
        'Competitive pricing'
      ],
      cons: [
        'Smallest market share',
        'Less established than competitors',
        'Lower resale value',
        'Inconsistent grading standards',
        'Harder to find CGC cards'
      ],
      bestFor: 'Budget grading, modern cards, learning about grading'
    },
    degree: {
      name: 'Degree Grading (degreegrading.com)',
      founded: '2023',
      reputation: 'Newer AI-assisted grader; positions itself as more transparent and stricter at the top end',
      turnaround: '~27 business days (Standard); paid rush options as fast as ~3 days',
      cost: '$10-$50+ per card ($50 for first 5 cards as a new-customer offer)',
      scale: '1-11 (1 = Poor, 11 = Perfect); AI-scored Surface, Corners/Edges, and Centering subgrades sum to the final grade',
      pros: [
        'AI grading analysis included on every card',
        'Transparent subgrade breakdown (collectors can see exactly why a card scored what it did)',
        'Live population and turnaround estimates',
        'Competitive introductory pricing',
        'Free Collector\'s Box on first submission'
      ],
      cons: [
        'Newer company with a smaller resale track record than PSA/BGS/SGC',
        '11-point scale is not directly comparable to competitors\' 1-10 scales',
        'Deliberately selective top grades (9-11) may be harder to earn',
        'Smaller population data than established graders'
      ],
      bestFor: 'Budget-to-mid value cards, collectors who want a detailed AI-explained subgrade breakdown'
    }
  };

  const conditionFactors = [
    {
      factor: 'Centering',
      description: 'How centered the image is on the card',
      impact: 'Critical - Can drop grade 1-2 points',
      howToCheck: 'Look at borders - they should be equal on all sides',
      examples: [
        'Perfect: Equal borders all around',
        'Good: Slightly off but acceptable',
        'Poor: Noticeably off-center'
      ]
    },
    {
      factor: 'Corners',
      description: 'Condition of the four corners',
      impact: 'Very Important - Can drop grade 1-3 points',
      howToCheck: 'Look for wear, rounding, or creasing at corners',
      examples: [
        'Sharp: Crisp, pointed corners',
        'Slight wear: Minor rounding',
        'Heavy wear: Rounded or creased'
      ]
    },
    {
      factor: 'Edges',
      description: 'Condition of the card edges',
      impact: 'Important - Can drop grade 1-2 points',
      howToCheck: 'Look for wear, chipping, or discoloration on edges',
      examples: [
        'Clean: Sharp, no wear',
        'Light wear: Minor discoloration',
        'Heavy wear: Chipped or worn'
      ]
    },
    {
      factor: 'Surface',
      description: 'Overall surface condition and print quality',
      impact: 'Very Important - Can drop grade 1-3 points',
      howToCheck: 'Look for scratches, scuffs, stains, or print lines',
      examples: [
        'Clean: No visible defects',
        'Light wear: Minor scratches',
        'Heavy wear: Multiple defects'
      ]
    },
    {
      factor: 'Print Quality',
      description: 'Quality of the card printing',
      impact: 'Important - Can drop grade 1-2 points',
      howToCheck: 'Look for print lines, color registration issues, or poor focus',
      examples: [
        'Excellent: Sharp, clear printing',
        'Good: Minor print issues',
        'Poor: Noticeable print defects'
      ]
    }
  ];

  const gradingScale = [
    { grade: '10', name: 'Gem Mint', description: 'Perfect or near-perfect card', rarity: 'Extremely Rare' },
    { grade: '9', name: 'Mint', description: 'Excellent condition with minimal wear', rarity: 'Very Rare' },
    { grade: '8', name: 'NM-MT', description: 'Near Mint to Mint, light wear visible', rarity: 'Rare' },
    { grade: '7', name: 'NM', description: 'Near Mint, minor wear', rarity: 'Uncommon' },
    { grade: '6', name: 'EX-MT', description: 'Excellent to Mint, noticeable wear', rarity: 'Common' },
    { grade: '5', name: 'EX', description: 'Excellent, moderate wear', rarity: 'Common' },
    { grade: '4', name: 'VG-EX', description: 'Very Good to Excellent, significant wear', rarity: 'Common' },
    { grade: '3', name: 'VG', description: 'Very Good, heavy wear', rarity: 'Common' },
    { grade: '2', name: 'GOOD', description: 'Good, very heavy wear', rarity: 'Common' },
    { grade: '1', name: 'POOR', description: 'Poor condition, severe damage', rarity: 'Common' }
  ];

  const shouldGradeDecisions = [
    {
      scenario: 'Vintage card worth $500+',
      shouldGrade: 'YES',
      reason: 'Grading adds significant value and authentication for high-value vintage cards'
    },
    {
      scenario: 'Modern card worth $50-100',
      shouldGrade: 'MAYBE',
      reason: 'Depends on card condition and market demand. Grading cost ($20-50) may not justify value increase'
    },
    {
      scenario: 'Modern card worth $10-50',
      shouldGrade: 'NO',
      reason: 'Grading cost would exceed potential value increase. Better to sell raw'
    },
    {
      scenario: 'Card with visible damage',
      shouldGrade: 'NO',
      reason: 'Grading won\'t improve value if card is already damaged. Save the grading cost'
    },
    {
      scenario: 'Rookie card of future star',
      shouldGrade: 'YES',
      reason: 'Grading protects investment and adds value if player becomes valuable'
    },
    {
      scenario: 'Common card in excellent condition',
      shouldGrade: 'NO',
      reason: 'Even in perfect condition, common cards don\'t justify grading costs'
    }
  ];

  const counterfeitWarnings = [
    {
      warning: 'Wrong Stock Feel',
      description: 'Card feels too thin, too thick, or has unusual texture',
      howToSpot: 'Compare to known authentic card. Authentic cards have consistent weight and feel',
      severity: 'HIGH'
    },
    {
      warning: 'Poor Print Quality',
      description: 'Blurry image, misaligned colors, or inconsistent printing',
      howToSpot: 'Look closely at image sharpness and color registration',
      severity: 'HIGH'
    },
    {
      warning: 'Bad Holofoil',
      description: 'Holofoil pattern is wrong, missing, or poorly applied',
      howToSpot: 'Compare holofoil pattern to authentic examples',
      severity: 'HIGH'
    },
    {
      warning: 'Incorrect Fonts',
      description: 'Text fonts don\'t match authentic cards',
      howToSpot: 'Compare text styling to known authentic cards',
      severity: 'MEDIUM'
    },
    {
      warning: 'Odd Dimensions',
      description: 'Card is slightly larger or smaller than standard',
      howToSpot: 'Measure card dimensions (standard is 3.5" x 2.5")',
      severity: 'MEDIUM'
    },
    {
      warning: 'Unusual Transparency',
      description: 'Card is too transparent or opaque compared to authentic',
      howToSpot: 'Hold card up to light and compare to authentic',
      severity: 'MEDIUM'
    },
    {
      warning: 'Wrong Card Stock',
      description: 'Card stock color or texture is different',
      howToSpot: 'Compare to authentic card side by side',
      severity: 'MEDIUM'
    },
    {
      warning: 'Missing or Wrong Serial Number',
      description: 'Serial number is missing, wrong format, or doesn\'t match card',
      howToSpot: 'Verify serial number matches card details',
      severity: 'HIGH'
    }
  ];

  const authenticationTips = [
    {
      tip: 'Buy from Reputable Sources',
      description: 'Purchase from established dealers, card shows, or verified online sellers'
    },
    {
      tip: 'Compare to Authentic Examples',
      description: 'Always compare suspicious cards to known authentic examples'
    },
    {
      tip: 'Check Serial Numbers',
      description: 'Verify serial numbers match card details and are in correct format'
    },
    {
      tip: 'Inspect Print Quality',
      description: 'Look for sharp, clear printing with proper color registration'
    },
    {
      tip: 'Feel the Card Stock',
      description: 'Authentic cards have consistent weight and texture'
    },
    {
      tip: 'Use a Magnifying Glass',
      description: 'Examine fine details like holofoil patterns and print quality closely'
    },
    {
      tip: 'Trust Your Instincts',
      description: 'If something feels off, it probably is. Don\'t buy if you\'re unsure'
    },
    {
      tip: 'Get Professional Authentication',
      description: 'For high-value cards, submit to professional graders for authentication'
    }
  ];

  return (
    <div className="grading-101-expanded">
      <div className="guide-header">
        <h1>Grading 101 Expanded</h1>
        <p>Complete guide to card grading, authentication, and condition assessment</p>
      </div>

      <div className="tabs-navigation">
        <button
          className={`tab-btn ${activeTab === 'what-is-grading' ? 'active' : ''}`}
          onClick={() => setActiveTab('what-is-grading')}
        >
          What is Grading?
        </button>
        <button
          className={`tab-btn ${activeTab === 'grading-scale' ? 'active' : ''}`}
          onClick={() => setActiveTab('grading-scale')}
        >
          Grading Scale
        </button>
        <button
          className={`tab-btn ${activeTab === 'condition-factors' ? 'active' : ''}`}
          onClick={() => setActiveTab('condition-factors')}
        >
          Condition Factors
        </button>
        <button
          className={`tab-btn ${activeTab === 'grading-companies' ? 'active' : ''}`}
          onClick={() => setActiveTab('grading-companies')}
        >
          Grading Companies
        </button>
        <button
          className={`tab-btn ${activeTab === 'should-grade' ? 'active' : ''}`}
          onClick={() => setActiveTab('should-grade')}
        >
          Should I Grade?
        </button>
        <button
          className={`tab-btn ${activeTab === 'authentication' ? 'active' : ''}`}
          onClick={() => setActiveTab('authentication')}
        >
          Authentication
        </button>
      </div>

      <div className="tab-content">
        {activeTab === 'what-is-grading' && (
          <div className="content-section">
            <h2>What is Card Grading?</h2>
            <p>
              Card grading is the process of professionally evaluating a trading card's condition and authenticity. 
              A certified grader examines the card and assigns it a numerical grade on a standardized scale, then 
              encases it in a protective holder with a label showing the grade and authentication.
            </p>

            <div className="info-boxes">
              <div className="info-box">
                <h3>Why Grade Cards?</h3>
                <ul>
                  <li><strong>Authentication:</strong> Confirms the card is genuine</li>
                  <li><strong>Condition Assessment:</strong> Provides objective condition evaluation</li>
                  <li><strong>Value Protection:</strong> Protects card from damage and deterioration</li>
                  <li><strong>Resale Value:</strong> Graded cards typically sell for more</li>
                  <li><strong>Buyer Confidence:</strong> Buyers trust graded cards more than raw cards</li>
                  <li><strong>Insurance:</strong> Graded cards are easier to insure</li>
                </ul>
              </div>

              <div className="info-box">
                <h3>The Grading Process</h3>
                <ol>
                  <li><strong>Submission:</strong> Send card to grading company</li>
                  <li><strong>Authentication:</strong> Verify card is genuine</li>
                  <li><strong>Condition Assessment:</strong> Evaluate card condition</li>
                  <li><strong>Grading:</strong> Assign numerical grade</li>
                  <li><strong>Encasement:</strong> Place in protective holder</li>
                  <li><strong>Labeling:</strong> Add label with grade and details</li>
                  <li><strong>Return:</strong> Send graded card back to owner</li>
                </ol>
              </div>

              <div className="info-box">
                <h3>Grading vs. Raw Cards</h3>
                <table className="comparison-table">
                  <thead>
                    <tr>
                      <th>Aspect</th>
                      <th>Graded Cards</th>
                      <th>Raw Cards</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Authentication</td>
                      <td>✅ Verified</td>
                      <td>❌ Not verified</td>
                    </tr>
                    <tr>
                      <td>Condition</td>
                      <td>✅ Objective grade</td>
                      <td>❌ Subjective</td>
                    </tr>
                    <tr>
                      <td>Protection</td>
                      <td>✅ Encased</td>
                      <td>❌ Vulnerable</td>
                    </tr>
                    <tr>
                      <td>Resale Value</td>
                      <td>✅ Higher</td>
                      <td>❌ Lower</td>
                    </tr>
                    <tr>
                      <td>Cost</td>
                      <td>❌ Expensive</td>
                      <td>✅ Free</td>
                    </tr>
                    <tr>
                      <td>Buyer Confidence</td>
                      <td>✅ High</td>
                      <td>❌ Lower</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'grading-scale' && (
          <div className="content-section">
            <h2>Grading Scale (1-10)</h2>
            <p>
              Professional graders use a 1-10 scale to rate card condition. Here's what each grade means:
            </p>

            <div className="grading-scale-grid">
              {gradingScale.map((item, idx) => (
                <div key={idx} className="grade-card">
                  <div className="grade-number">{item.grade}</div>
                  <h4>{item.name}</h4>
                  <p className="description">{item.description}</p>
                  <p className="rarity"><strong>Rarity:</strong> {item.rarity}</p>
                </div>
              ))}
            </div>

            <div className="grade-tips">
              <h3>Grade Tips</h3>
              <ul>
                <li><strong>Grades 9-10:</strong> Extremely rare. Most cards grade 6-8</li>
                <li><strong>Grades 7-8:</strong> High-quality cards. Good for investment</li>
                <li><strong>Grades 5-6:</strong> Average condition. Common for older cards</li>
                <li><strong>Grades 1-4:</strong> Poor condition. Usually not worth grading</li>
              </ul>
            </div>
          </div>
        )}

        {activeTab === 'condition-factors' && (
          <div className="content-section">
            <h2>Condition Factors</h2>
            <p>
              Graders evaluate multiple factors to determine a card's grade. Here are the key factors:
            </p>

            <div className="factors-grid">
              {conditionFactors.map((item, idx) => (
                <div key={idx} className="factor-card">
                  <h3>{item.factor}</h3>
                  <p className="description">{item.description}</p>
                  <p className="impact"><strong>Impact:</strong> {item.impact}</p>
                  <p className="check"><strong>How to Check:</strong> {item.howToCheck}</p>
                  <div className="examples">
                    <strong>Examples:</strong>
                    <ul>
                      {item.examples.map((ex, i) => <li key={i}>{ex}</li>)}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'grading-companies' && (
          <div className="content-section">
            <h2>Grading Companies</h2>
            <p>
              Several companies offer professional card grading services. Here are the major players:
            </p>

            <div className="company-tabs">
              {Object.entries(gradingCompanies).map(([key, company]) => (
                <button
                  key={key}
                  className={`company-tab ${expandedCompany === key ? 'active' : ''}`}
                  onClick={() => setExpandedCompany(key)}
                >
                  {company.name}
                </button>
              ))}
            </div>

            {gradingCompanies[expandedCompany] && (
              <div className="company-details">
                <h3>{gradingCompanies[expandedCompany].name}</h3>
                <div className="company-info">
                  <div className="info-item">
                    <strong>Founded:</strong> {gradingCompanies[expandedCompany].founded}
                  </div>
                  <div className="info-item">
                    <strong>Reputation:</strong> {gradingCompanies[expandedCompany].reputation}
                  </div>
                  <div className="info-item">
                    <strong>Turnaround:</strong> {gradingCompanies[expandedCompany].turnaround}
                  </div>
                  <div className="info-item">
                    <strong>Cost:</strong> {gradingCompanies[expandedCompany].cost}
                  </div>
                  <div className="info-item">
                    <strong>Scale:</strong> {gradingCompanies[expandedCompany].scale}
                  </div>
                </div>

                <div className="pros-cons">
                  <div className="pros">
                    <h4>✅ Pros</h4>
                    <ul>
                      {gradingCompanies[expandedCompany].pros.map((pro, i) => (
                        <li key={i}>{pro}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="cons">
                    <h4>⚠️ Cons</h4>
                    <ul>
                      {gradingCompanies[expandedCompany].cons.map((con, i) => (
                        <li key={i}>{con}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <p className="best-for">
                  <strong>Best For:</strong> {gradingCompanies[expandedCompany].bestFor}
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'should-grade' && (
          <div className="content-section">
            <h2>Should I Grade This Card?</h2>
            <p>
              Grading is expensive, so it's important to decide whether it makes sense for your card. 
              Here are some scenarios to help you decide:
            </p>

            <div className="decision-grid">
              {shouldGradeDecisions.map((item, idx) => (
                <div key={idx} className="decision-card">
                  <h4>{item.scenario}</h4>
                  <div className={`decision ${item.shouldGrade === 'YES' ? 'yes' : item.shouldGrade === 'NO' ? 'no' : 'maybe'}`}>
                    {item.shouldGrade}
                  </div>
                  <p>{item.reason}</p>
                </div>
              ))}
            </div>

            <div className="grading-formula">
              <h3>The Grading Formula</h3>
              <p>
                <strong>Only grade if:</strong> (Estimated Graded Value - Grading Cost - Holder Cost) &gt; Raw Card Value
              </p>
              <p>
                <strong>Example:</strong> If a card is worth $30 raw, and you estimate it would grade 8 and be worth $80 graded, 
                and grading costs $25, then: ($80 - $25) - $30 = $25 profit. Worth grading!
              </p>
            </div>
          </div>
        )}

        {activeTab === 'authentication' && (
          <div className="content-section">
            <h2>Authentication & Counterfeit Detection</h2>
            <p>
              Counterfeit cards are a growing problem. Learn how to spot fakes and protect yourself:
            </p>

            <div className="counterfeit-warnings">
              <h3>Counterfeit Warning Signs</h3>
              <div className="warnings-grid">
                {counterfeitWarnings.map((item, idx) => (
                  <div key={idx} className={`warning-card severity-${item.severity.toLowerCase()}`}>
                    <h4>{item.warning}</h4>
                    <p className="description">{item.description}</p>
                    <p className="how-to-spot"><strong>How to Spot:</strong> {item.howToSpot}</p>
                    <span className={`severity severity-${item.severity.toLowerCase()}`}>{item.severity}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="authentication-tips">
              <h3>Authentication Tips</h3>
              <div className="tips-grid">
                {authenticationTips.map((item, idx) => (
                  <div key={idx} className="tip-card">
                    <h4>💡 {item.tip}</h4>
                    <p>{item.description}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="red-flags">
              <h3>🚩 Major Red Flags</h3>
              <ul>
                <li>Price is significantly lower than market value</li>
                <li>Seller has no feedback or negative reviews</li>
                <li>Card feels different than authentic examples</li>
                <li>Seller won't provide detailed photos</li>
                <li>Card has obvious printing defects</li>
                <li>Seller claims "too good to be true" deals</li>
                <li>Card is from unknown or suspicious source</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
