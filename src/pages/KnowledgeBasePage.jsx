import React, { useState } from 'react';
import './KnowledgeBasePage.css';

const KnowledgeBasePage = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [expandedCategory, setExpandedCategory] = useState('getting-started');

  const categories = [
    {
      id: 'getting-started',
      name: 'Getting Started',
      icon: '🚀',
      description: 'Learn the basics of CardSparky',
      articles: [
        {
          id: 'gs-1',
          title: 'Welcome to CardSparky',
          description: 'An introduction to the CardSparky platform',
          views: 1234,
          helpful: 89,
          content: `Welcome to CardSparky! This guide will help you get started with our platform.

## What is CardSparky?

CardSparky is a comprehensive platform for sports card collectors, investors, and enthusiasts. We provide tools for managing your collection, tracking prices, and connecting with other collectors.

## Key Features

- **My Cards**: Organize and track your collection
- **Price Tracking**: Monitor card values across multiple platforms
- **Learn Hub**: Educational resources for collectors
- **Community Forum**: Connect with other collectors
- **Live Chat Support**: Get help when you need it

## Getting Started

1. Create an account
2. Add your first cards to your collection
3. Explore the Learn Hub for educational content
4. Join the Community Forum
5. Use Live Chat if you have questions

## Next Steps

- Read our beginner's guide
- Explore the My Cards section
- Check out the Learn Hub
- Join the Community Forum`
        },
        {
          id: 'gs-2',
          title: 'Creating Your Account',
          description: 'Step-by-step guide to creating a CardSparky account',
          views: 856,
          helpful: 92,
          content: `# Creating Your Account

## Step 1: Sign Up

Visit the CardSparky homepage and click "Sign Up". You'll need:
- Email address
- Password (at least 8 characters)
- Username

## Step 2: Verify Your Email

Check your email for a verification link and click it to confirm your account.

## Step 3: Complete Your Profile

Add your profile information:
- Display name
- Avatar
- Bio
- Collecting interests

## Step 4: Start Collecting

You're ready to start using CardSparky!`
        }
      ]
    },
    {
      id: 'my-cards',
      name: 'My Cards',
      icon: '🎴',
      description: 'Manage your card collection',
      articles: [
        {
          id: 'mc-1',
          title: 'Adding Cards to Your Collection',
          description: 'How to add cards to your My Cards section',
          views: 2341,
          helpful: 94,
          content: `# Adding Cards to Your Collection

## Method 1: Manual Entry

1. Go to My Cards > Add Cards
2. Fill in the card details:
   - Card name
   - Player/Character
   - Set
   - Card number
   - Condition
   - Quantity
3. Click "Add Card"

## Method 2: API Search

1. Use the search feature to find cards
2. Select from search results
3. Adjust quantity and condition
4. Click "Add to Collection"

## Method 3: Bulk Import

1. Prepare a CSV file with your cards
2. Go to My Cards > Import
3. Upload your file
4. Review and confirm

## Tips

- Use the condition guide to accurately grade your cards
- Add notes about special features or variations
- Take photos of valuable cards`
        },
        {
          id: 'mc-2',
          title: 'Organizing Your Collection',
          description: 'Best practices for organizing your cards',
          views: 1567,
          helpful: 87,
          content: `# Organizing Your Collection

## By Sport

Organize your collection by sport:
- Baseball
- Basketball
- Football
- Hockey
- Soccer

## By Era

- Vintage (pre-1980)
- Modern (1980-2000)
- Contemporary (2000+)

## By Value

- High value (>$100)
- Medium value ($10-$100)
- Low value (<$10)

## Using Tags

Create custom tags for:
- Favorite players
- Specific sets
- Condition levels
- Investment pieces`
        }
      ]
    },
    {
      id: 'pricing',
      name: 'Pricing & Valuation',
      icon: '💰',
      description: 'Understanding card pricing',
      articles: [
        {
          id: 'pr-1',
          title: 'How Card Prices Are Determined',
          description: 'Factors that affect card values',
          views: 1892,
          helpful: 91,
          content: `# How Card Prices Are Determined

## Key Factors

### Rarity
- Print run size
- Limited editions
- Error cards
- Rookie cards

### Condition
- Professional grading
- Visual appeal
- Preservation

### Demand
- Player popularity
- Team loyalty
- Market trends
- Collector interest

### Age
- Vintage premium
- Nostalgia factor
- Scarcity increases
- Historical significance

## Price Sources

We aggregate prices from:
- eBay
- PriceCharting
- SportsCardsPro
- PWCC Auctions

## Market Trends

Monitor trends to make informed decisions about buying and selling.`
        }
      ]
    },
    {
      id: 'grading',
      name: 'Grading & Authentication',
      icon: '🔍',
      description: 'Understanding card grading',
      articles: [
        {
          id: 'gr-1',
          title: 'Card Grading Guide',
          description: 'Understanding the grading scale',
          views: 2156,
          helpful: 93,
          content: `# Card Grading Guide

## Grading Scale

### 10 - Gem Mint
Perfect or near-perfect condition

### 9 - Mint
Excellent condition with minimal wear

### 8 - Near Mint/Mint
Slight wear visible

### 7 - Excellent/Mint
Light wear

### 6 - Excellent
Noticeable wear

### 5 - Very Good/Excellent
Significant wear

### 4 - Very Good
Heavy wear

### 3 - Good
Very heavy wear

### 2 - Good
Extreme wear

### 1 - Poor
Barely collectible

## What Affects Grade

- Centering
- Corners
- Edges
- Surface
- Color

## Professional Grading

Consider professional grading for:
- High-value cards
- Vintage cards
- Cards you plan to sell
- Investment pieces`
        }
      ]
    },
    {
      id: 'community',
      name: 'Community',
      icon: '🤝',
      description: 'Community features and guidelines',
      articles: [
        {
          id: 'cm-1',
          title: 'Community Forum Guidelines',
          description: 'Rules and best practices for the forum',
          views: 1234,
          helpful: 88,
          content: `# Community Forum Guidelines

## Be Respectful

- Treat others with respect
- No harassment or bullying
- Disagree respectfully
- No hate speech

## Stay On Topic

- Keep discussions relevant
- Use appropriate categories
- Search before posting duplicates
- Use clear titles

## Share Knowledge

- Help other collectors
- Share your expertise
- Provide sources
- Cite your information

## No Spam

- No promotional content
- No excessive self-promotion
- No duplicate posts
- No off-topic links

## Report Issues

If you see inappropriate content:
1. Click the report button
2. Select the reason
3. Provide details
4. Submit

Our moderation team will review and take action.`
        }
      ]
    }
  ];

  const allArticles = categories.flatMap(cat => 
    cat.articles.map(article => ({ ...article, categoryId: cat.id, categoryName: cat.name }))
  );

  const filteredArticles = searchQuery.trim() === '' 
    ? allArticles 
    : allArticles.filter(article =>
        article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        article.description.toLowerCase().includes(searchQuery.toLowerCase())
      );

  const selectedCategory = categories.find(c => c.id === expandedCategory);
  const categoryArticles = selectedCategory?.articles || [];

  return (
    <div className="knowledge-base-page">
      <div className="kb-header">
        <h1>📚 Knowledge Base</h1>
        <p>Find answers to your questions about CardSparky</p>
      </div>

      <div className="kb-search">
        <input
          type="text"
          placeholder="Search articles..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="search-input"
        />
        <span className="search-icon">🔍</span>
      </div>

      <div className="kb-container">
        {selectedArticle ? (
          // Article View
          <div className="article-view">
            <button
              className="back-btn"
              onClick={() => setSelectedArticle(null)}
            >
              ← Back to Knowledge Base
            </button>

            <div className="article-header">
              <h2>{selectedArticle.title}</h2>
              <div className="article-meta">
                <span className="meta-item">
                  <span className="meta-icon">👁️</span>
                  {selectedArticle.views} views
                </span>
                <span className="meta-item">
                  <span className="meta-icon">👍</span>
                  {selectedArticle.helpful}% helpful
                </span>
              </div>
            </div>

            <div className="article-content">
              {selectedArticle.content.split('\n').map((line, idx) => {
                if (line.startsWith('# ')) {
                  return <h2 key={idx}>{line.replace('# ', '')}</h2>;
                }
                if (line.startsWith('## ')) {
                  return <h3 key={idx}>{line.replace('## ', '')}</h3>;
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

            <div className="article-footer">
              <p>Was this article helpful?</p>
              <div className="feedback-buttons">
                <button className="feedback-btn yes">👍 Yes</button>
                <button className="feedback-btn no">👎 No</button>
              </div>
            </div>
          </div>
        ) : searchQuery.trim() !== '' ? (
          // Search Results
          <div className="search-results">
            <h2>Search Results ({filteredArticles.length})</h2>
            <div className="articles-list">
              {filteredArticles.length > 0 ? (
                filteredArticles.map(article => (
                  <div
                    key={article.id}
                    className="article-item"
                    onClick={() => setSelectedArticle(article)}
                  >
                    <div className="article-info">
                      <h3>{article.title}</h3>
                      <p>{article.description}</p>
                      <span className="article-category">{article.categoryName}</span>
                    </div>
                    <div className="article-stats">
                      <span className="stat">👁️ {article.views}</span>
                      <span className="stat">👍 {article.helpful}%</span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="no-results">No articles found. Try a different search.</p>
              )}
            </div>
          </div>
        ) : (
          // Category View
          <div className="categories-view">
            <div className="categories-grid">
              {categories.map(category => (
                <div
                  key={category.id}
                  className={`category-card ${expandedCategory === category.id ? 'expanded' : ''}`}
                  onClick={() => setExpandedCategory(expandedCategory === category.id ? null : category.id)}
                >
                  <div className="category-header-card">
                    <span className="category-icon">{category.icon}</span>
                    <h3>{category.name}</h3>
                  </div>
                  <p className="category-description">{category.description}</p>
                  <span className="article-count">{category.articles.length} articles</span>

                  {expandedCategory === category.id && (
                    <div className="category-articles">
                      {category.articles.map(article => (
                        <div
                          key={article.id}
                          className="article-link"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedArticle(article);
                          }}
                        >
                          <h4>{article.title}</h4>
                          <p>{article.description}</p>
                          <div className="article-link-stats">
                            <span>👁️ {article.views}</span>
                            <span>👍 {article.helpful}%</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default KnowledgeBasePage;
