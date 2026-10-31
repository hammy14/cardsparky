import { useState } from 'react';
import './InvestmentGoalsPage.css';

export default function InvestmentGoalsPage() {
  const [goals, setGoals] = useState([
    {
      id: 1,
      name: 'Build LeBron Collection',
      type: 'Collection',
      targetAmount: 5000,
      currentAmount: 3200,
      deadline: '2026-12-31',
      priority: 'High',
      status: 'In Progress',
      cards: 3,
    },
    {
      id: 2,
      name: 'Flip for Profit',
      type: 'Profit',
      targetAmount: 2000,
      currentAmount: 1200,
      deadline: '2026-08-31',
      priority: 'High',
      status: 'In Progress',
      cards: 5,
    },
    {
      id: 3,
      name: 'Rookie Card Investment',
      type: 'Investment',
      targetAmount: 10000,
      currentAmount: 4500,
      deadline: '2027-06-30',
      priority: 'Medium',
      status: 'In Progress',
      cards: 8,
    },
  ]);

  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    type: 'Collection',
    targetAmount: '',
    deadline: '',
    priority: 'Medium',
  });

  const goalTypes = ['Collection', 'Profit', 'Investment', 'Milestone'];
  const priorities = ['Low', 'Medium', 'High'];

  const calculateProgress = (goal) => {
    return Math.min((goal.currentAmount / goal.targetAmount) * 100, 100);
  };

  const calculateDaysRemaining = (deadline) => {
    const today = new Date();
    const deadlineDate = new Date(deadline);
    const diffTime = deadlineDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Completed':
        return '#4CAF50';
      case 'In Progress':
        return '#2196F3';
      case 'At Risk':
        return '#FF9800';
      case 'Behind':
        return '#FF6B6B';
      default:
        return '#999';
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'High':
        return '#FF6B6B';
      case 'Medium':
        return '#FFA500';
      case 'Low':
        return '#4CAF50';
      default:
        return '#999';
    }
  };

  const handleAddGoal = () => {
    if (formData.name && formData.targetAmount) {
      const newGoal = {
        id: Math.max(...goals.map(g => g.id), 0) + 1,
        ...formData,
        targetAmount: parseFloat(formData.targetAmount),
        currentAmount: 0,
        status: 'In Progress',
        cards: 0,
      };
      setGoals([...goals, newGoal]);
      setFormData({
        name: '',
        type: 'Collection',
        targetAmount: '',
        deadline: '',
        priority: 'Medium',
      });
      setShowAddForm(false);
    }
  };

  const handleDeleteGoal = (id) => {
    setGoals(goals.filter(goal => goal.id !== id));
    setSelectedGoal(null);
  };

  const totalInvested = goals.reduce((sum, goal) => sum + goal.currentAmount, 0);
  const totalTarget = goals.reduce((sum, goal) => sum + goal.targetAmount, 0);
  const overallProgress = totalTarget > 0 ? (totalInvested / totalTarget) * 100 : 0;

  return (
    <div className="investment-goals-page">
      <div className="page-header">
        <h1>🎯 Investment Goals Tracker</h1>
        <p>Set and track your card collecting and investment goals</p>
      </div>

      <div className="goals-summary">
        <div className="summary-card">
          <span className="label">Total Invested</span>
          <span className="value">${totalInvested.toLocaleString('en-US', { maximumFractionDigits: 0 })}</span>
        </div>
        <div className="summary-card">
          <span className="label">Total Target</span>
          <span className="value">${totalTarget.toLocaleString('en-US', { maximumFractionDigits: 0 })}</span>
        </div>
        <div className="summary-card">
          <span className="label">Overall Progress</span>
          <span className="value">{overallProgress.toFixed(1)}%</span>
        </div>
        <div className="summary-card">
          <span className="label">Active Goals</span>
          <span className="value">{goals.filter(g => g.status === 'In Progress').length}</span>
        </div>
      </div>

      <div className="goals-controls">
        <button
          className="btn btn-primary"
          onClick={() => setShowAddForm(!showAddForm)}
        >
          {showAddForm ? '✕ Cancel' : '+ Add Goal'}
        </button>
      </div>

      {showAddForm && (
        <div className="add-goal-form">
          <h3>Create New Goal</h3>
          <div className="form-grid">
            <div className="form-group">
              <label>Goal Name *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Build LeBron Collection"
              />
            </div>
            <div className="form-group">
              <label>Goal Type</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              >
                {goalTypes.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Target Amount *</label>
              <input
                type="number"
                value={formData.targetAmount}
                onChange={(e) => setFormData({ ...formData, targetAmount: e.target.value })}
                placeholder="0.00"
                step="0.01"
              />
            </div>
            <div className="form-group">
              <label>Deadline</label>
              <input
                type="date"
                value={formData.deadline}
                onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Priority</label>
              <select
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
              >
                {priorities.map(priority => (
                  <option key={priority} value={priority}>{priority}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" onClick={handleAddGoal}>Create Goal</button>
            <button className="btn btn-secondary" onClick={() => setShowAddForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      <div className="goals-list">
        <h3>Your Goals</h3>
        {goals.length === 0 ? (
          <div className="empty-state">
            <p>No goals yet. Create your first goal to get started!</p>
          </div>
        ) : (
          <div className="goals-grid">
            {goals.map(goal => {
              const progress = calculateProgress(goal);
              const daysRemaining = calculateDaysRemaining(goal.deadline);
              return (
                <div
                  key={goal.id}
                  className={`goal-card ${selectedGoal?.id === goal.id ? 'selected' : ''}`}
                  onClick={() => setSelectedGoal(goal)}
                >
                  <div className="goal-header">
                    <h4>{goal.name}</h4>
                    <div className="goal-badges">
                      <span className="type-badge">{goal.type}</span>
                      <span className="priority-badge" style={{ backgroundColor: getPriorityColor(goal.priority) }}>
                        {goal.priority}
                      </span>
                    </div>
                  </div>

                  <div className="goal-progress">
                    <div className="progress-bar-container">
                      <div
                        className="progress-bar"
                        style={{ width: `${progress}%` }}
                      ></div>
                    </div>
                    <div className="progress-text">
                      <span>${goal.currentAmount.toLocaleString()} / ${goal.targetAmount.toLocaleString()}</span>
                      <span className="progress-percent">{progress.toFixed(1)}%</span>
                    </div>
                  </div>

                  <div className="goal-meta">
                    <div className="meta-item">
                      <span className="label">Cards</span>
                      <span className="value">{goal.cards}</span>
                    </div>
                    <div className="meta-item">
                      <span className="label">Days Left</span>
                      <span className="value">{daysRemaining > 0 ? daysRemaining : 'Overdue'}</span>
                    </div>
                    <div className="meta-item">
                      <span className="label">Status</span>
                      <span className="value" style={{ color: getStatusColor(goal.status) }}>
                        {goal.status}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {selectedGoal && (
        <div className="goal-detail-panel">
          <div className="detail-header">
            <h2>{selectedGoal.name}</h2>
            <button className="btn-close" onClick={() => setSelectedGoal(null)}>✕</button>
          </div>

          <div className="detail-content">
            <div className="detail-section">
              <h3>Goal Details</h3>
              
              <div className="info-grid">
                <div className="info-item">
                  <span className="label">Type</span>
                  <span className="value">{selectedGoal.type}</span>
                </div>
                <div className="info-item">
                  <span className="label">Priority</span>
                  <span className="value" style={{ color: getPriorityColor(selectedGoal.priority) }}>
                    {selectedGoal.priority}
                  </span>
                </div>
                <div className="info-item">
                  <span className="label">Status</span>
                  <span className="value" style={{ color: getStatusColor(selectedGoal.status) }}>
                    {selectedGoal.status}
                  </span>
                </div>
                <div className="info-item">
                  <span className="label">Deadline</span>
                  <span className="value">{new Date(selectedGoal.deadline).toLocaleDateString()}</span>
                </div>
              </div>

              <div className="progress-section">
                <h4>Progress</h4>
                <div className="progress-bar-large">
                  <div
                    className="progress-fill"
                    style={{ width: `${calculateProgress(selectedGoal)}%` }}
                  ></div>
                </div>
                <div className="progress-details">
                  <div className="detail-item">
                    <span className="label">Current Amount</span>
                    <span className="value">${selectedGoal.currentAmount.toLocaleString('en-US', { maximumFractionDigits: 0 })}</span>
                  </div>
                  <div className="detail-item">
                    <span className="label">Target Amount</span>
                    <span className="value">${selectedGoal.targetAmount.toLocaleString('en-US', { maximumFractionDigits: 0 })}</span>
                  </div>
                  <div className="detail-item">
                    <span className="label">Remaining</span>
                    <span className="value">${(selectedGoal.targetAmount - selectedGoal.currentAmount).toLocaleString('en-US', { maximumFractionDigits: 0 })}</span>
                  </div>
                  <div className="detail-item">
                    <span className="label">Progress</span>
                    <span className="value">{calculateProgress(selectedGoal).toFixed(1)}%</span>
                  </div>
                </div>
              </div>

              <div className="cards-section">
                <h4>Cards in Goal</h4>
                <p className="cards-count">{selectedGoal.cards} cards tracked</p>
              </div>

              <div className="action-buttons">
                <button className="btn btn-primary">Add Cards</button>
                <button className="btn btn-secondary">Update Progress</button>
                <button className="btn btn-secondary">Edit Goal</button>
                <button
                  className="btn btn-danger"
                  onClick={() => handleDeleteGoal(selectedGoal.id)}
                >
                  Delete Goal
                </button>
              </div>
            </div>

            <div className="tips-section">
              <h4>💡 Goal Tips</h4>
              <ul>
                <li>Set realistic timelines for your goals</li>
                <li>Break large goals into smaller milestones</li>
                <li>Review progress monthly</li>
                <li>Adjust targets based on market conditions</li>
                <li>Track all cards contributing to each goal</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      <div className="goals-strategies">
        <h3>📊 Goal Setting Strategies</h3>
        <div className="strategies-grid">
          <div className="strategy-card">
            <h4>Collection Goals</h4>
            <p>Build a complete set or player collection. Focus on acquiring specific cards to complete your collection.</p>
            <ul>
              <li>Define the complete set</li>
              <li>Track missing cards</li>
              <li>Set budget per card</li>
              <li>Monitor market prices</li>
            </ul>
          </div>

          <div className="strategy-card">
            <h4>Profit Goals</h4>
            <p>Generate returns through flipping. Set profit targets and track ROI on your investments.</p>
            <ul>
              <li>Set profit percentage targets</li>
              <li>Track buy/sell prices</li>
              <li>Monitor market trends</li>
              <li>Calculate fees and taxes</li>
            </ul>
          </div>

          <div className="strategy-card">
            <h4>Investment Goals</h4>
            <p>Build long-term value. Focus on cards with appreciation potential and hold for growth.</p>
            <ul>
              <li>Research rookie cards</li>
              <li>Monitor player performance</li>
              <li>Track market trends</li>
              <li>Plan exit strategy</li>
            </ul>
          </div>

          <div className="strategy-card">
            <h4>Milestone Goals</h4>
            <p>Achieve specific milestones like owning a PSA 10 or reaching a portfolio value target.</p>
            <ul>
              <li>Define clear milestones</li>
              <li>Set realistic timelines</li>
              <li>Track progress regularly</li>
              <li>Celebrate achievements</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
