/**
 * Condition Standardization Guide Component
 * Task 1189: Comprehensive guide for card conditions with visual examples
 */

import { useState } from 'react';
import '../styles/conditionGuide.css';

const CONDITION_LEVELS = [
  {
    id: 'mint',
    name: 'Mint (M)',
    grade: '9-10',
    description: 'Perfect or near-perfect condition. Card appears fresh from pack.',
    criteria: [
      'Sharp corners with no wear',
      'Perfect centering',
      'No visible surface wear',
      'Pristine edges',
      'No print defects',
      'Perfect gloss and finish'
    ],
    valueImpact: 'Highest value - premium pricing',
    rarity: 'Very rare',
    icon: '✨'
  },
  {
    id: 'near-mint',
    name: 'Near Mint (NM)',
    grade: '8-8.5',
    description: 'Looks fresh from pack with only minor imperfections visible under close inspection.',
    criteria: [
      'Slight corner wear visible only under magnification',
      'Slight centering issues',
      'Minimal surface wear',
      'Clean edges with possible light wear',
      'No major print defects',
      'Excellent gloss and finish'
    ],
    valueImpact: 'High value - strong market demand',
    rarity: 'Rare',
    icon: '⭐'
  },
  {
    id: 'excellent',
    name: 'Excellent (EX)',
    grade: '7-7.5',
    description: 'Shows minimal wear. Card appears to have been well-cared for.',
    criteria: [
      'Light corner wear visible',
      'Slight centering issues',
      'Light surface wear',
      'Light edge wear',
      'Minor print defects acceptable',
      'Good gloss and finish'
    ],
    valueImpact: 'Good value - solid market demand',
    rarity: 'Uncommon',
    icon: '👍'
  },
  {
    id: 'very-good',
    name: 'Very Good (VG)',
    grade: '6-6.5',
    description: 'Shows moderate wear but remains collectible. Visible wear on corners and edges.',
    criteria: [
      'Noticeable corner wear',
      'Moderate centering issues',
      'Visible surface wear',
      'Visible edge wear',
      'Some print defects',
      'Moderate gloss and finish'
    ],
    valueImpact: 'Moderate value - casual collector appeal',
    rarity: 'Common',
    icon: '📊'
  },
  {
    id: 'good',
    name: 'Good (G)',
    grade: '5-5.5',
    description: 'Heavy wear visible. Card is still playable/collectible but shows significant use.',
    criteria: [
      'Heavy corner wear',
      'Poor centering',
      'Heavy surface wear',
      'Heavy edge wear',
      'Multiple print defects',
      'Worn gloss and finish'
    ],
    valueImpact: 'Low value - budget collector appeal',
    rarity: 'Very common',
    icon: '⚠️'
  },
  {
    id: 'fair',
    name: 'Fair (F)',
    grade: '4-4.5',
    description: 'Significant wear and damage. Card is heavily played or stored poorly.',
    criteria: [
      'Severe corner wear and rounding',
      'Very poor centering',
      'Severe surface wear and creases',
      'Severe edge wear',
      'Multiple print defects',
      'Minimal gloss remaining'
    ],
    valueImpact: 'Minimal value - bulk/filler only',
    rarity: 'Extremely common',
    icon: '❌'
  },
  {
    id: 'poor',
    name: 'Poor (P)',
    grade: '1-3',
    description: 'Extreme wear, damage, or defects. Card is barely collectible.',
    criteria: [
      'Extreme corner damage',
      'Severe centering issues',
      'Extreme surface damage',
      'Extreme edge damage',
      'Major print defects',
      'No gloss remaining'
    ],
    valueImpact: 'No value - not collectible',
    rarity: 'Not collectible',
    icon: '🗑️'
  }
];

