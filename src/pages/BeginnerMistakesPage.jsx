import { useState } from 'react';
import './BeginnerMistakesPage.css';

export default function BeginnerMistakesPage() {
  const [selectedMistake, setSelectedMistake] = useState(null);

  const mistakes = [
    {
      id: 1,
      title: 'Buying Without Research',
      cost: '$100-500',
      description: 'Purchasing cards without checking market prices or condition',
      prevention: ['Check recent sold listings', 'Compare prices across platforms', 'Know the card\'s market value'],
      recovery: ['Request refund if misrepresented', 'Resell at market price', 'Learn from the experience'],
    },
    {
      id: 2,
      title: 'Overpaying for Grading',
      cost: '$50-200',
      description: 'Grading cards that don\'t justify the grading cost',
      prevention: ['Only grade cards worth $50+', 'Calculate ROI before grading', 'Focus on high-value cards'],
      recovery: ['Accept the loss', 'Sell graded card at market price', 'Be selective going forward'],
    },
    {
      id: 3,
      title: 'Ignoring Condition',
      cost: '$100-1000',
      description: 'Not properly assessing card condition before buying',
      prevention: ['Learn grading standards', 'Request detailed photos', 'Ask about specific flaws'],
      recovery: ['Document condition', 'Request refund for misrepresentation', 'Resell at appropriate grade'],
    },
    {
      id: 4,
      title: 'Falling for Scams',
      cost: '$50-5000',
      description: 'Buying counterfeit or altered cards',
      prevention: ['Buy from reputable dealers', 'Verify authenticity', 'Use secure payment methods'],
      recovery: ['Report to platform', 'File chargeback', 'Report to authorities if needed'],
    },
    {
      id: 5,
      title: 'Poor Shipping Practices',
      cost: '$20-100',
      description: 'Inadequate packaging leading to damaged cards',
      prevention: ['Use proper sleeves and loaders', 'Add padding', 'Use tracking'],
      recovery: ['Offer replacement', 'Learn proper packing', 'Invest in supplies'],
    },
    {
      id: 6,
      title: 'Chasing Trends',
      cost: '$200-1000',
      description: 'Buying cards based on hype without research',
      prevention: ['Research before buying', 'Avoid FOMO', 'Focus on fundamentals'],
      recovery: ['Hold for long-term', 'Accept losses', 'Diversify portfolio'],
    },
    {
      id: 7,
      title: 'Not Tracking Expenses',
      cost: '$500-2000',
      description: 'Losing money without knowing where it went',
      prevention: ['Keep detailed records', 'Track all expenses', 'Use spreadsheet'],
      recovery: ['Start tracking now', 'Analyze past purchases', 'Adjust strategy'],
    },
    {
      id: 8,
      title: 'Ignoring Tax Obligations',
      cost: '$1000-5000',
      description: 'Not reporting income or paying taxes',
      prevention: ['Report all income', 'Keep records', 'Consult tax professional'],
      recovery: ['File amended returns', 'Pay back taxes', 'Set up proper system'],
    },
  ];

  return (
    <div className="beginner-mistakes-page">
      <div className="page-header">
        <h1>⚠️ Beginner Mistakes Guide</h1>
        <p>Learn from common mistakes that cost beginners money</p>
      </div>

      <div className="mistakes-grid">
        {mistakes.map(mistake => (
          <div
            key={mistake.id}
            className={`mistake-card ${selectedMistake?.id === mistake.id ? 'selected' : ''}`}
            onClick={() => setSelectedMistake(selectedMistake?.id === mistake.id ? null : mistake)}
          >
            <h3>{mistake.title}</h3>
            <p className="cost">💰 Potential Cost: {mistake.cost}</p>
            <p className="description">{mistake.description}</p>
          </div>
        ))}
      </div>

      {selectedMistake && (
        <div className="mistake-detail-panel">
          <div className="detail-header">
            <h2>{selectedMistake.title}</h2>
            <button className="btn-close" onClick={() => setSelectedMistake(null)}>✕</button>
          </div>

          <div className="detail-content">
            <div className="detail-section">
              <h4>💰 Potential Cost</h4>
              <p className="cost-highlight">{selectedMistake.cost}</p>
            </div>

            <div className="detail-section">
              <h4>📝 What Happens</h4>
              <p>{selectedMistake.description}</p>
            </div>

            <div className="detail-section">
              <h4>🛡️ Prevention</h4>
              <ul>
                {selectedMistake.prevention.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="detail-section">
              <h4>💪 If It Happens</h4>
              <ul>
                {selectedMistake.recovery.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      <div className="success-stories">
        <h3>✨ Success Stories</h3>
        <div className="stories-grid">
          <div className="story-card">
            <h4>Learned from Mistakes</h4>
            <p>"I lost $500 on my first flips, but learned valuable lessons. Now I research everything and make consistent profits."</p>
            <span className="author">- Sarah, 2 years collecting</span>
          </div>

          <div className="story-card">
            <h4>Avoided Common Pitfalls</h4>
            <p>"I read guides like this before starting. Avoided scams and overpaying. Built a profitable business from day one."</p>
            <span className="author">- Mike, 1 year collecting</span>
          </div>

          <div className="story-card">
            <h4>Turned It Around</h4>
            <p>"Made mistakes early on, but stayed focused. Now I help other beginners avoid the same pitfalls."</p>
            <span className="author">- Jessica, 5 years collecting</span>
          </div>
        </div>
      </div>

      <div className="action-buttons">
        <button className="btn btn-primary">📥 Download Mistakes Checklist</button>
        <button className="btn btn-secondary">💾 Save Guide</button>
      </div>
    </div>
  );
}
