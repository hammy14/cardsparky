/**
 * Imperfection Guide Component
 * Task 1190: Comprehensive guide for card imperfections with visual examples
 */

import { useState } from 'react';
import '../styles/imperfectionGuide.css';

const IMPERFECTION_TYPES = [
  {
    id: 'creases',
    name: 'Creases',
    icon: '〰️',
    description: 'Fold marks or bends in the card surface',
    severity: ['Minor', 'Moderate', 'Severe'],
    causes: [
      'Card bent during storage',
      'Improper handling or shipping',
      'Pressure from stacked cards',
      'Moisture damage causing warping'
    ],
    valueImpact: 'Severe - Can reduce value by 50-80%',
    detection: 'Visible fold lines, especially when tilted under light',
    prevention: [
      'Store cards in protective sleeves',
      'Use card holders or binders',
      'Avoid stacking heavy items on cards',
      'Keep cards in dry environment'
    ]
  },
  {
    id: 'corners',
    name: 'Corner Wear',
    icon: '📐',
    description: 'Rounding, fraying, or damage to card corners',
    severity: ['Light', 'Moderate', 'Heavy'],
    causes: [
      'Frequent handling and shuffling',
      'Rubbing against other cards',
      'Improper storage in boxes',
      'Wear from play or use'
    ],
    valueImpact: 'Moderate to Severe - Can reduce value by 20-60%',
    detection: 'Rounded or frayed corners, visible wear on edges',
    prevention: [
      'Use card sleeves for protection',
      'Store in top-loaders or binders',
      'Minimize handling',
      'Use card storage boxes with padding'
    ]
  },
  {
    id: 'edges',
    name: 'Edge Wear',
    icon: '✂️',
    description: 'Fraying, chipping, or discoloration along card edges',
    severity: ['Light', 'Moderate', 'Heavy'],
    causes: [
      'Shuffling and handling',
      'Friction from storage',
      'Moisture exposure',
      'Manufacturing defects'
    ],
    valueImpact: 'Moderate - Can reduce value by 15-40%',
    detection: 'Visible fraying, white spots on edges, discoloration',
    prevention: [
      'Use protective sleeves',
      'Avoid excessive handling',
      'Store in dry conditions',
      'Use card separators'
    ]
  },
  {
    id: 'centering',
    name: 'Centering Issues',
    icon: '⚖️',
    description: 'Uneven borders or off-center printing',
    severity: ['Slight', 'Moderate', 'Severe'],
    causes: [
      'Manufacturing printing errors',
      'Cutting misalignment',
      'Press registration issues',
      'Factory defects'
    ],
    valueImpact: 'Moderate - Can reduce value by 10-30%',
    detection: 'Uneven white borders on all four sides',
    prevention: [
      'Inspect cards before purchase',
      'Check multiple copies for comparison',
      'Request photos from sellers',
      'Buy from reputable sources'
    ]
  },
  {
    id: 'surface-wear',
    name: 'Surface Wear',
    icon: '🎨',
    description: 'Scratches, scuffs, or loss of gloss on card surface',
    severity: ['Light', 'Moderate', 'Heavy'],
    causes: [
      'Handling and friction',
      'Rubbing against sleeves',
      'Moisture exposure',
      'Age and oxidation'
    ],
    valueImpact: 'Moderate - Can reduce value by 15-50%',
    detection: 'Visible scratches, dull spots, loss of shine',
    prevention: [
      'Use soft sleeves',
      'Minimize handling',
      'Store in cool, dry place',
      'Use archival-quality storage'
    ]
  },
  {
    id: 'print-defects',
    name: 'Print Defects',
    icon: '🖨️',
    description: 'Print lines, spots, color variations, or ink issues',
    severity: ['Minor', 'Moderate', 'Severe'],
    causes: [
      'Manufacturing printing errors',
      'Ink registration issues',
      'Color separation problems',
      'Factory defects'
    ],
    valueImpact: 'Varies - Can reduce value by 5-40%',
    detection: 'Visible lines, spots, or color inconsistencies',
    prevention: [
      'Inspect cards carefully before purchase',
      'Compare with other copies',
      'Buy from quality manufacturers',
      'Request detailed photos'
    ]
  },
  {
    id: 'stains',
    name: 'Stains & Discoloration',
    icon: '💧',
    description: 'Spots, marks, or discoloration from various sources',
    severity: ['Light', 'Moderate', 'Heavy'],
    causes: [
      'Water or moisture damage',
      'Food or beverage spills',
      'Mold or mildew',
      'Age and oxidation',
      'Storage in humid conditions'
    ],
    valueImpact: 'Severe - Can reduce value by 30-80%',
    detection: 'Visible spots, marks, or color changes',
    prevention: [
      'Store in dry environment',
      'Use moisture absorbers',
      'Avoid eating near cards',
      'Use protective sleeves',
      'Monitor humidity levels'
    ]
  },
  {
    id: 'warping',
    name: 'Warping & Bending',
    icon: '〰️',
    description: 'Card is bent, warped, or not flat',
    severity: ['Slight', 'Moderate', 'Severe'],
    causes: [
      'Moisture exposure',
      'Heat damage',
      'Improper storage',
      'Pressure from stacking',
      'Age and humidity'
    ],
    valueImpact: 'Moderate to Severe - Can reduce value by 20-70%',
    detection: 'Card is not flat, visible bending or warping',
    prevention: [
      'Store in dry environment',
      'Use card holders',
      'Maintain consistent temperature',
      'Avoid direct sunlight',
      'Use desiccants in storage'
    ]
  },
  {
    id: 'fading',
    name: 'Color Fading',
    icon: '🌅',
    description: 'Loss of color vibrancy or bleaching',
    severity: ['Light', 'Moderate', 'Severe'],
    causes: [
      'Sunlight exposure',
      'Age and oxidation',
      'UV damage',
      'Chemical exposure',
      'Poor storage conditions'
    ],
    valueImpact: 'Moderate - Can reduce value by 15-50%',
    detection: 'Colors appear washed out or faded',
    prevention: [
      'Store away from sunlight',
      'Use UV-protective sleeves',
      'Maintain cool, dry storage',
      'Avoid chemical exposure',
      'Use archival materials'
    ]
  },
  {
    id: 'back-damage',
    name: 'Back Damage',
    icon: '🔙',
    description: 'Damage specific to the back of the card',
    severity: ['Light', 'Moderate', 'Heavy'],
    causes: [
      'Handling and friction',
      'Rubbing against surfaces',
      'Moisture damage',
      'Ink transfer from sleeves'
    ],
    valueImpact: 'Moderate - Can reduce value by 10-40%',
    detection: 'Visible wear, marks, or discoloration on back',
    prevention: [
      'Use quality sleeves',
      'Minimize handling',
      'Store in protective holders',
      'Avoid contact with rough surfaces'
    ]
  }
];

