import { useState } from 'react';
import './NicheSelectionPage.css';

export default function NicheSelectionPage() {
  const [selectedNiche, setSelectedNiche] = useState(null);

  const niches = [
    {
      id: 1,
      name: 'Rookie Cards',
      icon: '🌟',
      marketSize: 'Very Large',
      difficulty: 'Medium',
      profitPotential: 'High',
      pros: ['High demand', 'Good appreciation', 'Easy to research'],
      cons: ['Competitive', 'Requires capital', 'Trend-dependent'],
      startingBudget: '$500-2000',
    },
    {
      id: 2,
      name: 'Vintage Cards',
      icon: '📜',
      marketSize: 'Large',
      difficulty: 'Hard',
      profitPotential: 'Very High',
      pros: ['Stable value', 'Collectible', 'Less competition'],
      cons: ['Expensive', 'Requires expertise', 'Slow sales'],
      startingBudget: '$2000-10000',
    },
    {
      id: 3,
      name: 'Graded Cards',
      icon: '✅',
      marketSize: 'Large',
      difficulty: 'Medium',
      profitPotential: 'High',
      pros: ['Clear value', 'Easy to price', 'Liquid market'],
      cons: ['Grading costs', 'Requires capital', 'Competitive'],
      startingBudget: '$1000-5000',
    },
    {
      id: 4,
      name: 'Player Collectors',
      icon: '⭐',
      marketSize: 'Medium',
      difficulty: 'Easy',
      profitPotential: 'Medium',
      pros: ['Passionate buyers', 'Loyal customers', 'Less competitive'],
      cons: ['Smaller market', 'Lower prices', 'Niche audience'],
      startingBudget: '$300-1000',
    },
    {
      id: 5,
      name: 'Set Builders',
      icon: '🧩',
      marketSize: 'Medium',
      difficulty: 'Medium',
      profitPotential: 'Medium',
      pros: ['Repeat customers', 'Predictable demand', 'Community'],
      cons: ['Requires inventory', 'Slow sales', 'Lower margins'],
      startingBudget: '$500-2000',
    },
    {
      id: 6,
      name: 'Parallels & Inserts',
      icon: '🎨',
      marketSize: 'Small',
      difficulty: 'Hard',
      profitPotential: 'High',
      pros: ['Less competition', 'Passionate collectors', 'Good margins'],
      cons: ['Niche market', 'Hard to find', 'Requires expertise'],
      startingBudget: '$1000-3000',
    },
  ];

  const selectionCriteria = [
    { criterion: 'Interest Level', description: 'Choose something you\'re passionate about' },
    { criterion: 'Budget', description: 'Match niche to your available capital' },
    { criterion: 'Time Commitment', description: 'Consider research and sourcing time' },
    { criterion: 'Market Size', description: 'Larger markets = more buyers' },
    { criterion: 'Competition', description: 'Less competition = easier to succeed' },
    { criterion: 'Expertise', description: 'Play to your strengths and knowledge' },
  ];

  return (
    <div className="niche-selection-page">
      <div className="page-header">
        <h1>🎯 Niche Selection Guide</h1>
        <p>Choose the right niche to focus your collecting and maximize success</p>
      </div>

      <div className="intro-section">
        <div className="intro-card">
          <h3>Why Choose a Niche?</h3>
          <ul>
            <li>Reduces overwhelm and decision fatigue</li>
            <li>Allows you to become an expert</li>
            <li>Builds loyal customer base</li>
            <li>Improves profit margins</li>
            <li>Makes sourcing easier</li>
          </ul>
        </div>

        <div className="intro-card">
          <h3>Selection Criteria</h3>
          <div className="criteria-list">
            {selectionCriteria.map((item, idx) => (
              <div key={idx} className="criteria-item">
                <strong>{item.criterion}:</strong> {item.description}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="niches-grid">
        {niches.map(niche => (
          <div
            key={niche.id}
            className={`niche-card ${selectedNiche?.id === niche.id ? 'selected' : ''}`}
            onClick={() => setSelectedNiche(selectedNiche?.id === niche.id ? null : niche)}
          >
            <div className="niche-header">
              <span className="icon">{niche.icon}</span>
              <h3>{niche.name}</h3>
            </div>
            <div className="niche-stats">
              <span className="stat">📊 {niche.marketSize}</span>
              <span className="stat">⚡ {niche.difficulty}</span>
              <span className="stat">💰 {niche.profitPotential}</span>
            </div>
          </div>
        ))}
      </div>

      {selectedNiche && (
        <div className="niche-detail-panel">
          <div className="detail-header">
            <h2>{selectedNiche.name}</h2>
            <button className="btn-close" onClick={() => setSelectedNiche(null)}>✕</button>
          </div>

          <div className="detail-content">
            <div className="detail-section">
              <h4>📊 Market Overview</h4>
              <div className="stats-grid">
                <div className="stat-item">
                  <span className="label">Market Size</span>
                  <span className="value">{selectedNiche.marketSize}</span>
                </div>
                <div className="stat-item">
                  <span className="label">Difficulty</span>
                  <span className="value">{selectedNiche.difficulty}</span>
                </div>
                <div className="stat-item">
                  <span className="label">Profit Potential</span>
                  <span className="value">{selectedNiche.profitPotential}</span>
                </div>
                <div className="stat-item">
                  <span className="label">Starting Budget</span>
                  <span className="value">{selectedNiche.startingBudget}</span>
                </div>
              </div>
            </div>

            <div className="detail-section">
              <h4>✅ Pros</h4>
              <ul>
                {selectedNiche.pros.map((pro, idx) => (
                  <li key={idx}>{pro}</li>
                ))}
              </ul>
            </div>

            <div className="detail-section">
              <h4>⚠️ Cons</h4>
              <ul>
                {selectedNiche.cons.map((con, idx) => (
                  <li key={idx}>{con}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      <div className="focus-strategy">
        <h3>🎯 Focus Strategy</h3>
        <div className="strategy-steps">
          <div className="step">
            <span className="step-num">1</span>
            <h4>Choose Your Niche</h4>
            <p>Select one niche based on interest, budget, and market opportunity.</p>
          </div>

          <div className="step">
            <span className="step-num">2</span>
            <h4>Become an Expert</h4>
            <p>Learn everything about your niche. Read guides, join communities, study prices.</p>
          </div>

          <div className="step">
            <span className="step-num">3</span>
            <h4>Build Inventory</h4>
            <p>Systematically source cards in your niche. Focus on quality over quantity.</p>
          </div>

          <div className="step">
            <span className="step-num">4</span>
            <h4>Establish Reputation</h4>
            <p>Build a reputation as a specialist. Customers will seek you out.</p>
          </div>

          <div className="step">
            <span className="step-num">5</span>
            <h4>Expand Gradually</h4>
            <p>Once established, consider expanding to related niches.</p>
          </div>
        </div>
      </div>

      <div className="success-metrics">
        <h3>📈 Success Metrics</h3>
        <div className="metrics-grid">
          <div className="metric-card">
            <h4>Sales Velocity</h4>
            <p>How quickly cards sell. Faster = better niche choice.</p>
          </div>

          <div className="metric-card">
            <h4>Profit Margin</h4>
            <p>Average profit per sale. Higher = better niche.</p>
          </div>

          <div className="metric-card">
            <h4>Customer Loyalty</h4>
            <p>Repeat customers. Higher = sustainable business.</p>
          </div>

          <div className="metric-card">
            <h4>Market Growth</h4>
            <p>Is your niche growing? Growing = better long-term.</p>
          </div>
        </div>
      </div>

      <div className="action-buttons">
        <button className="btn btn-primary">📥 Download Niche Selector Tool</button>
        <button className="btn btn-secondary">💾 Save Guide</button>
      </div>
    </div>
  );
}
