import React, { useState } from 'react';
import './KnowledgeCheck.css';

const KnowledgeCheck = ({ 
  checkId, 
  title, 
  questions = [], 
  difficulty = 'beginner',
  onComplete,
  onBack 
}) => {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [showResults, setShowResults] = useState(false);
  const [score, setScore] = useState(0);

  const currentQuestion = questions[currentQuestionIndex];
  const isLastQuestion = currentQuestionIndex === questions.length - 1;
  const allAnswered = questions.every(q => answers[q.id] !== undefined);

  const handleAnswerSelect = (answer) => {
    setAnswers({
      ...answers,
      [currentQuestion.id]: answer
    });
  };

  const handleNext = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const handleSubmit = () => {
    // Calculate score
    let correctCount = 0;
    questions.forEach(question => {
      if (answers[question.id] === question.correctAnswer) {
        correctCount++;
      }
    });
    const calculatedScore = Math.round((correctCount / questions.length) * 100);
    setScore(calculatedScore);
    setShowResults(true);
  };

  const handleRetry = () => {
    setCurrentQuestionIndex(0);
    setAnswers({});
    setShowResults(false);
    setScore(0);
  };

  const handleComplete = () => {
    if (onComplete) {
      onComplete(score);
    }
  };

  if (showResults) {
    const correctCount = questions.filter(q => answers[q.id] === q.correctAnswer).length;
    const passScore = 70;
    const passed = score >= passScore;

    return (
      <div className="knowledge-check-results">
        <div className="results-header">
          <h3>Quiz Complete!</h3>
          <div className={`score-display ${passed ? 'passed' : 'failed'}`}>
            <div className="score-number">{score}%</div>
            <div className="score-label">{passed ? 'Passed' : 'Try Again'}</div>
          </div>
        </div>

        <div className="results-summary">
          <p>You answered <strong>{correctCount} out of {questions.length}</strong> questions correctly.</p>
          {passed && <p className="success-message">🎉 Great job! You've mastered this topic.</p>}
          {!passed && <p className="retry-message">Keep learning! Review the material and try again.</p>}
        </div>

        <div className="results-breakdown">
          <h4>Question Breakdown</h4>
          <div className="results-list">
            {questions.map((question, idx) => {
              const isCorrect = answers[question.id] === question.correctAnswer;
              return (
                <div key={question.id} className={`result-item ${isCorrect ? 'correct' : 'incorrect'}`}>
                  <div className="result-number">Q{idx + 1}</div>
                  <div className="result-content">
                    <p className="result-question">{question.question}</p>
                    <p className="result-answer">
                      Your answer: <strong>{answers[question.id]}</strong>
                    </p>
                    {!isCorrect && (
                      <p className="correct-answer">
                        Correct answer: <strong>{question.correctAnswer}</strong>
                      </p>
                    )}
                  </div>
                  <div className="result-icon">
                    {isCorrect ? '✓' : '✗'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="results-actions">
          <button className="btn btn-secondary" onClick={handleRetry}>
            🔄 Retry Quiz
          </button>
          <button className="btn btn-primary" onClick={handleComplete}>
            ✓ Continue Learning
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="knowledge-check-container">
      <div className="kc-header">
        <h3>{title}</h3>
        <div className="kc-progress">
          <div className="progress-bar">
            <div 
              className="progress-fill" 
              style={{ width: `${((currentQuestionIndex + 1) / questions.length) * 100}%` }}
            />
          </div>
          <span className="progress-text">
            Question {currentQuestionIndex + 1} of {questions.length}
          </span>
        </div>
      </div>

      <div className="kc-content">
        <div className="question-container">
          <div className="question-header">
            <h4>{currentQuestion.question}</h4>
            <span className="difficulty-badge" data-difficulty={difficulty}>
              {difficulty}
            </span>
          </div>

          <div className="options-list">
            {currentQuestion.options.map((option, idx) => (
              <label key={idx} className="option-item">
                <input
                  type="radio"
                  name={`question-${currentQuestion.id}`}
                  value={option}
                  checked={answers[currentQuestion.id] === option}
                  onChange={() => handleAnswerSelect(option)}
                />
                <span className="option-text">{option}</span>
              </label>
            ))}
          </div>

          {currentQuestion.hint && (
            <div className="hint-box">
              <span className="hint-icon">💡</span>
              <p>{currentQuestion.hint}</p>
            </div>
          )}
        </div>
      </div>

      <div className="kc-footer">
        <div className="navigation-buttons">
          <button 
            className="btn btn-secondary"
            onClick={handlePrevious}
            disabled={currentQuestionIndex === 0}
          >
            ← Previous
          </button>

          {!isLastQuestion ? (
            <button 
              className="btn btn-secondary"
              onClick={handleNext}
              disabled={!answers[currentQuestion.id]}
            >
              Next →
            </button>
          ) : (
            <button 
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={!allAnswered}
            >
              Submit Quiz
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default KnowledgeCheck;
