import { useState } from 'react';
import './RawToGradedStrategyPage.css';

export default function RawToGradedStrategyPage() {
  const [activeTab, setActiveTab] = useState('overview');

  const decisionMatrix = [
    { cardValue: '$10-25', gradingCost: '$20-30', recommendation: 'NO', reason: 'Grading cost exceeds potential value increase' },
    { cardValue: '$25-50', gradingCost: '$20-30', recommendation: 'MAYBE', reason: 'Only if card is in excellent condition' },
    { cardValue: '$50-100', gradingCost: '$30-50', recommendation: 'YES', reason: 'Grading likely increases value' },
    { cardValue: '$100-500', gradingCost: '$50-100', recommendation: 'YES', reason: 'Grading significantly increases value' },
    { cardValue: '$500+', gradingCost: '$100+', recommendation: 'YES', reason: 'Grading essential for high-value cards' }
  ];

  const gradeImpact = [
    { grade: 'PSA 10', impact: '+30-50%', description: 'Highest grade, premium price' },
    { grade: 'PSA 9', impact: '+15-25%', description: 'Excellent condition' },
    { grade: 'PSA 8', impact: '+5-15%', description: 'Good condition, baseline' },
    { grade: 'PSA 7', impact: '-5-15%', description: 'Minor wear visible' },
    { grade: 'PSA 6', impact: '-15-30%', description: 'Noticeable wear' }
  ];

  const costBenefit = [
    {
      scenario: 'Successful Grade',
      rawValue: '$50',
      gradingCost: '$30',
      expectedGrade: 'PSA 8',
      gradedValue: '$75',
      profit: '$-5',
      verdict: 'Break even or small loss'
    },
    {
      scenario: 'High Grade',
      rawValue: '$50',
      gradingCost: '$30',
      expectedGrade: 'PSA 9',
      gradedValue: '$100',
      profit: '$20',
      verdict: 'Profitable'
    },
    {
      scenario: 'Low Grade',
      rawValue: '$50',
      gradingCost: '$30',
      expectedGrade: 'PSA 6',
      gradedValue: '$35',
      profit: '-$45',
      verdict: 'Loss'
    }
  ];

  const whenToGrade = [
    { situation: 'Card is in excellent condition', grade: 'YES', reason: 'High grade likely' },
    { situation: 'Card has visible wear', grade: 'NO', reason: 'Low grade won\'t justify cost' },
    { situation: 'Card is vintage and valuable', grade: 'YES', reason: 'Authentication adds value' },
    { situation: 'Card is common modern card', grade: 'NO', reason: 'Not worth grading' },
    { situation: 'Card is rookie of future star', grade: 'YES', reason: 'Grading protects investment' },
    { situation: 'Card has centering issues', grade: 'NO', reason: 'Grade will be low' }
  ];

  const bestPractices = [
    {
      practice: 'Inspect Before Grading',
      description: 'Carefully inspect card condition before submitting'
    },
    {
      practice: 'Know the Grade',
      description: 'Estimate grade before submitting to avoid surprises'
    },
    {
      practice: 'Use Budget Graders',
      description: 'Use cheaper graders for lower-value cards'
    },
    {
      practice: 'Grade in Bulk',
      description: 'Submit multiple cards to save on per-card costs'
    },
    {
      practice: 'Track ROI',
      description: 'Monitor grading ROI to improve decisions'
    },
    {
      practice: 'Consider Market',
      description: 'Grade cards that are in demand'
    }
  ];

  return (
    <div className="raw-to-graded">
      <div className="guide-header">
        <h1>Raw to Graded Strategy</h1>
        <p>Learn when buying raw and grading makes sense</p>
      </div>

      <div className="tabs-navigation">
        <button
          className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button
          className={`tab-btn ${activeTab === 'decision' ? 'active' : ''}`}
          onClick={() => setActiveTab('decision')}
        >
          Decision Matrix
        </button>
        <button
          className={`tab-btn ${activeTab === 'impact' ? 'active' : ''}`}
          onClick={() => setActiveTab('impact')}
        >
          Grade Impact
        </button>
        <button
          className={`tab-btn ${activeTab === 'examples' ? 'active' : ''}`}
          onClick={() => setActiveTab('examples')}
        >
          Examples
        </button>
      </div>

      <div className="tab-content">
        {activeTab === 'overview' && (
          <div className="content-section">
            <h2>Raw to Graded Strategy</h2>
            <p>
              Buying raw cards and grading them can be profitable, but only if done strategically. 
              Grading costs must be justified by the potential value increase.
            </p>

            <div className="overview-boxes">
              <div className="box">
                <h3>When It Works</h3>
                <ul>
                  <li>Card is in excellent condition</li>
                  <li>Card is valuable ($50+)</li>
                  <li>Card is vintage or rare</li>
                  <li>Card is rookie of star player</li>
                  <li>Grading cost is low relative to value</li>
                </ul>
              </div>

              <div className="box">
                <h3>When It Doesn't Work</h3>
                <ul>
                  <li>Card has visible wear</li>
                  <li>Card is low value ($10-25)</li>
                  <li>Card is common modern card</li>
                  <li>Grading cost exceeds value increase</li>
                  <li>Card has centering issues</li>
                </ul>
              </div>

              <div className="box">
                <h3>Key Metrics</h3>
                <ul>
                  <li>Raw value: $50+</li>
                  <li>Expected grade: PSA 8+</li>
                  <li>Grading cost: $20-50</li>
                  <li>Expected ROI: 20-50%</li>
                  <li>Timeframe: 4-8 weeks</li>
                </ul>
              </div>
            </div>

            <div className="when-to-grade">
              <h3>When to Grade</h3>
              <div className="when-grid">
                {whenToGrade.map((item, idx) => (
                  <div key={idx} className="when-item">
                    <span className="situation">{item.situation}</span>
                    <span className={`grade ${item.grade.toLowerCase()}`}>{item.grade}</span>
                    <span className="reason">{item.reason}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'decision' && (
          <div className="content-section">
            <h2>Decision Matrix</h2>
            <p>Use this matrix to decide whether to grade a card:</p>

            <div className="matrix-table">
              <div className="table-header">
                <div className="col">Card Value</div>
                <div className="col">Grading Cost</div>
                <div className="col">Recommendation</div>
                <div className="col">Reason</div>
              </div>
              {decisionMatrix.map((item, idx) => (
                <div key={idx} className="table-row">
                  <div className="col">{item.cardValue}</div>
                  <div className="col">{item.gradingCost}</div>
                  <div className={`col recommendation ${item.recommendation.toLowerCase()}`}>
                    {item.recommendation}
                  </div>
                  <div className="col">{item.reason}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'impact' && (
          <div className="content-section">
            <h2>Grade Impact on Value</h2>
            <p>How different grades affect card value:</p>

            <div className="impact-grid">
              {gradeImpact.map((item, idx) => (
                <div key={idx} className="impact-card">
                  <h3>{item.grade}</h3>
                  <div className="impact-value">{item.impact}</div>
                  <p>{item.description}</p>
                </div>
              ))}
            </div>

            <div className="impact-tips">
              <h3>💡 Grade Impact Tips</h3>
              <ul>
                <li>PSA 9-10 grades command premium prices</li>
                <li>PSA 8 is the baseline for graded cards</li>
                <li>PSA 7 and below may not justify grading cost</li>
                <li>Vintage cards benefit more from grading</li>
                <li>Modern commons rarely justify grading</li>
              </ul>
            </div>
          </div>
        )}

        {activeTab === 'examples' && (
          <div className="content-section">
            <h2>Cost-Benefit Examples</h2>

            <div className="examples-grid">
              {costBenefit.map((item, idx) => (
                <div key={idx} className="example-card">
                  <h3>{item.scenario}</h3>
                  <div className="example-row">
                    <span>Raw Value:</span>
                    <strong>{item.rawValue}</strong>
                  </div>
                  <div className="example-row">
                    <span>Grading Cost:</span>
                    <strong>{item.gradingCost}</strong>
                  </div>
                  <div className="example-row">
                    <span>Expected Grade:</span>
                    <strong>{item.expectedGrade}</strong>
                  </div>
                  <div className="example-row">
                    <span>Graded Value:</span>
                    <strong>{item.gradedValue}</strong>
                  </div>
                  <div className={`example-row profit ${item.profit.includes('-') ? 'loss' : 'gain'}`}>
                    <span>Profit:</span>
                    <strong>{item.profit}</strong>
                  </div>
                  <p className="verdict">{item.verdict}</p>
                </div>
              ))}
            </div>

            <div className="best-practices">
              <h3>Best Practices</h3>
              <div className="practices-grid">
                {bestPractices.map((item, idx) => (
                  <div key={idx} className="practice">
                    <strong>{item.practice}</strong>
                    <p>{item.description}</p>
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
