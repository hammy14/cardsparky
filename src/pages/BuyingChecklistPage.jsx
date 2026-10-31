import { useState } from 'react';
import './BuyingChecklistPage.css';

export default function BuyingChecklistPage() {
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState({
    sport: '',
    lane: '',
    budget: '',
    budgetFrequency: 'monthly',
    collectVsInvest: '',
    goals: []
  });
  const [showSummary, setShowSummary] = useState(false);

  const steps = [
    {
      title: 'Step 1: Pick Your Sport',
      description: 'Choose which sport you want to collect',
      key: 'sport'
    },
    {
      title: 'Step 2: Choose Your Lane',
      description: 'Decide what type of cards interest you',
      key: 'lane'
    },
    {
      title: 'Step 3: Set Your Budget',
      description: 'Determine how much you can spend',
      key: 'budget'
    },
    {
      title: 'Step 4: Collect or Invest?',
      description: 'Decide your primary goal',
      key: 'collectVsInvest'
    },
    {
      title: 'Step 5: Define Your Goals',
      description: 'Set specific collecting goals',
      key: 'goals'
    }
  ];

  const sports = [
    { id: 'baseball', name: 'Baseball', icon: '⚾', description: 'Most popular, largest market' },
    { id: 'basketball', name: 'Basketball', icon: '🏀', description: 'Growing market, high values' },
    { id: 'football', name: 'Football', icon: '🏈', description: 'Strong market, seasonal peaks' },
    { id: 'hockey', name: 'Hockey', icon: '🏒', description: 'Niche market, dedicated collectors' },
    { id: 'soccer', name: 'Soccer', icon: '⚽', description: 'Emerging market, international' }
  ];

  const lanes = {
    baseball: [
      { id: 'vintage', name: 'Vintage (Pre-1980)', description: 'Classic cards, high values' },
      { id: 'modern', name: 'Modern (1980+)', description: 'Recent releases, accessible' },
      { id: 'rookies', name: 'Rookie Cards', description: 'Focus on rookie years' },
      { id: 'stars', name: 'Star Players', description: 'Hall of Famers and superstars' },
      { id: 'sets', name: 'Complete Sets', description: 'Full year collections' }
    ],
    basketball: [
      { id: 'vintage', name: 'Vintage (Pre-1990)', description: 'Classic cards, high values' },
      { id: 'modern', name: 'Modern (1990+)', description: 'Recent releases, accessible' },
      { id: 'rookies', name: 'Rookie Cards', description: 'Focus on rookie years' },
      { id: 'stars', name: 'Star Players', description: 'Hall of Famers and superstars' },
      { id: 'sets', name: 'Complete Sets', description: 'Full year collections' }
    ],
    football: [
      { id: 'vintage', name: 'Vintage (Pre-1990)', description: 'Classic cards, high values' },
      { id: 'modern', name: 'Modern (1990+)', description: 'Recent releases, accessible' },
      { id: 'rookies', name: 'Rookie Cards', description: 'Focus on rookie years' },
      { id: 'stars', name: 'Star Players', description: 'Hall of Famers and superstars' },
      { id: 'sets', name: 'Complete Sets', description: 'Full year collections' }
    ],
    hockey: [
      { id: 'vintage', name: 'Vintage (Pre-1990)', description: 'Classic cards, high values' },
      { id: 'modern', name: 'Modern (1990+)', description: 'Recent releases, accessible' },
      { id: 'rookies', name: 'Rookie Cards', description: 'Focus on rookie years' },
      { id: 'stars', name: 'Star Players', description: 'Hall of Famers and superstars' },
      { id: 'sets', name: 'Complete Sets', description: 'Full year collections' }
    ],
    soccer: [
      { id: 'vintage', name: 'Vintage (Pre-2000)', description: 'Classic cards, high values' },
      { id: 'modern', name: 'Modern (2000+)', description: 'Recent releases, accessible' },
      { id: 'rookies', name: 'Rookie Cards', description: 'Focus on rookie years' },
      { id: 'stars', name: 'Star Players', description: 'Hall of Famers and superstars' },
      { id: 'sets', name: 'Complete Sets', description: 'Full year collections' }
    ]
  };

  const budgetOptions = [
    { value: '50', label: '$50/month', description: 'Casual collector' },
    { value: '100', label: '$100/month', description: 'Regular collector' },
    { value: '250', label: '$250/month', description: 'Serious collector' },
    { value: '500', label: '$500/month', description: 'Dedicated collector' },
    { value: '1000', label: '$1000+/month', description: 'High-end collector' },
    { value: 'custom', label: 'Custom Amount', description: 'Set your own' }
  ];

  const collectVsInvestOptions = [
    {
      id: 'collect',
      title: 'Personal Collection',
      description: 'Build a collection for enjoyment and personal value',
      icon: '🎨',
      focus: 'Cards you love, personal favorites, long-term holding'
    },
    {
      id: 'invest',
      title: 'Investment/Flipping',
      description: 'Buy undervalued cards to resell for profit',
      icon: '💰',
      focus: 'ROI potential, market trends, quick turnaround'
    },
    {
      id: 'hybrid',
      title: 'Hybrid Approach',
      description: 'Mix of personal collection and strategic flipping',
      icon: '⚖️',
      focus: 'Balance between enjoyment and profit'
    }
  ];

  const goalOptions = [
    { id: 'complete-set', label: 'Complete a Set', description: 'Finish a specific year or product' },
    { id: 'player-collection', label: 'Player Collection', description: 'Collect all cards of one player' },
    { id: 'grade-cards', label: 'Grade Cards', description: 'Get cards professionally graded' },
    { id: 'first-flip', label: 'Make First Flip', description: 'Buy and resell for profit' },
    { id: 'rookie-cards', label: 'Rookie Cards', description: 'Focus on rookie year cards' },
    { id: 'vintage', label: 'Vintage Collection', description: 'Build vintage card collection' },
    { id: 'high-value', label: 'High-Value Cards', description: 'Acquire valuable/rare cards' },
    { id: 'learn-market', label: 'Learn the Market', description: 'Understand pricing and trends' }
  ];

  const handleSportSelect = (sportId) => {
    setFormData({ ...formData, sport: sportId, lane: '' });
  };

  const handleLaneSelect = (laneId) => {
    setFormData({ ...formData, lane: laneId });
  };

  const handleBudgetSelect = (budget) => {
    setFormData({ ...formData, budget });
  };

  const handleCollectVsInvestSelect = (option) => {
    setFormData({ ...formData, collectVsInvest: option });
  };

  const handleGoalToggle = (goalId) => {
    const newGoals = formData.goals.includes(goalId)
      ? formData.goals.filter(g => g !== goalId)
      : [...formData.goals, goalId];
    setFormData({ ...formData, goals: newGoals });
  };

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      setShowSummary(true);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleReset = () => {
    setCurrentStep(0);
    setFormData({
      sport: '',
      lane: '',
      budget: '',
      budgetFrequency: 'monthly',
      collectVsInvest: '',
      goals: []
    });
    setShowSummary(false);
  };

  const getSportName = () => sports.find(s => s.id === formData.sport)?.name || '';
  const getLaneName = () => {
    if (!formData.sport || !lanes[formData.sport]) return '';
    return lanes[formData.sport].find(l => l.id === formData.lane)?.name || '';
  };
  const getCollectVsInvestName = () => {
    return collectVsInvestOptions.find(o => o.id === formData.collectVsInvest)?.title || '';
  };

  const renderStepContent = () => {
    const step = steps[currentStep];

    switch (step.key) {
      case 'sport':
        return (
          <div className="step-content">
            <h3>Which sport interests you most?</h3>
            <div className="sports-grid">
              {sports.map(sport => (
                <button
                  key={sport.id}
                  className={`sport-card ${formData.sport === sport.id ? 'selected' : ''}`}
                  onClick={() => handleSportSelect(sport.id)}
                >
                  <div className="sport-icon">{sport.icon}</div>
                  <h4>{sport.name}</h4>
                  <p>{sport.description}</p>
                </button>
              ))}
            </div>
          </div>
        );

      case 'lane':
        return (
          <div className="step-content">
            <h3>What type of {getSportName()} cards interest you?</h3>
            <div className="lanes-grid">
              {formData.sport && lanes[formData.sport] && lanes[formData.sport].map(lane => (
                <button
                  key={lane.id}
                  className={`lane-card ${formData.lane === lane.id ? 'selected' : ''}`}
                  onClick={() => handleLaneSelect(lane.id)}
                >
                  <h4>{lane.name}</h4>
                  <p>{lane.description}</p>
                </button>
              ))}
            </div>
          </div>
        );

      case 'budget':
        return (
          <div className="step-content">
            <h3>What's your monthly budget?</h3>
            <div className="budget-grid">
              {budgetOptions.map(option => (
                <button
                  key={option.value}
                  className={`budget-card ${formData.budget === option.value ? 'selected' : ''}`}
                  onClick={() => handleBudgetSelect(option.value)}
                >
                  <h4>{option.label}</h4>
                  <p>{option.description}</p>
                </button>
              ))}
            </div>
            {formData.budget === 'custom' && (
              <div className="custom-budget">
                <label>Enter your monthly budget: $</label>
                <input type="number" placeholder="Enter amount" />
              </div>
            )}
          </div>
        );

      case 'collectVsInvest':
        return (
          <div className="step-content">
            <h3>What's your primary goal?</h3>
            <div className="collect-vs-invest-grid">
              {collectVsInvestOptions.map(option => (
                <button
                  key={option.id}
                  className={`option-card ${formData.collectVsInvest === option.id ? 'selected' : ''}`}
                  onClick={() => handleCollectVsInvestSelect(option.id)}
                >
                  <div className="option-icon">{option.icon}</div>
                  <h4>{option.title}</h4>
                  <p>{option.description}</p>
                  <div className="option-focus">
                    <strong>Focus:</strong> {option.focus}
                  </div>
                </button>
              ))}
            </div>
          </div>
        );

      case 'goals':
        return (
          <div className="step-content">
            <h3>What are your specific goals? (Select all that apply)</h3>
            <div className="goals-grid">
              {goalOptions.map(goal => (
                <label key={goal.id} className="goal-checkbox">
                  <input
                    type="checkbox"
                    checked={formData.goals.includes(goal.id)}
                    onChange={() => handleGoalToggle(goal.id)}
                  />
                  <div className="checkbox-content">
                    <strong>{goal.label}</strong>
                    <p>{goal.description}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  if (showSummary) {
    return (
      <div className="buying-checklist">
        <div className="summary-container">
          <h1>Your Buying Plan</h1>
          <div className="summary-card">
            <div className="summary-section">
              <h3>📊 Your Profile</h3>
              <div className="summary-item">
                <strong>Sport:</strong> {getSportName()}
              </div>
              <div className="summary-item">
                <strong>Lane:</strong> {getLaneName()}
              </div>
              <div className="summary-item">
                <strong>Monthly Budget:</strong> ${formData.budget === 'custom' ? 'Custom' : formData.budget}
              </div>
              <div className="summary-item">
                <strong>Approach:</strong> {getCollectVsInvestName()}
              </div>
            </div>

            <div className="summary-section">
              <h3>🎯 Your Goals</h3>
              <ul>
                {formData.goals.map(goalId => {
                  const goal = goalOptions.find(g => g.id === goalId);
                  return <li key={goalId}>{goal.label}</li>;
                })}
              </ul>
            </div>

            <div className="summary-section">
              <h3>💡 Next Steps</h3>
              <ol>
                <li>Learn the basics of {getSportName()} cards in the Sports Card Basics glossary</li>
                <li>Check out the Product Guide to understand flagship products</li>
                <li>Review the Marketplace Guide to find where to buy</li>
                <li>Learn pricing strategies to avoid overpaying</li>
                <li>Start with singles instead of packs for better value</li>
              </ol>
            </div>

            <div className="summary-section">
              <h3>📋 Your Checklist</h3>
              <div className="checklist">
                <label className="checklist-item">
                  <input type="checkbox" />
                  <span>Research {getSportName()} flagship products</span>
                </label>
                <label className="checklist-item">
                  <input type="checkbox" />
                  <span>Set up accounts on eBay and other marketplaces</span>
                </label>
                <label className="checklist-item">
                  <input type="checkbox" />
                  <span>Learn to check comps before buying</span>
                </label>
                <label className="checklist-item">
                  <input type="checkbox" />
                  <span>Make your first purchase</span>
                </label>
                <label className="checklist-item">
                  <input type="checkbox" />
                  <span>Join {getSportName()} collecting communities</span>
                </label>
                <label className="checklist-item">
                  <input type="checkbox" />
                  <span>Track your collection and spending</span>
                </label>
              </div>
            </div>

            <div className="summary-actions">
              <button className="btn-primary" onClick={handleReset}>Start Over</button>
              <button className="btn-secondary" onClick={() => window.print()}>Print Plan</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="buying-checklist">
      <div className="checklist-header">
        <h1>How to Buy Your First Cards</h1>
        <p>Follow this 5-step checklist to start your collecting journey</p>
      </div>

      <div className="progress-bar">
        <div className="progress-fill" style={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}></div>
      </div>

      <div className="step-indicator">
        <span className="step-number">Step {currentStep + 1} of {steps.length}</span>
        <span className="step-title">{steps[currentStep].title}</span>
      </div>

      <div className="step-container">
        {renderStepContent()}
      </div>

      <div className="step-navigation">
        <button
          className="btn-secondary"
          onClick={handlePrevious}
          disabled={currentStep === 0}
        >
          ← Previous
        </button>
        <button
          className="btn-primary"
          onClick={handleNext}
        >
          {currentStep === steps.length - 1 ? 'See My Plan' : 'Next →'}
        </button>
      </div>
    </div>
  );
}