export default function ImperfectionGuide() {
  const [selectedType, setSelectedType] = useState('creases');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSeverity, setSelectedSeverity] = useState('all');

  const activeImperfection = IMPERFECTION_TYPES.find(t => t.id === selectedType);
  
  const filteredTypes = IMPERFECTION_TYPES.filter(type =>
    type.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    type.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="imperfection-guide">
      <div className="imperfection-guide-header">
        <h1>Card Imperfection Guide</h1>
        <p>Learn to identify and understand common card imperfections and their impact on value</p>
      </div>

      <div className="imperfection-guide-container">
        {/* Search and Filter */}
        <div className="imperfection-search-bar">
          <input
            type="text"
            placeholder="Search imperfections..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="imperfection-search-input"
          />
        </div>

        {/* Imperfection Selector */}
        <div className="imperfection-selector">
          <h3>Imperfection Types</h3>
          <div className="imperfection-buttons">
            {filteredTypes.map(type => (
              <button
                key={type.id}
                className={`imperfection-btn ${selectedType === type.id ? 'active' : ''}`}
                onClick={() => setSelectedType(type.id)}
                title={type.description}
              >
                <span className="imperfection-icon">{type.icon}</span>
                <span className="imperfection-label">{type.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Imperfection Details */}
        {activeImperfection && (
          <div className="imperfection-details">
            <div className="imperfection-header-info">
              <div className="imperfection-title">
                <span className="imperfection-icon-large">{activeImperfection.icon}</span>
                <div>
                  <h2>{activeImperfection.name}</h2>
                  <p className="imperfection-description">{activeImperfection.description}</p>
                </div>
              </div>
            </div>

            {/* Value Impact */}
            <div className="value-impact-box">
              <h4>💰 Value Impact</h4>
              <p>{activeImperfection.valueImpact}</p>
            </div>

            {/* Severity Levels */}
            <div className="severity-section">
              <h3>Severity Levels</h3>
              <div className="severity-grid">
                {activeImperfection.severity.map((level, idx) => (
                  <div key={idx} className="severity-card">
                    <div className={`severity-indicator severity-${idx + 1}`}></div>
                    <p className="severity-label">{level}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Causes */}
            <div className="causes-section">
              <h3>Common Causes</h3>
              <ul className="causes-list">
                {activeImperfection.causes.map((cause, idx) => (
                  <li key={idx}>{cause}</li>
                ))}
              </ul>
            </div>

            {/* Detection */}
            <div className="detection-box">
              <h4>🔍 How to Detect</h4>
              <p>{activeImperfection.detection}</p>
            </div>

            {/* Prevention */}
            <div className="prevention-section">
              <h3>Prevention Tips</h3>
              <ul className="prevention-list">
                {activeImperfection.prevention.map((tip, idx) => (
                  <li key={idx}>{tip}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* Impact on Value Chart */}
      <div className="impact-chart">
        <h2>Imperfection Impact on Card Value</h2>
        <div className="chart-container">
          <div className="chart-legend">
            <div className="legend-item">
              <span className="legend-color" style={{ background: '#10b981' }}></span>
              <span>Minimal Impact (0-10%)</span>
            </div>
            <div className="legend-item">
              <span className="legend-color" style={{ background: '#f59e0b' }}></span>
              <span>Moderate Impact (10-40%)</span>
            </div>
            <div className="legend-item">
              <span className="legend-color" style={{ background: '#ef4444' }}></span>
              <span>Severe Impact (40%+)</span>
            </div>
          </div>

          <div className="impact-bars">
            {IMPERFECTION_TYPES.map(type => {
              let impactColor = '#10b981';
              if (type.valueImpact.includes('Severe')) impactColor = '#ef4444';
              else if (type.valueImpact.includes('Moderate')) impactColor = '#f59e0b';

              return (
                <div key={type.id} className="impact-bar-item">
                  <div className="impact-bar-label">{type.name}</div>
                  <div className="impact-bar-container">
                    <div
                      className="impact-bar-fill"
                      style={{ background: impactColor, width: '75%' }}
                    ></div>
                  </div>
                  <div className="impact-bar-value">{type.valueImpact.split(' - ')[0]}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Best Practices */}
      <div className="best-practices">
        <h2>Best Practices for Card Care</h2>
        <div className="practices-grid">
          <div className="practice-card">
            <h4>🏠 Storage Environment</h4>
            <ul>
              <li>Keep temperature between 60-75°F</li>
              <li>Maintain humidity at 30-50%</li>
              <li>Store away from direct sunlight</li>
              <li>Use UV-protective storage</li>
            </ul>
          </div>
          <div className="practice-card">
            <h4>🛡️ Physical Protection</h4>
            <ul>
              <li>Use archival-quality sleeves</li>
              <li>Store in top-loaders or binders</li>
              <li>Use card separators</li>
              <li>Avoid stacking heavy items</li>
            </ul>
          </div>
          <div className="practice-card">
            <h4>✋ Handling Guidelines</h4>
            <ul>
              <li>Handle by edges only</li>
              <li>Wash hands before handling</li>
              <li>Minimize unnecessary handling</li>
              <li>Use cotton gloves for valuable cards</li>
            </ul>
          </div>
          <div className="practice-card">
            <h4>🔍 Inspection Tips</h4>
            <ul>
              <li>Inspect under good lighting</li>
              <li>Use magnifying glass</li>
              <li>Check all four sides</li>
              <li>Document condition with photos</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
