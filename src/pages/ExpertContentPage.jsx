import React, { useState } from 'react';
import './ExpertContentPage.css';

const ExpertContentPage = () => {
  const [activeCategory, setActiveCategory] = useState('market-analysis');
  const [selectedContent, setSelectedContent] = useState(null);
  const [userLevel, setUserLevel] = useState(3);

  const categories = [
    {
      id: 'market-analysis',
      name: 'Market Analysis',
      icon: '📊',
      description: 'Deep dives into market trends and analysis',
      content: [
        {
          id: 'ma-1',
          title: 'Q2 2026 Market Trends Report',
          author: 'Market Analyst Pro',
          level: 'advanced',
          readTime: '15 min',
          views: 2341,
          rating: 4.8,
          locked: false,
          content: `# Q2 2026 Market Trends Report

## Executive Summary

The sports card market in Q2 2026 shows strong growth in vintage cards while modern cards remain volatile.

## Key Findings

### Vintage Cards (Pre-1980)
- Average price increase: 12% YoY
- High demand for PSA 8+ graded cards
- Rookie cards commanding premium prices
- Investment-grade cards showing stability

### Modern Cards (2000+)
- Volatility index: 8.2/10
- Rookie cards: +15% average
- Parallel cards: -5% average
- Autographed cards: +8% average

### Market Segments

#### High-Value Segment (>$1000)
- Dominated by vintage cards
- Limited supply driving prices
- Strong collector demand
- Investment focus

#### Mid-Value Segment ($100-$1000)
- Most active trading
- Good liquidity
- Moderate volatility
- Mix of vintage and modern

#### Budget Segment (<$100)
- High volume trading
- Speculative activity
- Trend-driven
- Entry-level collecting

## Recommendations

1. **For Investors**: Focus on PSA 8+ vintage cards
2. **For Collectors**: Diversify across eras
3. **For Traders**: Monitor parallel card trends

## Outlook

Expect continued growth in vintage segment with stabilization in modern cards.`,
          tags: ['market', 'trends', 'analysis', 'investment']
        },
        {
          id: 'ma-2',
          title: 'Rookie Card Investment Strategy 2026',
          author: 'Investment Expert',
          level: 'advanced',
          readTime: '12 min',
          views: 1856,
          rating: 4.7,
          locked: false,
          content: `# Rookie Card Investment Strategy 2026

## Introduction

Rookie cards remain one of the most reliable investment vehicles in the sports card market.

## Strategy Overview

### Phase 1: Identification (Months 1-2)
- Identify promising rookies
- Research player potential
- Analyze comparable sales
- Assess market demand

### Phase 2: Acquisition (Months 2-4)
- Buy raw cards at market price
- Focus on PSA 8-9 range
- Diversify across sports
- Build position gradually

### Phase 3: Grading (Months 4-6)
- Submit to PSA/BGS
- Wait for grading results
- Assess upgrade potential
- Plan exit strategy

### Phase 4: Exit (Months 6+)
- Monitor player performance
- Track market trends
- Sell at optimal time
- Reinvest profits

## Risk Management

- Never invest more than 5% in single card
- Diversify across multiple players
- Monitor player injuries
- Track market sentiment

## Expected Returns

- Conservative: 8-12% annually
- Moderate: 12-18% annually
- Aggressive: 18-25% annually`,
          tags: ['investment', 'rookie', 'strategy', 'returns']
        }
      ]
    },
    {
      id: 'player-profiles',
      name: 'Player Profiles',
      icon: '⭐',
      description: 'In-depth analysis of top players and their cards',
      content: [
        {
          id: 'pp-1',
          title: 'Top 10 Players to Collect in 2026',
          author: 'Sports Expert',
          level: 'intermediate',
          readTime: '18 min',
          views: 3421,
          rating: 4.9,
          locked: false,
          content: `# Top 10 Players to Collect in 2026

## 1. Rising Superstar - Baseball
- Rookie year: 2024
- Career stats: .315 AVG, 28 HR
- Card value trend: +45% YoY
- Recommendation: Strong buy

## 2. Emerging Talent - Basketball
- Rookie year: 2023
- Career stats: 22.5 PPG, 6.2 APG
- Card value trend: +38% YoY
- Recommendation: Buy

## 3. Veteran All-Star - Football
- Career: 12 years
- Career stats: 4,200+ passing yards/season
- Card value trend: Stable
- Recommendation: Hold

## 4. Young Phenom - Hockey
- Rookie year: 2025
- Career stats: 1.2 PPG
- Card value trend: +52% YoY
- Recommendation: Strong buy

## 5. International Star - Soccer
- Career: 8 years
- International goals: 45+
- Card value trend: +28% YoY
- Recommendation: Buy

## 6. Breakout Player - Baseball
- Rookie year: 2024
- Career stats: .298 AVG, 32 HR
- Card value trend: +41% YoY
- Recommendation: Strong buy

## 7. Consistent Performer - Basketball
- Career: 10 years
- Career stats: 18.5 PPG
- Card value trend: +12% YoY
- Recommendation: Hold

## 8. Future Hall of Famer - Football
- Career: 15 years
- Career stats: 500+ TD passes
- Card value trend: +8% YoY
- Recommendation: Collect

## 9. Rising Star - Hockey
- Rookie year: 2024
- Career stats: 0.95 PPG
- Card value trend: +35% YoY
- Recommendation: Buy

## 10. Emerging Talent - Soccer
- Rookie year: 2025
- International goals: 8
- Card value trend: +48% YoY
- Recommendation: Strong buy`,
          tags: ['players', 'analysis', 'recommendations', 'investment']
        }
      ]
    },
    {
      id: 'investment-guides',
      name: 'Investment Guides',
      icon: '💼',
      description: 'Comprehensive investment strategies and guides',
      content: [
        {
          id: 'ig-1',
          title: 'Building a $10K Card Portfolio',
          author: 'Portfolio Manager',
          level: 'intermediate',
          readTime: '20 min',
          views: 2156,
          rating: 4.6,
          locked: false,
          content: `# Building a $10K Card Portfolio

## Portfolio Allocation

### Vintage Cards (40% - $4,000)
- PSA 8+ graded cards
- Pre-1980 era
- Rookie cards preferred
- Stable value growth

### Modern Rookies (35% - $3,500)
- PSA 9-10 graded
- 2023-2025 rookies
- Diversified sports
- Growth potential

### Parallel Cards (15% - $1,500)
- Limited editions
- Numbered parallels
- Autographed variants
- Speculative plays

### Speculative (10% - $1,000)
- Emerging players
- Error cards
- Rare variants
- High risk/reward

## Implementation Timeline

### Month 1: Research & Planning
- Define investment goals
- Research market trends
- Identify target cards
- Set budget allocation

### Month 2-3: Initial Purchases
- Buy vintage foundation
- Acquire modern rookies
- Start parallel collection
- Monitor market

### Month 4-6: Optimization
- Rebalance portfolio
- Upgrade cards
- Add speculative plays
- Track performance

### Month 6+: Management
- Monitor holdings
- Rebalance quarterly
- Take profits
- Reinvest gains

## Expected Performance

- Year 1: 12-15% return
- Year 2: 10-12% return
- Year 3: 8-10% return
- Long-term: 10% average`,
          tags: ['portfolio', 'investment', 'allocation', 'strategy']
        }
      ]
    },
    {
      id: 'trading-strategies',
      name: 'Trading Strategies',
      icon: '📈',
      description: 'Advanced trading techniques and strategies',
      content: [
        {
          id: 'ts-1',
          title: 'Flipping Cards for Profit: Advanced Techniques',
          author: 'Trading Expert',
          level: 'advanced',
          readTime: '16 min',
          views: 1923,
          rating: 4.7,
          locked: false,
          content: `# Flipping Cards for Profit: Advanced Techniques

## Flipping Strategies

### Strategy 1: Grading Flip
- Buy raw cards at discount
- Submit to PSA/BGS
- Sell graded at premium
- Profit: 20-40%

### Strategy 2: Parallel Flip
- Buy base cards
- Identify parallel variants
- Sell parallels at premium
- Profit: 15-30%

### Strategy 3: Timing Flip
- Buy during market dips
- Hold 2-4 weeks
- Sell during rallies
- Profit: 10-25%

### Strategy 4: Player Flip
- Buy cards of emerging players
- Monitor player performance
- Sell after breakout
- Profit: 25-50%

## Risk Management

- Never invest more than 5% per card
- Set stop-loss at -15%
- Take profits at +30%
- Diversify across strategies

## Tools & Resources

- Price tracking software
- Market analysis tools
- Player performance data
- Trading platforms

## Expected Returns

- Conservative: 10-15% monthly
- Moderate: 15-25% monthly
- Aggressive: 25-40% monthly`,
          tags: ['trading', 'flipping', 'profit', 'strategies']
        }
      ]
    }
  ];

  const currentCategory = categories.find(c => c.id === activeCategory);
  const categoryContent = currentCategory?.content || [];

  const handleContentClick = (content) => {
    if (!content.locked || userLevel >= 3) {
      setSelectedContent(content);
    }
  };

  return (
    <div className="expert-content-page">
      <div className="expert-header">
        <h1>🎓 Expert Content</h1>
        <p>Advanced insights from industry experts and market analysts</p>
        <div className="user-level-badge">
          <span className="level-label">Your Level:</span>
          <span className="level-value">Level {userLevel}</span>
        </div>
      </div>

      <div className="expert-container">
        {selectedContent ? (
          // Content View
          <div className="content-view">
            <button
              className="back-btn"
              onClick={() => setSelectedContent(null)}
            >
              ← Back to {currentCategory.name}
            </button>

            <div className="content-header">
              <h2>{selectedContent.title}</h2>
              <div className="content-meta">
                <span className="meta-item">
                  <span className="meta-icon">✍️</span>
                  {selectedContent.author}
                </span>
                <span className="meta-item">
                  <span className="meta-icon">⏱️</span>
                  {selectedContent.readTime}
                </span>
                <span className="meta-item">
                  <span className="meta-icon">👁️</span>
                  {selectedContent.views} views
                </span>
                <span className="meta-item">
                  <span className="meta-icon">⭐</span>
                  {selectedContent.rating}
                </span>
              </div>
              <div className="content-tags">
                {selectedContent.tags.map(tag => (
                  <span key={tag} className="tag">{tag}</span>
                ))}
              </div>
            </div>

            <div className="content-body">
              {selectedContent.content.split('\n').map((line, idx) => {
                if (line.startsWith('# ')) {
                  return <h2 key={idx}>{line.replace('# ', '')}</h2>;
                }
                if (line.startsWith('## ')) {
                  return <h3 key={idx}>{line.replace('## ', '')}</h3>;
                }
                if (line.startsWith('### ')) {
                  return <h4 key={idx}>{line.replace('### ', '')}</h4>;
                }
                if (line.startsWith('- ')) {
                  return <li key={idx}>{line.replace('- ', '')}</li>;
                }
                if (line.trim()) {
                  return <p key={idx}>{line}</p>;
                }
                return null;
              })}
            </div>

            <div className="content-footer">
              <button className="btn-helpful">👍 Helpful</button>
              <button className="btn-share">📤 Share</button>
              <button className="btn-bookmark">🔖 Bookmark</button>
            </div>
          </div>
        ) : (
          // Category View
          <div className="category-view">
            <div className="categories-sidebar">
              <h3>Categories</h3>
              <div className="categories-list">
                {categories.map(category => (
                  <button
                    key={category.id}
                    className={`category-btn ${activeCategory === category.id ? 'active' : ''}`}
                    onClick={() => setActiveCategory(category.id)}
                  >
                    <span className="category-icon">{category.icon}</span>
                    <span className="category-name">{category.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="content-main">
              <div className="category-header">
                <h2>{currentCategory.icon} {currentCategory.name}</h2>
                <p>{currentCategory.description}</p>
              </div>

              <div className="content-grid">
                {categoryContent.map(content => (
                  <div
                    key={content.id}
                    className={`content-card ${content.locked && userLevel < 3 ? 'locked' : ''}`}
                    onClick={() => handleContentClick(content)}
                  >
                    {content.locked && userLevel < 3 && (
                      <div className="lock-overlay">
                        <span className="lock-icon">🔒</span>
                        <p>Level {3}+ Required</p>
                      </div>
                    )}

                    <div className="content-card-header">
                      <h3>{content.title}</h3>
                      <span className="level-badge" data-level={content.level}>
                        {content.level}
                      </span>
                    </div>

                    <div className="content-card-meta">
                      <span className="author">✍️ {content.author}</span>
                      <span className="read-time">⏱️ {content.readTime}</span>
                    </div>

                    <div className="content-card-stats">
                      <span className="views">👁️ {content.views}</span>
                      <span className="rating">⭐ {content.rating}</span>
                    </div>

                    <div className="content-card-tags">
                      {content.tags.slice(0, 2).map(tag => (
                        <span key={tag} className="tag-small">{tag}</span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ExpertContentPage;