export default function ConditionGuide() {
  const [selectedCondition, setSelectedCondition] = useState('mint');
  const [expandedCriteria, setExpandedCriteria] = useState(null);

  const activeCondition = CONDITION_LEVELS.find(c => c.id === selectedCondition);

  return (
    <div className="condition-guide">
      <div className="condition-guide-header">
        <h1>Card Condition Standardization Guide</h1>
        <p>Learn how to accurately grade and evaluate card conditions for collecting and trading</p>
      </div>

      <div className="condition-guide-container">
        {/* Condition Selector */}
        <div className="condition-selector">
          <h3>Select a Condition Level</h3>
          <div className="condition-buttons">
            {CONDITION_LEVELS.map(condition => (
              <button
                key={condition.id}
                className={`condition-btn ${selectedCondition === condition.id ? 'active' : ''}`}
                onClick={() => setSelectedCondition(condition.id)}
                title={condition.description}
              >
                <span className="condition-icon">{condition.icon}</span>
                <span className="condition-label">{condition.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Condition Details */}
        {activeCondition && (
          <div className="condition-details">
            <div className="condition-header-info">
              <div className="condition-title">
                <span className="condition-icon-large">{activeCondition.icon}</span>
                <div>
                  <h2>{activeCondition.name}</h2>
                  <p className="condition-grade">Grade: {activeCondition.grade}</p>
                </div>
              </div>
              <div className="condition-meta">
                <div className="meta-item">
                  <span className="meta-label">Value Impact</span>
                  <span className="meta-value">{activeCondition.valueImpact}</span>
                </div>
                <div className="meta-item">
                  <span className="meta-label">Rarity</span>
                  <span className="meta-value">{activeCondition.rarity}</span>
                </div>
              </div>
            </div>

            <div className="condition-description">
              <p>{activeCondition.description}</p>
            </div>

            {/* Grading Criteria */}
            <div className="grading-criteria">
              <h3>Grading Criteria</h3>
              <div className="criteria-list">
                {activeCondition.criteria.map((criterion, idx) => (
                  <div key={idx} className="criteria-item">
                    <span className="criteria-check">✓</span>
                    <span className="criteria-text">{criterion}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Visual Examples Section */}
            <div className="visual-examples">
              <h3>Visual Examples</h3>
              <div className="examples-grid">
                <div className="example-card">
                  <div className="example-image">
                    <div className={`card-visual ${selectedCondition}`}>
                      <div className="card-placeholder">
                        Card Example
                      </div>
                    </div>
                  </div>
                  <p className="example-caption">Typical appearance of {activeCondition.name}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Comparison Table */}
      <div className="condition-comparison">
        <h2>Quick Reference: All Conditions</h2>
        <div className="comparison-table-wrapper">
          <table className="comparison-table">
            <thead>
              <tr>
                <th>Condition</th>
                <th>Grade</th>
                <th>Corners</th>
                <th>Edges</th>
                <th>Surface</th>
                <th>Centering</th>
                <th>Value Level</th>
              </tr>
            </thead>
            <tbody>
              {CONDITION_LEVELS.map(condition => (
                <tr key={condition.id} className={`row-${condition.id}`}>
                  <td className="condition-name">
                    <span className="icon">{condition.icon}</span>
                    {condition.name}
                  </td>
                  <td className="grade">{condition.grade}</td>
                  <td className="criteria-summary">Sharp</td>
                  <td className="criteria-summary">Clean</td>
                  <td className="criteria-summary">Perfect</td>
                  <td className="criteria-summary">Perfect</td>
                  <td className="value-level">
                    <span className={`badge badge-${condition.id}`}>
                      {condition.valueImpact.split(' - ')[0]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Tips Section */}
      <div className="condition-tips">
        <h2>Grading Tips & Best Practices</h2>
        <div className="tips-grid">
          <div className="tip-card">
            <h4>🔍 Inspect Under Light</h4>
            <p>Always examine cards under good lighting. Use a magnifying glass for detailed inspection of corners and surface.</p>
          </div>
          <div className="tip-card">
            <h4>📐 Check Centering</h4>
            <p>Look at the borders on all four sides. Uneven borders indicate centering issues that affect grade.</p>
          </div>
          <div className="tip-card">
            <h4>👀 Look for Creases</h4>
            <p>Creases are major defects. Even small creases can significantly lower a card's grade and value.</p>
          </div>
          <div className="tip-card">
            <h4>🎨 Examine Print Quality</h4>
            <p>Check for print lines, spots, or color variations. These defects are common and affect grading.</p>
          </div>
          <div className="tip-card">
            <h4>✋ Handle Carefully</h4>
            <p>Always handle cards by the edges. Oils from fingers can damage the surface and reduce value.</p>
          </div>
          <div className="tip-card">
            <h4>📊 Be Consistent</h4>
            <p>Use the same grading standards for all cards. Consistency is key for accurate collection valuation.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
