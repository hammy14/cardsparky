import { useState } from 'react';
import './GradingDistributionPage.css';

export default function GradingDistributionPage() {
  const [selectedCard, setSelectedCard] = useState(null);
  const [selectedGrader, setSelectedGrader] = useState('all');

  // Mock grading data
  const mockCards = [
    {
      id: 1,
      name: 'LeBron James 2003 Rookie',
      set: 'Upper Deck',
      year: 2003,
      gradingData: {
        'PSA 10': 15,
        'PSA 9': 45,
        'PSA 8': 65,
        'PSA 7': 85,
        'PSA 6': 120,
        'PSA 5': 95,
        'PSA 4': 45,
        'PSA 3': 20,
      },
      totalGraded: 490,
      averageGrade: 6.8,
      graders: {
        'PSA': 250,
        'BGS': 150,
        'SGC': 90,
      },
    },
    {
      id: 2,
      name: 'Tom Brady 2000 Rookie',
      set: 'Playoff Contenders',
      year: 2000,
      gradingData: {
        'PSA 10': 8,
        'PSA 9': 32,
        'PSA 8': 58,
        'PSA 7': 72,
        'PSA 6': 95,
        'PSA 5': 78,
        'PSA 4': 35,
        'PSA 3': 12,
      },
      totalGraded: 390,
      averageGrade: 6.5,
      graders: {
        'PSA': 200,
        'BGS': 120,
        'SGC': 70,
      },
    },
    {
      id: 3,
      name: 'Mike Trout 2011 Rookie',
      set: 'Topps Update',
      year: 2011,
      gradingData: {
        'PSA 10': 120,
        'PSA 9': 280,
        'PSA 8': 350,
        'PSA 7': 280,
        'PSA 6': 180,
        'PSA 5': 95,
        'PSA 4': 35,
        'PSA 3': 10,
      },
      totalGraded: 1350,
      averageGrade: 7.9,
      graders: {
        'PSA': 700,
        'BGS': 400,
        'SGC': 250,
      },
    },
  ];

  const graders = ['all', 'PSA', 'BGS', 'SGC'];

  const getGradingPercentages = (card) => {
    return Object.entries(card.gradingData).map(([grade, count]) => ({
      grade,
      count,
      percentage: ((count / card.totalGraded) * 100).toFixed(1),
    }));
  };

  const getMaxCount = (card) => {
    return Math.max(...Object.values(card.gradingData));
  };

  const getGraderDistribution = (card) => {
    const total = Object.values(card.graders).reduce((a, b) => a + b, 0);
    return Object.entries(card.graders).map(([grader, count]) => ({
      grader,
      count,
      percentage: ((count / total) * 100).toFixed(1),
    }));
  };

  return (
    <div className="grading-distribution-page">
      <div className="page-header">
        <h1>📊 Grading Distribution Tool</h1>
        <p>Analyze grading distributions to understand market supply and identify opportunities</p>
      </div>

      <div className="cards-selector">
        <h3>Select a Card</h3>
        <div className="cards-grid">
          {mockCards.map(card => (
            <div
              key={card.id}
              className={`card-option ${selectedCard?.id === card.id ? 'selected' : ''}`}
              onClick={() => setSelectedCard(card)}
            >
              <h4>{card.name}</h4>
              <p className="set">{card.set} ({card.year})</p>
              <p className="stats">
                <span>{card.totalGraded} graded</span>
                <span>Avg: {card.averageGrade}</span>
              </p>
            </div>
          ))}
        </div>
      </div>

      {selectedCard && (
        <div className="distribution-analysis">
          <div className="analysis-header">
            <h2>{selectedCard.name}</h2>
            <div className="header-stats">
              <div className="stat">
                <span className="label">Total Graded</span>
                <span className="value">{selectedCard.totalGraded.toLocaleString()}</span>
              </div>
              <div className="stat">
                <span className="label">Average Grade</span>
                <span className="value">{selectedCard.averageGrade}</span>
              </div>
            </div>
          </div>

          <div className="grader-selector">
            <label>Filter by Grader:</label>
            <div className="grader-buttons">
              {graders.map(grader => (
                <button
                  key={grader}
                  className={`grader-btn ${selectedGrader === grader ? 'active' : ''}`}
                  onClick={() => setSelectedGrader(grader)}
                >
                  {grader === 'all' ? 'All Graders' : grader}
                </button>
              ))}
            </div>
          </div>

          <div className="distribution-charts">
            <div className="chart-section">
              <h3>Grade Distribution</h3>
              <div className="grade-chart">
                {getGradingPercentages(selectedCard).map(item => {
                  const maxCount = getMaxCount(selectedCard);
                  const barWidth = (item.count / maxCount) * 100;
                  return (
                    <div key={item.grade} className="grade-row">
                      <div className="grade-label">{item.grade}</div>
                      <div className="grade-bar-container">
                        <div
                          className="grade-bar"
                          style={{ width: `${barWidth}%` }}
                        >
                          <span className="bar-value">{item.count}</span>
                        </div>
                      </div>
                      <div className="grade-percent">{item.percentage}%</div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="chart-section">
              <h3>Grader Distribution</h3>
              <div className="grader-chart">
                {getGraderDistribution(selectedCard).map(item => (
                  <div key={item.grader} className="grader-row">
                    <div className="grader-label">{item.grader}</div>
                    <div className="grader-bar-container">
                      <div
                        className="grader-bar"
                        style={{
                          width: `${item.percentage}%`,
                          backgroundColor: item.grader === 'PSA' ? '#1B2A6B' : item.grader === 'BGS' ? '#FF6B6B' : '#FFA500',
                        }}
                      >
                        <span className="bar-value">{item.count}</span>
                      </div>
                    </div>
                    <div className="grader-percent">{item.percentage}%</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="insights-section">
            <h3>📊 Market Insights</h3>
            <div className="insights-grid">
              <div className="insight-card">
                <h4>Supply Analysis</h4>
                <ul>
                  <li>
                    <strong>High Grade Supply:</strong> {getGradingPercentages(selectedCard)[0].percentage}% are PSA 10
                  </li>
                  <li>
                    <strong>Mid Grade Supply:</strong> {getGradingPercentages(selectedCard)[3].percentage}% are PSA 7
                  </li>
                  <li>
                    <strong>Low Grade Supply:</strong> {getGradingPercentages(selectedCard)[7].percentage}% are PSA 3
                  </li>
                </ul>
              </div>

              <div className="insight-card">
                <h4>Opportunity Analysis</h4>
                <ul>
                  <li>
                    <strong>Scarcity:</strong> High grades (9-10) represent only {(parseFloat(getGradingPercentages(selectedCard)[0].percentage) + parseFloat(getGradingPercentages(selectedCard)[1].percentage)).toFixed(1)}% of supply
                  </li>
                  <li>
                    <strong>Common Grades:</strong> Mid grades (6-8) dominate at {(parseFloat(getGradingPercentages(selectedCard)[2].percentage) + parseFloat(getGradingPercentages(selectedCard)[3].percentage) + parseFloat(getGradingPercentages(selectedCard)[4].percentage)).toFixed(1)}%
                  </li>
                  <li>
                    <strong>Recommendation:</strong> High grades command premium prices due to scarcity
                  </li>
                </ul>
              </div>

              <div className="insight-card">
                <h4>Grader Preference</h4>
                <ul>
                  <li>
                    <strong>Market Leader:</strong> PSA dominates with {getGraderDistribution(selectedCard)[0].percentage}% of graded copies
                  </li>
                  <li>
                    <strong>Alternative Graders:</strong> BGS and SGC represent {(parseFloat(getGraderDistribution(selectedCard)[1].percentage) + parseFloat(getGraderDistribution(selectedCard)[2].percentage)).toFixed(1)}% combined
                  </li>
                  <li>
                    <strong>Liquidity:</strong> PSA graded copies typically sell faster
                  </li>
                </ul>
              </div>

              <div className="insight-card">
                <h4>Investment Strategy</h4>
                <ul>
                  <li>
                    <strong>For Collectors:</strong> Mid-grade copies offer best value
                  </li>
                  <li>
                    <strong>For Flippers:</strong> High grades (9-10) have better appreciation potential
                  </li>
                  <li>
                    <strong>For Long-term:</strong> Focus on PSA graded copies for better liquidity
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="grade-guide">
            <h3>📖 PSA Grading Scale</h3>
            <div className="grade-descriptions">
              <div className="grade-item">
                <span className="grade-number">10</span>
                <span className="grade-name">Gem Mint</span>
                <span className="grade-desc">Perfect or near-perfect condition</span>
              </div>
              <div className="grade-item">
                <span className="grade-number">9</span>
                <span className="grade-name">Mint</span>
                <span className="grade-desc">Excellent condition with minimal wear</span>
              </div>
              <div className="grade-item">
                <span className="grade-number">8</span>
                <span className="grade-name">NM-MT</span>
                <span className="grade-desc">Near mint with slight wear</span>
              </div>
              <div className="grade-item">
                <span className="grade-number">7</span>
                <span className="grade-name">NM</span>
                <span className="grade-desc">Near mint condition</span>
              </div>
              <div className="grade-item">
                <span className="grade-number">6</span>
                <span className="grade-name">EX-MT</span>
                <span className="grade-desc">Excellent-mint with visible wear</span>
              </div>
              <div className="grade-item">
                <span className="grade-number">5</span>
                <span className="grade-name">EX</span>
                <span className="grade-desc">Excellent condition</span>
              </div>
              <div className="grade-item">
                <span className="grade-number">4</span>
                <span className="grade-name">VG-EX</span>
                <span className="grade-desc">Very good-excellent</span>
              </div>
              <div className="grade-item">
                <span className="grade-number">3</span>
                <span className="grade-name">VG</span>
                <span className="grade-desc">Very good condition</span>
              </div>
            </div>
          </div>

          <div className="action-buttons">
            <button className="btn btn-primary">Export Report</button>
            <button className="btn btn-secondary">Compare Cards</button>
            <button className="btn btn-secondary">Add to Watchlist</button>
          </div>
        </div>
      )}

      {!selectedCard && (
        <div className="empty-state">
          <p>Select a card above to view its grading distribution analysis</p>
        </div>
      )}
    </div>
  );
}
