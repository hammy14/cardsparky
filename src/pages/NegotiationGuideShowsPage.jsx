import React, { useState } from 'react';
import './NegotiationGuideShowsPage.css';

function NegotiationGuideShowsPage() {
  const [expandedSection, setExpandedSection] = useState('overview');

  const negotiationPrinciples = [
    {
      principle: 'Do Your Research',
      description: 'Know the market value before negotiating',
      tips: [
        'Check recent sold listings on eBay',
        'Review 130point and other price guides',
        'Know the card\'s condition and grade',
        'Understand current market trends'
      ]
    },
    {
      principle: 'Build Rapport',
      description: 'Establish a friendly relationship with the seller',
      tips: [
        'Start with genuine compliments about their inventory',
        'Ask questions about their collecting experience',
        'Show genuine interest in their cards',
        'Be respectful and professional'
      ]
    },
    {
      principle: 'Start Low, But Reasonable',
      description: 'Make an opening offer that\'s low but not insulting',
      tips: [
        'Offer 10-20% below asking price',
        'Justify your offer with market data',
        'Avoid extreme lowballs',
        'Be prepared to explain your reasoning'
      ]
    },
    {
      principle: 'Listen More Than You Talk',
      description: 'Understand the seller\'s perspective and motivations',
      tips: [
        'Ask open-ended questions',
        'Listen to their reasoning for pricing',
        'Understand their collecting goals',
        'Find common ground'
      ]
    },
    {
      principle: 'Look for Win-Win Solutions',
      description: 'Find deals that benefit both parties',
      tips: [
        'Bundle multiple cards for discounts',
        'Offer cash for immediate payment',
        'Suggest payment plans if appropriate',
        'Consider trade-ins or exchanges'
      ]
    },
    {
      principle: 'Know When to Walk Away',
      description: 'Don\'t overpay just to make a deal',
      tips: [
        'Set your maximum price beforehand',
        'Stick to your budget',
        'Don\'t get emotionally attached',
        'Remember there will be other cards'
      ]
    }
  ];

  const negotiationTactics = [
    {
      tactic: 'The Inspection Technique',
      description: 'Carefully examine the card and point out minor flaws',
      example: 'I notice some light corner wear. Would you consider $X instead of $Y?',
      effectiveness: 'High',
      caution: 'Be honest - don\'t exaggerate flaws'
    },
    {
      tactic: 'The Comparison Approach',
      description: 'Reference similar cards at lower prices',
      example: 'I saw a similar card in better condition for $X last week',
      effectiveness: 'High',
      caution: 'Have proof ready if challenged'
    },
    {
      tactic: 'The Bundle Strategy',
      description: 'Offer to buy multiple cards for a package discount',
      example: 'I\'ll take all three cards for $X total',
      effectiveness: 'Very High',
      caution: 'Make sure the bundle makes sense'
    },
    {
      tactic: 'The Cash Offer',
      description: 'Offer immediate payment in cash for a discount',
      example: 'I have cash right now. Can you do $X?',
      effectiveness: 'High',
      caution: 'Only use if you actually have cash'
    },
    {
      tactic: 'The Relationship Building',
      description: 'Establish rapport and suggest future business',
      example: 'I love your inventory. I\'ll be back next month. Can we work on the price?',
      effectiveness: 'Medium',
      caution: 'Only works if you\'re genuine'
    },
    {
      tactic: 'The Patience Play',
      description: 'Wait until the end of the show when sellers are tired',
      example: 'Come back to the booth in the last hour',
      effectiveness: 'Medium',
      caution: 'Sellers know this tactic too'
    }
  ];

  const commonScenarios = [
    {
      scenario: 'Seller Won\'t Budge on Price',
      approach: [
        'Ask what\'s driving their price',
        'Offer to buy multiple cards',
        'Ask about payment options',
        'Get their contact info for future deals',
        'Move on gracefully'
      ]
    },
    {
      scenario: 'Card Has Hidden Damage',
      approach: [
        'Point out the damage respectfully',
        'Ask if they were aware of it',
        'Suggest a fair price reduction',
        'Offer to walk away if needed',
        'Don\'t be accusatory'
      ]
    },
    {
      scenario: 'Multiple Buyers Interested',
      approach: [
        'Make your best offer quickly',
        'Show you\'re serious with cash',
        'Don\'t get into bidding war',
        'Know your maximum price',
        'Be willing to lose the card'
      ]
    },
    {
      scenario: 'Seller Seems Desperate to Sell',
      approach: [
        'Be respectful of their situation',
        'Don\'t take advantage',
        'Offer fair prices',
        'Build long-term relationship',
        'Maintain your integrity'
      ]
    },
    {
      scenario: 'You\'re Interested But Unsure',
      approach: [
        'Ask for time to think',
        'Get their contact information',
        'Research the card later',
        'Follow up if interested',
        'Don\'t rush into bad deals'
      ]
    }
  ];

  const redFlags = [
    'Seller won\'t let you inspect the card closely',
    'Card looks different in person than in photos',
    'Seller is evasive about the card\'s condition',
    'Price is significantly lower than market value',
    'Seller is pushy or aggressive',
    'Card has obvious damage not mentioned',
    'Seller won\'t provide any guarantees',
    'Card feels too good to be true'
  ];

  const negotiationTips = [
    {
      tip: 'Bring a Price Guide',
      benefit: 'Reference current market prices during negotiation'
    },
    {
      tip: 'Have Cash Ready',
      benefit: 'Sellers often discount for immediate payment'
    },
    {
      tip: 'Know Your Budget',
      benefit: 'Prevents overspending and emotional purchases'
    },
    {
      tip: 'Inspect Carefully',
      benefit: 'Identify flaws to justify lower offers'
    },
    {
      tip: 'Be Friendly',
      benefit: 'Sellers are more willing to negotiate with nice people'
    },
    {
      tip: 'Ask Questions',
      benefit: 'Understand seller\'s perspective and motivations'
    },
    {
      tip: 'Don\'t Rush',
      benefit: 'Take time to make good decisions'
    },
    {
      tip: 'Get Contact Info',
      benefit: 'Build relationships for future deals'
    }
  ];

  return (
    <div className="negotiation-guide-page">
      <div className="page-header">
        <h1>Negotiation Guide for Shows</h1>
        <p className="subtitle">Master the art of negotiating fair prices at card shows</p>
      </div>

      {/* Overview Section */}
      <section className="guide-section">
        <div className="section-header" onClick={() => setExpandedSection(expandedSection === 'overview' ? '' : 'overview')}>
          <h2>💬 Negotiation Overview</h2>
          <span className="toggle-icon">{expandedSection === 'overview' ? '▼' : '▶'}</span>
        </div>
        {expandedSection === 'overview' && (
          <div className="section-content">
            <p>Negotiation is a key skill for card show success. Most dealers expect negotiation and have built-in margins for haggling. This guide teaches you how to negotiate respectfully while getting fair prices.</p>
            
            <div className="overview-grid">
              <div className="overview-card">
                <h3>🎯 Goal</h3>
                <p>Get fair prices while maintaining respect</p>
              </div>
              <div className="overview-card">
                <h3>🤝 Approach</h3>
                <p>Build relationships, not just transactions</p>
              </div>
              <div className="overview-card">
                <h3>💰 Benefit</h3>
                <p>Save 10-30% on average purchases</p>
              </div>
              <div className="overview-card">
                <h3>⚖️ Balance</h3>
                <p>Fair deals for both buyer and seller</p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Negotiation Principles */}
      <section className="guide-section">
        <div className="section-header" onClick={() => setExpandedSection(expandedSection === 'principles' ? '' : 'principles')}>
          <h2>📋 Core Negotiation Principles</h2>
          <span className="toggle-icon">{expandedSection === 'principles' ? '▼' : '▶'}</span>
        </div>
        {expandedSection === 'principles' && (
          <div className="section-content">
            <div className="principles-grid">
              {negotiationPrinciples.map((item, idx) => (
                <div key={idx} className="principle-card">
                  <h3>{item.principle}</h3>
                  <p className="principle-desc">{item.description}</p>
                  <ul className="tips-list">
                    {item.tips.map((tip, tipIdx) => (
                      <li key={tipIdx}>{tip}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Negotiation Tactics */}
      <section className="guide-section">
        <div className="section-header" onClick={() => setExpandedSection(expandedSection === 'tactics' ? '' : 'tactics')}>
          <h2>🎲 Negotiation Tactics</h2>
          <span className="toggle-icon">{expandedSection === 'tactics' ? '▼' : '▶'}</span>
        </div>
        {expandedSection === 'tactics' && (
          <div className="section-content">
            <div className="tactics-grid">
              {negotiationTactics.map((item, idx) => (
                <div key={idx} className="tactic-card">
                  <h3>{item.tactic}</h3>
                  <p className="tactic-desc">{item.description}</p>
                  <div className="tactic-example">
                    <strong>Example:</strong> "{item.example}"
                  </div>
                  <div className="tactic-meta">
                    <span className="effectiveness">Effectiveness: {item.effectiveness}</span>
                    <span className="caution">⚠️ {item.caution}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Common Scenarios */}
      <section className="guide-section">
        <div className="section-header" onClick={() => setExpandedSection(expandedSection === 'scenarios' ? '' : 'scenarios')}>
          <h2>🎬 Common Scenarios</h2>
          <span className="toggle-icon">{expandedSection === 'scenarios' ? '▼' : '▶'}</span>
        </div>
        {expandedSection === 'scenarios' && (
          <div className="section-content">
            <div className="scenarios-grid">
              {commonScenarios.map((item, idx) => (
                <div key={idx} className="scenario-card">
                  <h3>{item.scenario}</h3>
                  <ol className="approach-list">
                    {item.approach.map((step, stepIdx) => (
                      <li key={stepIdx}>{step}</li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Red Flags */}
      <section className="guide-section">
        <div className="section-header" onClick={() => setExpandedSection(expandedSection === 'redflags' ? '' : 'redflags')}>
          <h2>🚩 Red Flags to Watch For</h2>
          <span className="toggle-icon">{expandedSection === 'redflags' ? '▼' : '▶'}</span>
        </div>
        {expandedSection === 'redflags' && (
          <div className="section-content">
            <div className="red-flags-list">
              {redFlags.map((flag, idx) => (
                <div key={idx} className="red-flag-item">
                  <span className="flag-icon">⚠️</span>
                  <span className="flag-text">{flag}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Practical Tips */}
      <section className="guide-section">
        <div className="section-header" onClick={() => setExpandedSection(expandedSection === 'tips' ? '' : 'tips')}>
          <h2>💡 Practical Negotiation Tips</h2>
          <span className="toggle-icon">{expandedSection === 'tips' ? '▼' : '▶'}</span>
        </div>
        {expandedSection === 'tips' && (
          <div className="section-content">
            <div className="tips-grid">
              {negotiationTips.map((item, idx) => (
                <div key={idx} className="tip-card">
                  <h4>{item.tip}</h4>
                  <p>{item.benefit}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Negotiation Etiquette */}
      <section className="guide-section">
        <div className="section-header" onClick={() => setExpandedSection(expandedSection === 'etiquette' ? '' : 'etiquette')}>
          <h2>🎩 Negotiation Etiquette</h2>
          <span className="toggle-icon">{expandedSection === 'etiquette' ? '▼' : '▶'}</span>
        </div>
        {expandedSection === 'etiquette' && (
          <div className="section-content">
            <div className="etiquette-grid">
              <div className="etiquette-card">
                <h3>✅ DO</h3>
                <ul>
                  <li>Be respectful and professional</li>
                  <li>Ask permission before handling cards</li>
                  <li>Use price guides as reference</li>
                  <li>Negotiate in good faith</li>
                  <li>Accept rejection gracefully</li>
                  <li>Build long-term relationships</li>
                  <li>Pay what you agree to</li>
                  <li>Thank the seller</li>
                </ul>
              </div>
              <div className="etiquette-card">
                <h3>❌ DON'T</h3>
                <ul>
                  <li>Be rude or disrespectful</li>
                  <li>Handle cards without permission</li>
                  <li>Make unreasonable offers</li>
                  <li>Negotiate in bad faith</li>
                  <li>Insult the seller or cards</li>
                  <li>Waste the seller's time</li>
                  <li>Renege on agreed prices</li>
                  <li>Spread negative rumors</li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Success Stories */}
      <section className="guide-section">
        <div className="section-header" onClick={() => setExpandedSection(expandedSection === 'stories' ? '' : 'stories')}>
          <h2>📖 Success Stories</h2>
          <span className="toggle-icon">{expandedSection === 'stories' ? '▼' : '▶'}</span>
        </div>
        {expandedSection === 'stories' && (
          <div className="section-content">
            <div className="stories-grid">
              <div className="story-card">
                <h3>The Bundle Deal</h3>
                <p>Buyer found 3 cards they wanted at $50 each. Instead of negotiating each separately, they offered $120 for all three. Seller agreed, saving the buyer $30 (20%).</p>
              </div>
              <div className="story-card">
                <h3>The Relationship Builder</h3>
                <p>Buyer spent time chatting with a dealer, learned about their collecting history, and built rapport. When they asked about a $200 card, the dealer offered $160 because they liked the buyer.</p>
              </div>
              <div className="story-card">
                <h3>The Research Win</h3>
                <p>Buyer brought a price guide showing a similar card sold for $80. Seller was asking $120. After showing the data, they agreed on $95, a fair compromise.</p>
              </div>
              <div className="story-card">
                <h3>The Cash Advantage</h3>
                <p>Buyer offered cash for a $150 card instead of credit card. Seller appreciated the immediate payment and offered $130, saving the buyer $20.</p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Quick Checklist */}
      <section className="guide-section">
        <div className="section-header" onClick={() => setExpandedSection(expandedSection === 'checklist' ? '' : 'checklist')}>
          <h2>✅ Pre-Negotiation Checklist</h2>
          <span className="toggle-icon">{expandedSection === 'checklist' ? '▼' : '▶'}</span>
        </div>
        {expandedSection === 'checklist' && (
          <div className="section-content">
            <div className="checklist">
              <div className="checklist-item">
                <input type="checkbox" id="check1" />
                <label htmlFor="check1">Research current market prices</label>
              </div>
              <div className="checklist-item">
                <input type="checkbox" id="check2" />
                <label htmlFor="check2">Know the card's condition and grade</label>
              </div>
              <div className="checklist-item">
                <input type="checkbox" id="check3" />
                <label htmlFor="check3">Set your maximum price</label>
              </div>
              <div className="checklist-item">
                <input type="checkbox" id="check4" />
                <label htmlFor="check4">Bring cash and price guides</label>
              </div>
              <div className="checklist-item">
                <input type="checkbox" id="check5" />
                <label htmlFor="check5">Plan your opening offer (10-20% below asking)</label>
              </div>
              <div className="checklist-item">
                <input type="checkbox" id="check6" />
                <label htmlFor="check6">Prepare to walk away if needed</label>
              </div>
              <div className="checklist-item">
                <input type="checkbox" id="check7" />
                <label htmlFor="check7">Plan to build relationships</label>
              </div>
              <div className="checklist-item">
                <input type="checkbox" id="check8" />
                <label htmlFor="check8">Bring business cards or contact info</label>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export default NegotiationGuideShowsPage;
