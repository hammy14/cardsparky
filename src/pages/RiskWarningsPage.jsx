import { useState, useEffect } from 'react';
import './RiskWarningsPage.css';
import { navigateToSection } from '../components/LearnHub/learnRegistry';

const SAFETY_ITEMS = [
  'Check eBay sold listings for comps',
  'Verify seller feedback (99%+ required)',
  'Review photos carefully',
  'Check card condition against comps',
  'Calculate total cost (price + shipping + fees)',
  'Verify authenticity',
  'Check return policy',
  'Sleep on big purchases',
  'Use buyer protection (PayPal, eBay)',
  'Track purchase for records',
];

const RELATED = [
  { key: 'scam-prevention', label: '🛡️ Scam Prevention' },
  { key: 'pricing-tutorial', label: '💲 How to Price a Card' },
  { key: 'timing-guide', label: '⏱️ Timing the Market' },
  { key: 'raw-to-graded', label: '🏅 Raw-to-Graded Strategy' },
  { key: 'taxes', label: '🧾 Taxes & Recordkeeping' },
];

const SAFETY_KEY = 'cs_risk_safety_checklist';

export default function RiskWarningsPage() {
  const [expandedRisk, setExpandedRisk] = useState(0);
  const [checked, setChecked] = useState(() => {
    try { return JSON.parse(localStorage.getItem(SAFETY_KEY)) || {}; } catch { return {}; }
  });

  useEffect(() => {
    try { localStorage.setItem(SAFETY_KEY, JSON.stringify(checked)); } catch { /* ignore */ }
  }, [checked]);

  const toggleSafety = i => setChecked(prev => ({ ...prev, [i]: !prev[i] }));

  const risks = [
    {
      title: 'Overpaying for Hype',
      icon: '📈',
      severity: 'HIGH',
      description: 'Buying cards at inflated prices due to player hype',
      examples: [
        'Rookie card of hot prospect at peak hype',
        'Card of player after big game or achievement',
        'Card trending on social media',
        'Card of player with recent trade/signing'
      ],
      impact: 'Can lose 50-80% of value when hype dies',
      prevention: [
        'Check historical price trends',
        'Wait for hype to settle before buying',
        'Compare to similar players\' cards',
        'Don\'t buy at peak hype',
        'Research player\'s long-term potential'
      ],
      realExample: 'A rookie card worth $20 spikes to $100 after a great game. If you buy at $100, it often drops back to $30-40 when hype fades.'
    },
    {
      title: 'Mystery Packs & Boxes',
      icon: '🎁',
      severity: 'HIGH',
      description: 'Buying unopened packs/boxes of unknown contents',
      examples: [
        'Mystery boxes from unknown sellers',
        'Resealed packs',
        'Packs from questionable sources',
        'Bulk lots with unknown contents'
      ],
      impact: 'Often contain commons or counterfeits',
      prevention: [
        'Only buy from reputable sellers',
        'Avoid mystery boxes',
        'Buy from official retailers',
        'Check seller feedback',
        'Verify authenticity'
      ],
      realExample: 'A $50 mystery box advertised as "vintage cards" contains mostly commons worth $5 total.'
    },
    {
      title: 'Chasing Breaks',
      icon: '🎲',
      severity: 'MEDIUM',
      description: 'Buying into card breaks (group buys of unopened products)',
      examples: [
        'Paying for team/player in a break',
        'Buying into group box breaks',
        'Paying for random card pulls',
        'Participating in online breaks'
      ],
      impact: 'Negative expected value, entertainment cost',
      prevention: [
        'Understand the math (usually -EV)',
        'Budget for entertainment, not profit',
        'Only use reputable break hosts',
        'Know the odds before buying',
        'Set strict limits'
      ],
      realExample: 'You pay $50 for a team in a break. Expected value is $35-40. You\'re paying for entertainment, not investment.'
    },
    {
      title: 'Impulse Buying',
      icon: '⚡',
      severity: 'MEDIUM',
      description: 'Making emotional purchases without research',
      examples: [
        'Buying cards you don\'t need',
        'Buying without checking comps',
        'Buying cards you can\'t afford',
        'Buying to "complete" a collection'
      ],
      impact: 'Overpaying, poor ROI, wasted money',
      prevention: [
        'Make a buying list before shopping',
        'Always check comps first',
        'Sleep on big purchases',
        'Set a budget and stick to it',
        'Track all purchases'
      ],
      realExample: 'You see a card you like and buy it for $50 without checking. Later you find the same card for $25 elsewhere.'
    },
    {
      title: 'Counterfeit Cards',
      icon: '⚠️',
      severity: 'CRITICAL',
      description: 'Buying fake or altered cards',
      examples: [
        'Counterfeit cards from overseas',
        'Trimmed or altered cards',
        'Reprints sold as originals',
        'Cards with fake autographs'
      ],
      impact: 'Total loss of investment, legal issues',
      prevention: [
        'Buy from reputable sellers',
        'Learn to spot fakes',
        'Use authentication services',
        'Check seller feedback',
        'Inspect cards carefully'
      ],
      realExample: 'You buy what looks like a vintage card for $200. It\'s a counterfeit worth $0. You have no recourse.'
    },
    {
      title: 'Grading Costs Exceed Value',
      icon: '💸',
      severity: 'MEDIUM',
      description: 'Spending more on grading than the card is worth',
      examples: [
        'Grading a $10 card for $25',
        'Grading commons',
        'Grading damaged cards',
        'Grading low-value parallels'
      ],
      impact: 'Negative ROI, money wasted',
      prevention: [
        'Only grade cards worth $50+',
        'Calculate ROI before grading',
        'Use budget graders for low-value cards',
        'Grade in bulk to save',
        'Know the grade before submitting'
      ],
      realExample: 'You grade a $15 card for $30. Even if it grades 9, it\'s only worth $40. You spent $30 to make $10 profit.'
    },
    {
      title: 'Shipping Damage',
      icon: '📦',
      severity: 'MEDIUM',
      description: 'Cards arriving damaged due to poor shipping',
      examples: [
        'Cards shipped in thin mailers',
        'No padding or protection',
        'Bent or creased cards',
        'Water damage'
      ],
      impact: 'Card value drops significantly',
      prevention: [
        'Use tracked shipping',
        'Require signature confirmation',
        'Use proper packaging',
        'Take photos before shipping',
        'Use insurance'
      ],
      realExample: 'You buy a $100 card. It arrives bent because seller used a thin mailer. Now it\'s worth $30.'
    },
    {
      title: 'Overstocking Commons',
      icon: '📚',
      severity: 'LOW',
      description: 'Accumulating too many low-value cards',
      examples: [
        'Buying bulk lots of commons',
        'Keeping every card you pull',
        'Storing worthless cards',
        'Spending time on $0.10 cards'
      ],
      impact: 'Wasted storage space, time, money',
      prevention: [
        'Be selective about what you keep',
        'Sell commons in bulk',
        'Donate or recycle unwanted cards',
        'Focus on valuable cards',
        'Track inventory'
      ],
      realExample: 'You have 1000 commons worth $0.10 each. You spent 10 hours organizing them. That\'s $100 for 10 hours of work.'
    }
  ];

  const commonMistakes = [
    {
      mistake: 'Not Checking Comps',
      cost: '$50-200 per card',
      prevention: 'Always check eBay sold listings before buying'
    },
    {
      mistake: 'Buying at Peak Hype',
      cost: '$100-500+ per card',
      prevention: 'Wait for hype to settle, research long-term value'
    },
    {
      mistake: 'Ignoring Condition',
      cost: '$20-100 per card',
      prevention: 'Compare cards of similar condition'
    },
    {
      mistake: 'Not Accounting for Fees',
      cost: '10-15% of purchase',
      prevention: 'Always subtract fees from your pricing'
    },
    {
      mistake: 'Buying Counterfeits',
      cost: '100% loss',
      prevention: 'Buy from reputable sellers, learn to spot fakes'
    },
    {
      mistake: 'Poor Shipping',
      cost: '50-80% of card value',
      prevention: 'Use proper packaging, tracked shipping, insurance'
    },
    {
      mistake: 'Grading Low-Value Cards',
      cost: '$20-50 per card',
      prevention: 'Only grade cards worth $50+'
    },
    {
      mistake: 'Impulse Buying',
      cost: '$20-100 per purchase',
      prevention: 'Make a list, check comps, sleep on big purchases'
    }
  ];

  const recoveryStrategies = [
    {
      situation: 'You Overpaid for a Card',
      strategy: 'Hold and wait for market recovery, or accept loss and move on',
      timeline: '6-12 months'
    },
    {
      situation: 'You Bought a Counterfeit',
      strategy: 'Report to platform, file dispute, contact seller',
      timeline: 'Immediate'
    },
    {
      situation: 'Card Arrived Damaged',
      strategy: 'File claim with shipping carrier, dispute with seller',
      timeline: '30 days'
    },
    {
      situation: 'You Have Too Many Commons',
      strategy: 'Sell in bulk lots, donate, or recycle',
      timeline: 'Ongoing'
    },
    {
      situation: 'You Graded a Low-Value Card',
      strategy: 'Sell graded card, accept loss, learn for next time',
      timeline: 'Immediate'
    }
  ];

  const budgetingTips = [
    {
      tip: 'Set Monthly Budget',
      description: 'Decide how much you can spend per month and stick to it'
    },
    {
      tip: 'Track All Spending',
      description: 'Keep records of all purchases, sales, and fees'
    },
    {
      tip: 'Separate Collecting from Flipping',
      description: 'Use different budgets for personal collection vs. investment'
    },
    {
      tip: 'Emergency Fund',
      description: 'Keep 10% of budget for unexpected opportunities'
    },
    {
      tip: 'Review Monthly',
      description: 'Check your ROI and adjust strategy monthly'
    },
    {
      tip: 'Set Profit Goals',
      description: 'Know your target ROI before buying'
    }
  ];

  return (
    <div className="risk-warnings">
      <div className="guide-header">
        <h1>Risk Warnings & Beginner Mistakes</h1>
        <p>Learn from common mistakes and protect your investment</p>
      </div>

      <div className="intro-box">
        <h2>Why This Matters</h2>
        <p>
          Card collecting and flipping can be profitable, but beginners often make costly mistakes. 
          Understanding these risks can save you hundreds or thousands of dollars.
        </p>
      </div>

      <div className="risks-section">
        <h2>Major Risks to Avoid</h2>
        <div className="risks-grid">
          {risks.map((risk, idx) => (
            <button
              key={idx}
              className={`risk-card ${expandedRisk === idx ? 'expanded' : ''}`}
              onClick={() => setExpandedRisk(expandedRisk === idx ? -1 : idx)}
            >
              <div className="risk-header">
                <span className="risk-icon">{risk.icon}</span>
                <div className="risk-title-content">
                  <h3>{risk.title}</h3>
                  <span className={`severity ${risk.severity.toLowerCase()}`}>{risk.severity}</span>
                </div>
              </div>
              <p className="risk-description">{risk.description}</p>
            </button>
          ))}
        </div>
      </div>

      {expandedRisk >= 0 && (
        <div className="risk-details">
          <div className="details-header">
            <h2>{risks[expandedRisk].title}</h2>
            <span className={`severity-badge ${risks[expandedRisk].severity.toLowerCase()}`}>
              {risks[expandedRisk].severity}
            </span>
          </div>

          <div className="details-grid">
            <div className="details-section">
              <h3>Examples</h3>
              <ul>
                {risks[expandedRisk].examples.map((example, idx) => (
                  <li key={idx}>{example}</li>
                ))}
              </ul>
            </div>

            <div className="details-section">
              <h3>Impact</h3>
              <p className="impact-text">{risks[expandedRisk].impact}</p>
            </div>
          </div>

          <div className="prevention-section">
            <h3>How to Prevent It</h3>
            <ul className="prevention-list">
              {risks[expandedRisk].prevention.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="real-example">
            <h3>Real-World Example</h3>
            <p>{risks[expandedRisk].realExample}</p>
          </div>
        </div>
      )}

      <div className="mistakes-section">
        <h2>Common Beginner Mistakes & Costs</h2>
        <p>Here are the most common mistakes beginners make and how much they typically cost:</p>

        <div className="mistakes-table">
          <div className="table-header">
            <div className="col-mistake">Mistake</div>
            <div className="col-cost">Typical Cost</div>
            <div className="col-prevention">Prevention</div>
          </div>
          {commonMistakes.map((item, idx) => (
            <div key={idx} className="table-row">
              <div className="col-mistake">{item.mistake}</div>
              <div className="col-cost">{item.cost}</div>
              <div className="col-prevention">{item.prevention}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="recovery-section">
        <h2>Recovery Strategies</h2>
        <p>If you make a mistake, here's how to recover:</p>

        <div className="recovery-grid">
          {recoveryStrategies.map((item, idx) => (
            <div key={idx} className="recovery-card">
              <h3>{item.situation}</h3>
              <p className="strategy">{item.strategy}</p>
              <p className="timeline">Timeline: {item.timeline}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="budgeting-section">
        <h2>Smart Budgeting Tips</h2>
        <p>Protect yourself with smart budgeting practices:</p>

        <div className="budgeting-grid">
          {budgetingTips.map((item, idx) => (
            <div key={idx} className="budgeting-card">
              <div className="tip-number">{idx + 1}</div>
              <h3>{item.tip}</h3>
              <p>{item.description}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="red-flags-section">
        <h2>🚩 Red Flags to Watch For</h2>
        <div className="red-flags-grid">
          <div className="red-flag">
            <h3>Price Too Good to Be True</h3>
            <p>If a card is significantly cheaper than comps, it's likely counterfeit or misrepresented.</p>
          </div>
          <div className="red-flag">
            <h3>Seller Has No Feedback</h3>
            <p>New or unverified sellers are higher risk. Check feedback before buying.</p>
          </div>
          <div className="red-flag">
            <h3>Poor Photos</h3>
            <p>Sellers who won't provide clear photos are hiding something.</p>
          </div>
          <div className="red-flag">
            <h3>Pressure to Buy</h3>
            <p>Legitimate sellers don't pressure you. Take your time to decide.</p>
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

      <div className="checklist-section">
        <h2>Before You Buy: Safety Checklist</h2>
        <div className="safety-checklist">
          {SAFETY_ITEMS.map((item, i) => (
            <label className="checklist-item" key={i}>
              <input type="checkbox" checked={!!checked[i]} onChange={() => toggleSafety(i)} />
              <span>{item}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="key-takeaways">
        <h2>Key Takeaways</h2>
        <div className="takeaways-list">
          <div className="takeaway">
            <strong>1. Do Your Research</strong>
            <p>Always check comps before buying. It takes 5 minutes and saves hundreds.</p>
          </div>
          <div className="takeaway">
            <strong>2. Avoid Hype</strong>
            <p>Don't buy at peak hype. Wait for prices to settle.</p>
          </div>
          <div className="takeaway">
            <strong>3. Verify Authenticity</strong>
            <p>Counterfeits are a real risk. Buy from reputable sellers.</p>
          </div>
          <div className="takeaway">
            <strong>4. Account for All Costs</strong>
            <p>Don't forget fees, shipping, and taxes in your calculations.</p>
          </div>
          <div className="takeaway">
            <strong>5. Set a Budget</strong>
            <p>Decide how much you can afford to lose and stick to it.</p>
          </div>
          <div className="takeaway">
            <strong>6. Track Everything</strong>
            <p>Keep records of all purchases and sales for ROI tracking.</p>
          </div>
        </div>
      </div>

      <div className="related-guides" style={{ marginTop: '2rem', paddingTop: '1.25rem', borderTop: '1px solid var(--border)' }}>
        <h2>📚 Related guides</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.75rem' }}>
          {RELATED.map(r => (
            <button key={r.key} onClick={() => navigateToSection(r.key)}
              style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.5rem 0.85rem', cursor: 'pointer', fontSize: '0.85rem', color: 'var(--text)', fontWeight: 600 }}>
              {r.label} →
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
