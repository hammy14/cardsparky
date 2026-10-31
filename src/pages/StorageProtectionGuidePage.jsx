import { useState } from 'react';
import './StorageProtectionGuidePage.css';

export default function StorageProtectionGuidePage() {
  const [expandedCategory, setExpandedCategory] = useState('sleeves');

  const storageGuide = {
    sleeves: {
      title: 'Card Sleeves',
      icon: '🛡️',
      items: [
        {
          name: 'Penny Sleeves',
          description: 'Basic, affordable plastic sleeves for bulk storage',
          pros: ['Very cheap', 'Good for bulk storage', 'Easy to use'],
          cons: ['Can trap moisture', 'Not archival quality', 'Cards can shift inside'],
          bestFor: 'Bulk commons, practice cards',
          cost: '$0.01-0.03 per sleeve'
        },
        {
          name: 'Standard Sleeves',
          description: 'Mid-range sleeves with better protection than penny sleeves',
          pros: ['Better fit', 'Reduced moisture risk', 'Affordable'],
          cons: ['Still not archival', 'Can wear over time'],
          bestFor: 'Regular collection storage',
          cost: '$0.05-0.10 per sleeve'
        },
        {
          name: 'Premium/Archival Sleeves',
          description: 'High-quality sleeves designed for long-term preservation',
          pros: ['Archival quality', 'Acid-free', 'Best protection', 'Minimal PVC'],
          cons: ['More expensive', 'Overkill for commons'],
          bestFor: 'Valuable cards, long-term storage',
          cost: '$0.15-0.30 per sleeve'
        }
      ]
    },
    topLoaders: {
      title: 'Top Loaders',
      icon: '📦',
      items: [
        {
          name: 'Standard Top Loaders',
          description: 'Rigid plastic holders that fit over sleeved cards',
          pros: ['Excellent protection', 'Prevents bending', 'Easy to view card'],
          cons: ['Takes up space', 'Can be tight on thick cards'],
          bestFor: 'Display, valuable cards, shipping',
          cost: '$0.10-0.20 each'
        },
        {
          name: 'Magnetic Top Loaders',
          description: 'Top loaders with magnetic closure for extra security',
          pros: ['Secure closure', 'Professional look', 'Great for display'],
          cons: ['More expensive', 'Magnetic field concerns for some'],
          bestFor: 'Premium cards, display cases',
          cost: '$0.30-0.50 each'
        },
        {
          name: 'One-Touch Holders',
          description: 'Rigid holders with snap closure, popular for graded cards',
          pros: ['Very secure', 'Professional appearance', 'UV protection available'],
          cons: ['Expensive', 'Overkill for raw cards'],
          bestFor: 'Graded cards, premium display',
          cost: '$0.50-1.00 each'
        }
      ]
    },
    boxes: {
      title: 'Storage Boxes',
      icon: '📚',
      items: [
        {
          name: 'Cardboard Storage Boxes',
          description: 'Standard boxes designed for card storage',
          pros: ['Affordable', 'Stackable', 'Good for bulk storage'],
          cons: ['Not archival', 'Can absorb moisture', 'Deteriorates over time'],
          bestFor: 'Temporary storage, bulk commons',
          cost: '$2-5 per box'
        },
        {
          name: 'Plastic Storage Boxes',
          description: 'Durable plastic containers with lids',
          pros: ['Moisture resistant', 'Durable', 'Stackable', 'Reusable'],
          cons: ['Can be expensive', 'Takes up space'],
          bestFor: 'Long-term storage, climate control',
          cost: '$5-15 per box'
        },
        {
          name: 'Archival Storage Boxes',
          description: 'Premium boxes made from acid-free materials',
          pros: ['Archival quality', 'Best preservation', 'Professional'],
          cons: ['Most expensive', 'Overkill for most collections'],
          bestFor: 'Valuable collections, museum-quality storage',
          cost: '$10-30 per box'
        }
      ]
    },
    shipping: {
      title: 'Shipping & Protection',
      icon: '📮',
      items: [
        {
          name: 'Card Savers',
          description: 'Thin rigid holders for shipping individual cards',
          pros: ['Lightweight', 'Affordable', 'Good for single cards'],
          cons: ['Limited protection', 'Not for high-value cards'],
          bestFor: 'Shipping commons, low-value cards',
          cost: '$0.05-0.15 each'
        },
        {
          name: 'Team Bags',
          description: 'Resealable bags for organizing and storing cards',
          pros: ['Cheap', 'Good for organization', 'Moisture barrier'],
          cons: ['Not rigid protection', 'Can be tight'],
          bestFor: 'Organization, bulk storage',
          cost: '$0.01-0.05 per bag'
        },
        {
          name: 'Bubble Mailers',
          description: 'Padded envelopes for safe card shipping',
          pros: ['Affordable', 'Good cushioning', 'Professional'],
          cons: ['Not trackable', 'Can get lost'],
          bestFor: 'Shipping cards, low-value items',
          cost: '$0.50-1.50 each'
        },
        {
          name: 'Tracked Boxes',
          description: 'Rigid boxes with tracking for high-value shipments',
          pros: ['Trackable', 'Insurable', 'Professional', 'Maximum protection'],
          cons: ['Expensive', 'Overkill for low-value cards'],
          bestFor: 'High-value cards, graded cards, expensive shipments',
          cost: '$5-15 per shipment'
        }
      ]
    },
    environment: {
      title: 'Storage Environment',
      icon: '🌡️',
      items: [
        {
          name: 'Temperature Control',
          description: 'Maintain consistent temperature for card preservation',
          pros: ['Prevents warping', 'Slows deterioration', 'Protects print quality'],
          cons: ['Requires climate control', 'Can be expensive'],
          bestFor: 'Valuable collections, long-term storage',
          ideal: '65-70°F (18-21°C)'
        },
        {
          name: 'Humidity Control',
          description: 'Keep humidity levels stable to prevent moisture damage',
          pros: ['Prevents mold', 'Reduces warping', 'Protects surface'],
          cons: ['Requires monitoring', 'May need dehumidifier'],
          bestFor: 'All collections, especially in humid climates',
          ideal: '40-50% relative humidity'
        },
        {
          name: 'Light Protection',
          description: 'Minimize light exposure to prevent fading',
          pros: ['Preserves color', 'Protects print quality', 'Maintains value'],
          cons: ['Requires dark storage', 'Limits display options'],
          bestFor: 'Valuable cards, long-term storage',
          recommendation: 'Store in dark closet or cabinet'
        },
        {
          name: 'Pest Prevention',
          description: 'Protect cards from insects and rodents',
          pros: ['Prevents damage', 'Protects investment', 'Peace of mind'],
          cons: ['Requires vigilance', 'May need pest control'],
          bestFor: 'All collections',
          recommendation: 'Sealed containers, regular inspection'
        }
      ]
    }
  };

  const bestPractices = [
    {
      title: 'The Sleeve + Top Loader Combo',
      description: 'For valuable cards: Use archival sleeve + top loader for maximum protection',
      icon: '⭐'
    },
    {
      title: 'Organize by Sport & Year',
      description: 'Keep cards organized so you can find them quickly and assess your collection',
      icon: '📋'
    },
    {
      title: 'Inventory Your Collection',
      description: 'Document what you have, where it is, and its condition for insurance purposes',
      icon: '📝'
    },
    {
      title: 'Climate Control Matters',
      description: 'Consistent temperature and humidity prevent warping, fading, and mold',
      icon: '🌡️'
    },
    {
      title: 'Avoid Basement Storage',
      description: 'Basements are prone to moisture, temperature swings, and pests',
      icon: '❌'
    },
    {
      title: 'Use Acid-Free Materials',
      description: 'Acid-free sleeves and boxes prevent chemical deterioration over time',
      icon: '✅'
    }
  ];

  const costComparison = [
    { method: 'Budget (Penny sleeves + cardboard box)', perCard: '$0.02-0.05', bestFor: 'Commons, bulk storage' },
    { method: 'Standard (Standard sleeves + plastic box)', perCard: '$0.10-0.20', bestFor: 'Regular collection' },
    { method: 'Premium (Archival sleeves + top loaders)', perCard: '$0.30-0.50', bestFor: 'Valuable cards' },
    { method: 'Museum Quality (Archival everything)', perCard: '$1.00+', bestFor: 'Investment collection' }
  ];

  return (
    <div className="storage-protection-guide">
      <div className="guide-header">
        <h1>Storage & Protection Guide</h1>
        <p>Learn how to properly store and protect your card collection for long-term preservation</p>
      </div>

      <div className="best-practices-section">
        <h2>Best Practices at a Glance</h2>
        <div className="practices-grid">
          {bestPractices.map((practice, idx) => (
            <div key={idx} className="practice-card">
              <div className="practice-icon">{practice.icon}</div>
              <h3>{practice.title}</h3>
              <p>{practice.description}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="storage-categories">
        <h2>Storage Solutions</h2>
        <div className="category-tabs">
          {Object.entries(storageGuide).map(([key, category]) => (
            <button
              key={key}
              className={`category-tab ${expandedCategory === key ? 'active' : ''}`}
              onClick={() => setExpandedCategory(key)}
            >
              <span className="tab-icon">{category.icon}</span>
              <span className="tab-label">{category.title}</span>
            </button>
          ))}
        </div>

        <div className="category-content">
          {storageGuide[expandedCategory] && (
            <>
              <h3>{storageGuide[expandedCategory].title}</h3>
              <div className="items-grid">
                {storageGuide[expandedCategory].items.map((item, idx) => (
                  <div key={idx} className="storage-item">
                    <h4>{item.name}</h4>
                    <p className="description">{item.description}</p>
                    
                    {item.pros && (
                      <div className="pros">
                        <strong>✅ Pros:</strong>
                        <ul>
                          {item.pros.map((pro, i) => <li key={i}>{pro}</li>)}
                        </ul>
                      </div>
                    )}
                    
                    {item.cons && (
                      <div className="cons">
                        <strong>⚠️ Cons:</strong>
                        <ul>
                          {item.cons.map((con, i) => <li key={i}>{con}</li>)}
                        </ul>
                      </div>
                    )}
                    
                    {item.bestFor && <p className="best-for"><strong>Best for:</strong> {item.bestFor}</p>}
                    {item.cost && <p className="cost"><strong>Cost:</strong> {item.cost}</p>}
                    {item.ideal && <p className="ideal"><strong>Ideal:</strong> {item.ideal}</p>}
                    {item.recommendation && <p className="recommendation"><strong>Recommendation:</strong> {item.recommendation}</p>}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="cost-comparison-section">
        <h2>Storage Cost Comparison</h2>
        <div className="comparison-table">
          <div className="table-header">
            <div className="col-method">Storage Method</div>
            <div className="col-cost">Cost Per Card</div>
            <div className="col-best">Best For</div>
          </div>
          {costComparison.map((row, idx) => (
            <div key={idx} className="table-row">
              <div className="col-method">{row.method}</div>
              <div className="col-cost">{row.perCard}</div>
              <div className="col-best">{row.bestFor}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="shipping-tips-section">
        <h2>Safe Shipping Tips</h2>
        <div className="tips-list">
          <div className="tip">
            <h4>📦 For Low-Value Cards ($1-10)</h4>
            <p>Use penny sleeve + team bag + bubble mailer. Cost-effective and adequate protection.</p>
          </div>
          <div className="tip">
            <h4>💎 For Mid-Value Cards ($10-100)</h4>
            <p>Use archival sleeve + top loader + bubble mailer. Better protection for valuable cards.</p>
          </div>
          <div className="tip">
            <h4>🏆 For High-Value Cards ($100+)</h4>
            <p>Use archival sleeve + one-touch holder + tracked box with insurance. Maximum protection and accountability.</p>
          </div>
          <div className="tip">
            <h4>📸 Always Include Photos</h4>
            <p>Take clear photos of the card before shipping for documentation and dispute resolution.</p>
          </div>
          <div className="tip">
            <h4>✍️ Use Tracking & Insurance</h4>
            <p>For cards over $50, always use tracked shipping and purchase insurance to protect your investment.</p>
          </div>
          <div className="tip">
            <h4>🎯 Pack Securely</h4>
            <p>Use plenty of padding, tape the top loader to prevent sliding, and reinforce the package.</p>
          </div>
        </div>
      </div>

      <div className="storage-checklist">
        <h2>Storage Setup Checklist</h2>
        <div className="checklist">
          <label className="checklist-item">
            <input type="checkbox" />
            <span>Choose appropriate sleeves for your collection value</span>
          </label>
          <label className="checklist-item">
            <input type="checkbox" />
            <span>Get top loaders for valuable cards</span>
          </label>
          <label className="checklist-item">
            <input type="checkbox" />
            <span>Select storage boxes (plastic for long-term)</span>
          </label>
          <label className="checklist-item">
            <input type="checkbox" />
            <span>Organize cards by sport, year, or player</span>
          </label>
          <label className="checklist-item">
            <input type="checkbox" />
            <span>Find a cool, dry storage location</span>
          </label>
          <label className="checklist-item">
            <input type="checkbox" />
            <span>Monitor temperature and humidity</span>
          </label>
          <label className="checklist-item">
            <input type="checkbox" />
            <span>Keep collection away from direct sunlight</span>
          </label>
          <label className="checklist-item">
            <input type="checkbox" />
            <span>Document your collection for insurance</span>
          </label>
          <label className="checklist-item">
            <input type="checkbox" />
            <span>Test shipping method with low-value card first</span>
          </label>
        </div>
      </div>
    </div>
  );
}
