import { useState } from 'react';
import './CardShowGuidePage.css';

export default function CardShowGuidePage() {
  const [expandedSection, setExpandedSection] = useState('inspection');

  const sections = {
    inspection: {
      title: 'Card Inspection Checklist',
      icon: '🔍',
      content: [
        {
          item: 'Check Card Centering',
          details: 'Look at borders - they should be even. Off-center cards grade lower.',
        },
        {
          item: 'Examine Corners',
          details: 'Look for wear, creases, or soft spots. Corners are first to show damage.',
        },
        {
          item: 'Inspect Edges',
          details: 'Check for chipping, wear, or discoloration along all four edges.',
        },
        {
          item: 'Look at Surface',
          details: 'Check for scratches, print spots, or surface wear under good lighting.',
        },
        {
          item: 'Verify Print Quality',
          details: 'Look for print lines, color registration issues, or ink spots.',
        },
        {
          item: 'Check for Alterations',
          details: 'Look for trimming, recoloring, or any signs of restoration.',
        },
      ],
    },
    negotiation: {
      title: 'Negotiation Tips',
      icon: '💬',
      content: [
        {
          item: 'Do Your Research',
          details: 'Know the market price before negotiating. Use comps from recent sales.',
        },
        {
          item: 'Start Low',
          details: 'Make an initial offer 10-20% below asking. Leave room for negotiation.',
        },
        {
          item: 'Bundle Deals',
          details: 'Offer to buy multiple cards for a discount. Dealers like volume.',
        },
        {
          item: 'Cash Advantage',
          details: 'Paying cash can get you 5-10% off. Dealers prefer immediate payment.',
        },
        {
          item: 'Be Respectful',
          details: 'Dealers are more willing to negotiate with respectful customers.',
        },
        {
          item: 'Know When to Walk',
          details: 'If price doesn\'t work, walk away. There are always other cards.',
        },
      ],
    },
    etiquette: {
      title: 'Show Etiquette',
      icon: '🤝',
      content: [
        {
          item: 'Handle Cards Carefully',
          details: 'Always ask before touching. Use clean hands or wear gloves.',
        },
        {
          item: 'Respect Dealer Time',
          details: 'Don\'t monopolize dealers during busy times. Come back when quieter.',
        },
        {
          item: 'Don\'t Haggle Excessively',
          details: 'One or two counter-offers is normal. Don\'t be unreasonable.',
        },
        {
          item: 'Respect Pricing',
          details: 'Understand dealers have overhead. Prices reflect their costs.',
        },
        {
          item: 'Be Honest',
          details: 'If you\'re not interested, say so. Don\'t waste dealer\'s time.',
        },
        {
          item: 'Follow Show Rules',
          details: 'Respect venue policies on photography, eating, and conduct.',
        },
      ],
    },
    scams: {
      title: 'Common Scams to Watch For',
      icon: '⚠️',
      content: [
        {
          item: 'Counterfeit Cards',
          details: 'Check print quality, card stock, and compare to known authentic examples.',
        },
        {
          item: 'Trimmed Cards',
          details: 'Look for uneven borders or edges that appear cut. Measure card size.',
        },
        {
          item: 'Recolored Cards',
          details: 'Check for color inconsistencies or areas that look artificially brightened.',
        },
        {
          item: 'Fake Autographs',
          details: 'Compare signature to known authentic examples. Look for inconsistencies.',
        },
        {
          item: 'Misrepresented Grades',
          details: 'Verify grading claims. Don\'t trust verbal grades - see the card.',
        },
        {
          item: 'Switched Cards',
          details: 'Verify serial numbers match. Don\'t accept cards in sealed slabs.',
        },
      ],
    },
    postshow: {
      title: 'Post-Show Checklist',
      icon: '✅',
      content: [
        {
          item: 'Verify Purchases',
          details: 'Check all cards match what you agreed to buy. Verify quantities.',
        },
        {
          item: 'Document Condition',
          details: 'Take photos of cards for your records. Note any issues.',
        },
        {
          item: 'Get Receipts',
          details: 'Keep all receipts and dealer contact info for warranty purposes.',
        },
        {
          item: 'Grade Cards',
          details: 'Consider grading high-value purchases within 30 days.',
        },
        {
          item: 'Update Portfolio',
          details: 'Add purchases to your portfolio tracker with purchase price and date.',
        },
        {
          item: 'Leave Feedback',
          details: 'Share your experience with dealers. Help the community.',
        },
      ],
    },
  };

  const toggleSection = (section) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  return (
    <div className="card-show-guide-page">
      <div className="page-header">
        <h1>🎪 Card Show Survival Guide</h1>
        <p>Master the art of buying at card shows with confidence and success</p>
      </div>

      <div className="intro-section">
        <div className="intro-card">
          <h3>Why Attend Card Shows?</h3>
          <ul>
            <li>Direct access to dealers and collectors</li>
            <li>Opportunity to negotiate prices</li>
            <li>See cards in person before buying</li>
            <li>Find rare and hard-to-find cards</li>
            <li>Network with other collectors</li>
            <li>Potential for great deals</li>
          </ul>
        </div>

        <div className="intro-card">
          <h3>What to Bring</h3>
          <ul>
            <li>Cash (dealers prefer it)</li>
            <li>Magnifying glass for inspection</li>
            <li>Price guide or phone for comps</li>
            <li>Notebook for notes</li>
            <li>Comfortable shoes</li>
            <li>Small backpack for purchases</li>
          </ul>
        </div>
      </div>

      <div className="sections-container">
        {Object.entries(sections).map(([key, section]) => (
          <div key={key} className="section-card">
            <div
              className="section-header"
              onClick={() => toggleSection(key)}
            >
              <div className="header-content">
                <span className="icon">{section.icon}</span>
                <h2>{section.title}</h2>
              </div>
              <span className="toggle-icon">
                {expandedSection === key ? '▼' : '▶'}
              </span>
            </div>

            {expandedSection === key && (
              <div className="section-content">
                <div className="checklist">
                  {section.content.map((item, idx) => (
                    <div key={idx} className="checklist-item">
                      <div className="item-header">
                        <input type="checkbox" id={`${key}-${idx}`} />
                        <label htmlFor={`${key}-${idx}`}>{item.item}</label>
                      </div>
                      <p className="item-details">{item.details}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="tips-section">
        <h3>💡 Pro Tips for Success</h3>
        <div className="tips-grid">
          <div className="tip-card">
            <h4>Arrive Early</h4>
            <p>Get there when doors open for first pick of inventory and less crowded conditions.</p>
          </div>

          <div className="tip-card">
            <h4>Compare Prices</h4>
            <p>Visit multiple dealers before buying. Prices vary significantly between vendors.</p>
          </div>

          <div className="tip-card">
            <h4>Ask Questions</h4>
            <p>Dealers are usually happy to discuss cards. Ask about provenance and condition.</p>
          </div>

          <div className="tip-card">
            <h4>Take Breaks</h4>
            <p>Shows are exhausting. Take breaks to avoid decision fatigue and impulse buys.</p>
          </div>

          <div className="tip-card">
            <h4>Set a Budget</h4>
            <p>Decide how much to spend before arriving. Stick to your budget.</p>
          </div>

          <div className="tip-card">
            <h4>Network</h4>
            <p>Talk to other collectors. You might find trading partners or get good tips.</p>
          </div>
        </div>
      </div>

      <div className="red-flags-section">
        <h3>🚩 Red Flags to Avoid</h3>
        <div className="red-flags-grid">
          <div className="flag-card">
            <span className="flag-icon">🚩</span>
            <h4>Too Good to Be True</h4>
            <p>If the price seems too low, it probably is. Be suspicious of deals that seem unrealistic.</p>
          </div>

          <div className="flag-card">
            <span className="flag-icon">🚩</span>
            <h4>Pressure to Buy</h4>
            <p>Avoid dealers who pressure you to buy quickly. Good deals will still be there tomorrow.</p>
          </div>

          <div className="flag-card">
            <span className="flag-icon">🚩</span>
            <h4>Won't Let You Inspect</h4>
            <p>Never buy a card you can't examine closely. Reputable dealers encourage inspection.</p>
          </div>

          <div className="flag-card">
            <span className="flag-icon">🚩</span>
            <h4>Vague Descriptions</h4>
            <p>Be wary of dealers who won't describe condition clearly or avoid specific details.</p>
          </div>

          <div className="flag-card">
            <span className="flag-icon">🚩</span>
            <h4>No Return Policy</h4>
            <p>Reputable dealers offer returns or guarantees. Avoid those who don't.</p>
          </div>

          <div className="flag-card">
            <span className="flag-icon">🚩</span>
            <h4>Inconsistent Pricing</h4>
            <p>If a dealer's prices don't match market comps, ask why. There should be a reason.</p>
          </div>
        </div>
      </div>

      <div className="action-buttons">
        <button className="btn btn-primary">📥 Download Checklist</button>
        <button className="btn btn-secondary">📍 Find Shows Near Me</button>
        <button className="btn btn-secondary">💾 Save Guide</button>
      </div>
    </div>
  );
}
