import React, { useState, useMemo } from 'react';
import './LearnHubReorganized.css';
import KnowledgeCheck from './KnowledgeCheck';
import LearnHubSearch from './LearnHubSearch';
import { markComplete } from './learnProgress';

// Map Academy categories to canonical registry categories for cross-linking
const ACADEMY_TO_REGISTRY_CATEGORY = {
  fundamentals: 'start-here',
  valuation: 'buying',
  storage: 'care',
  advanced: 'selling',
};

// Registry helpers are passed in as props (from LearnHubShell) to avoid a
// circular import between this file and learnRegistry.js.
const LearnHubReorganized = ({ getByCategory, navigateToSection } = {}) => {
  const [activeCategory, setActiveCategory] = useState('fundamentals');
  const [activeTab, setActiveTab] = useState('collecting-101');
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [showKnowledgeCheck, setShowKnowledgeCheck] = useState(false);
  const [completedLessons, setCompletedLessons] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFilters, setSearchFilters] = useState({});

  const categories = {
    fundamentals: {
      name: 'Fundamentals',
      icon: '📚',
      description: 'Core concepts and basics',
      tabs: {
        'collecting-101': {
          name: 'Collecting 101',
          description: 'Introduction to card collecting',
          lessons: [
            {
              id: 'intro-collecting',
              title: 'Introduction to Card Collecting',
              description: 'Learn the basics of card collecting',
              duration: '15 min',
              difficulty: 'beginner',
              content: `Card collecting is a rewarding hobby that combines passion, investment, and community. Whether you're interested in sports cards, trading cards, or collectible cards, this guide will help you get started.

## Why Collect Cards?

1. **Personal Enjoyment** - Build a collection of your favorite players or characters
2. **Investment Potential** - Some cards appreciate significantly in value
3. **Community** - Connect with other collectors and enthusiasts
4. **Nostalgia** - Relive memories from your favorite sports or entertainment

## Types of Cards

- **Sports Cards** - Baseball, basketball, football, hockey, soccer
- **Trading Cards** - Pokémon, Magic: The Gathering, Yu-Gi-Oh
- **Non-Sports Cards** - Entertainment, historical, special editions
- **Autographed Cards** - Signed by athletes or celebrities

## Getting Started

1. Choose your niche - What interests you most?
2. Research the market - Learn about pricing and rarity
3. Start small - Begin with affordable cards
4. Join communities - Connect with other collectors
5. Learn grading - Understand card condition and value

## Key Takeaways

- Card collecting is accessible to everyone
- Start with what you're passionate about
- Research before you buy
- Connect with the community
- Have fun with your collection!`,
              knowledgeCheck: {
                id: 'kc-intro',
                title: 'Collecting 101 Quiz',
                questions: [
                  {
                    id: 'q1',
                    question: 'What are the main reasons people collect cards?',
                    options: [
                      'Personal enjoyment only',
                      'Investment potential only',
                      'Personal enjoyment, investment potential, and community',
                      'To make quick money'
                    ],
                    correctAnswer: 'Personal enjoyment, investment potential, and community',
                    hint: 'Consider all the benefits mentioned in the introduction'
                  },
                  {
                    id: 'q2',
                    question: 'Which of these is NOT a type of collectible card?',
                    options: [
                      'Sports cards',
                      'Trading cards',
                      'Non-sports cards',
                      'Digital-only cards'
                    ],
                    correctAnswer: 'Digital-only cards',
                    hint: 'Think about physical collectible cards'
                  }
                ]
              }
            },
            {
              id: 'types-of-cards',
              title: 'Types of Cards',
              description: 'Explore different card categories',
              duration: '12 min',
              difficulty: 'beginner',
              content: `Understanding the different types of cards available will help you find your collecting niche.

## Sports Cards

Sports cards feature athletes from various sports:
- **Baseball** - Most popular and longest-running
- **Basketball** - Growing market with high-value cards
- **Football** - NFL cards are highly collectible
- **Hockey** - NHL cards with dedicated collectors
- **Soccer** - International appeal and growing market

## Trading Cards

Strategic card games with collectible cards:
- **Pokémon** - Massive market with vintage cards worth thousands
- **Magic: The Gathering** - Complex gameplay with valuable cards
- **Yu-Gi-Oh** - Japanese trading card game
- **Other TCGs** - Various games with active communities

## Non-Sports Cards

Cards featuring entertainment and historical content:
- **Entertainment** - Movies, TV shows, celebrities
- **Historical** - Historical figures and events
- **Special Editions** - Limited releases and commemoratives

## Autographed Cards

Cards signed by athletes or celebrities:
- Increases value significantly
- Requires authentication
- Popular with serious collectors

## Choosing Your Niche

Consider:
- Your interests and passions
- Budget constraints
- Market availability
- Community size and activity`,
              knowledgeCheck: {
                id: 'kc-types',
                title: 'Types of Cards Quiz',
                questions: [
                  {
                    id: 'q1',
                    question: 'Which sport has the longest history of collectible cards?',
                    options: [
                      'Basketball',
                      'Baseball',
                      'Football',
                      'Hockey'
                    ],
                    correctAnswer: 'Baseball',
                    hint: 'Think about which sport started card collecting first'
                  }
                ]
              }
            }
          ]
        },
        'conditions': {
          name: 'Conditions',
          description: 'Card grading and condition assessment',
          lessons: [
            {
              id: 'card-condition-guide',
              title: 'Card Condition Guide',
              description: 'Learn how to assess card condition',
              duration: '18 min',
              difficulty: 'intermediate',
              content: `Card condition is one of the most important factors in determining value. Understanding the grading scale will help you evaluate cards accurately.

## Grading Scale

### Gem Mint (9.5-10)
- Nearly perfect condition
- Minimal to no visible flaws
- Highest value tier
- Rare to find

### Mint (9)
- Excellent condition
- Very slight wear
- Highly desirable
- Premium pricing

### Near Mint/Mint (8-8.5)
- Slight wear visible
- Well-preserved
- Good value retention
- Common for older cards

### Excellent/Mint (7-7.5)
- Light wear
- Still attractive
- Moderate value
- Typical for vintage cards

### Very Good/Excellent (5.5-6.5)
- Noticeable wear
- Still collectible
- Lower value
- Budget-friendly

### Good (3-5)
- Significant wear
- Visible damage
- Collector value
- Affordable

### Poor (1-2)
- Heavy damage
- Minimal value
- Novelty collecting
- Very affordable

## What Affects Condition?

- **Centering** - How centered the image is on the card
- **Corners** - Wear on the four corners
- **Edges** - Wear on the card edges
- **Surface** - Scratches, creases, or print spots
- **Color** - Fading or discoloration

## Professional Grading

- PSA (Professional Sports Authenticator)
- BGS/Beckett (Beckett Grading Services)
- SGC (Sportscard Guaranty)
- CGC (Certified Guaranty Company)`,
              knowledgeCheck: {
                id: 'kc-condition',
                title: 'Card Condition Quiz',
                questions: [
                  {
                    id: 'q1',
                    question: 'What is the highest grade on the standard grading scale?',
                    options: [
                      'Mint (9)',
                      'Gem Mint (9.5-10)',
                      'Perfect (10)',
                      'Flawless (11)'
                    ],
                    correctAnswer: 'Gem Mint (9.5-10)',
                    hint: 'Think about the highest possible condition'
                  }
                ]
              }
            },
            {
              id: 'grading-scale-explained',
              title: 'Grading Scale Explained',
              description: 'Deep dive into professional grading',
              duration: '20 min',
              difficulty: 'intermediate',
              content: `Professional grading services use standardized scales to evaluate and authenticate cards.

## Professional Grading Services

### PSA (Professional Sports Authenticator)
- Most popular service
- 1-10 scale
- Hologram authentication
- Widely recognized

### BGS/Beckett
- Subgrades for different aspects
- Subgrades: Centering, Corners, Edges, Surface
- Black label for high grades
- Premium pricing

### SGC
- Vintage card specialist
- Plastic slab holder
- Established since 1998
- Trusted for older cards

### CGC
- Newer service
- Growing popularity
- Competitive pricing
- Modern cards focus

## Understanding Subgrades

BGS provides subgrades for:
- **Centering** - Image placement on card
- **Corners** - Condition of all four corners
- **Edges** - Side wear and condition
- **Surface** - Print quality and scratches

## Value Impact

- Higher grades = exponentially higher value
- Gem Mint cards can be worth 10x+ more
- Professional grading adds credibility
- Slabbed cards easier to sell

## When to Grade

- High-value cards
- Vintage cards
- Cards you plan to sell
- Investment pieces
- Rare or special cards`,
              knowledgeCheck: {
                id: 'kc-grading',
                title: 'Grading Scale Quiz',
                questions: [
                  {
                    id: 'q1',
                    question: 'Which grading service is known for subgrades?',
                    options: [
                      'PSA',
                      'BGS/Beckett',
                      'SGC',
                      'CGC'
                    ],
                    correctAnswer: 'BGS/Beckett',
                    hint: 'Think about which service breaks down condition into parts'
                  }
                ]
              }
            }
          ]
        },
        'imperfections': {
          name: 'Imperfections',
          description: 'Understanding card defects',
          lessons: [
            {
              id: 'common-imperfections',
              title: 'Common Card Imperfections',
              description: 'Identify and understand card defects',
              duration: '16 min',
              difficulty: 'intermediate',
              content: `Every card has some level of imperfection. Learning to identify them helps you assess value accurately.

## Corner Wear

The most common imperfection:
- **Light wear** - Barely visible
- **Moderate wear** - Visible but not severe
- **Heavy wear** - Obvious damage
- **Creasing** - Permanent fold damage

## Edge Wear

Affects card edges:
- **Light fraying** - Minimal damage
- **Moderate wear** - Visible wear line
- **Heavy wear** - Significant damage
- **Chipping** - Pieces missing

## Surface Issues

Damage to the card face:
- **Print spots** - Manufacturing defects
- **Scratches** - Surface marks
- **Creases** - Fold lines
- **Stains** - Discoloration or marks

## Centering Problems

Image placement issues:
- **Off-center** - Image not centered
- **Severely off-center** - Major alignment issue
- **Reverse printed** - Rare printing error

## Color Issues

Discoloration and fading:
- **Fading** - Color loss over time
- **Yellowing** - Age-related discoloration
- **Staining** - Liquid or dirt damage
- **Foxing** - Brown spots on vintage cards

## Manufacturing Defects

Errors from production:
- **Print lines** - Ink lines on card
- **Miscuts** - Improper cutting
- **Double prints** - Image printed twice
- **Missing colors** - Incomplete printing

## Assessing Impact

- Minor imperfections = small value reduction
- Multiple imperfections = significant reduction
- Rare cards tolerate more damage
- Condition is relative to card age`,
              knowledgeCheck: {
                id: 'kc-imperfections',
                title: 'Imperfections Quiz',
                questions: [
                  {
                    id: 'q1',
                    question: 'What is the most common card imperfection?',
                    options: [
                      'Surface scratches',
                      'Corner wear',
                      'Centering issues',
                      'Color fading'
                    ],
                    correctAnswer: 'Corner wear',
                    hint: 'Think about which part of the card gets handled most'
                  }
                ]
              }
            }
          ]
        }
      }
    },
    valuation: {
      name: 'Valuation & Pricing',
      icon: '💰',
      description: 'Card pricing and value assessment',
      tabs: {
        'pricing-basics': {
          name: 'Pricing Basics',
          description: 'Learn how cards are priced',
          lessons: [
            {
              id: 'pricing-intro',
              title: 'Pricing Basics',
              description: 'Understanding card valuation',
              duration: '15 min',
              difficulty: 'beginner',
              content: `Card pricing is determined by multiple factors. Understanding these will help you make smart buying and selling decisions.

## Factors Affecting Price

### Rarity
- Print run size
- Limited editions
- Rookie cards
- Error cards

### Condition
- Grading score
- Professional certification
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

### Authenticity
- Verified genuine
- Professional grading
- Authentication services
- Provenance

## Pricing Resources

- **eBay Sold Listings** - Recent sales data
- **PriceCharting** - Aggregated pricing
- **PWCC Auctions** - High-end sales
- **TCGPlayer** - Trading card prices
- **Comps** - Comparable sales

## Market Trends

- Rookie cards typically appreciate
- Vintage cards hold value
- Modern cards volatile
- Graded cards more stable
- Autographed cards premium

## Setting Your Price

1. Research comparable sales
2. Check multiple sources
3. Consider condition
4. Factor in demand
5. Be realistic about value`,
              knowledgeCheck: {
                id: 'kc-pricing',
                title: 'Pricing Basics Quiz',
                questions: [
                  {
                    id: 'q1',
                    question: 'Which factor has the most impact on card price?',
                    options: [
                      'Card color',
                      'Rarity and condition',
                      'Card size',
                      'Card weight'
                    ],
                    correctAnswer: 'Rarity and condition',
                    hint: 'Think about what makes cards valuable'
                  }
                ]
              }
            }
          ]
        }
      }
    },
    storage: {
      name: 'Storage & Care',
      icon: '🛡️',
      description: 'Preservation and storage methods',
      tabs: {
        'storage-methods': {
          name: 'Storage Methods',
          description: 'How to properly store cards',
          lessons: [
            {
              id: 'storage-intro',
              title: 'Storage Methods',
              description: 'Proper card storage techniques',
              duration: '14 min',
              difficulty: 'beginner',
              content: `Proper storage is essential for preserving card value and condition.

## Storage Supplies

### Sleeves
- **Standard sleeves** - Basic protection
- **Penny sleeves** - Budget option
- **Premium sleeves** - Better protection
- **Archival sleeves** - Acid-free, long-term

### Toploaders
- **Regular toploaders** - Standard protection
- **One-touch holders** - Premium display
- **Magnetic holders** - Modern option
- **Graded card holders** - For slabbed cards

### Binders
- **3-ring binders** - Popular option
- **Side-loading pages** - Safer for cards
- **Archival pages** - Acid-free
- **Protective sleeves** - Extra layer

### Boxes
- **Cardboard boxes** - Budget storage
- **Plastic boxes** - Better protection
- **Acid-free boxes** - Long-term storage
- **Climate-controlled** - Premium option

## Storage Environment

### Temperature
- Keep consistent (65-70°F ideal)
- Avoid extreme fluctuations
- No direct sunlight
- Away from heat sources

### Humidity
- 40-50% humidity ideal
- Avoid moisture
- Use dehumidifiers if needed
- Prevent mold and warping

### Location
- Cool, dry place
- Away from sunlight
- Avoid basements (moisture)
- Avoid attics (temperature)
- Safe from pets and children

## Organization Tips

- Organize by sport/game
- Sort by player or set
- Use inventory system
- Label boxes clearly
- Keep records updated`,
              knowledgeCheck: {
                id: 'kc-storage',
                title: 'Storage Methods Quiz',
                questions: [
                  {
                    id: 'q1',
                    question: 'What is the ideal humidity level for card storage?',
                    options: [
                      '20-30%',
                      '40-50%',
                      '60-70%',
                      '80-90%'
                    ],
                    correctAnswer: '40-50%',
                    hint: 'Think about preventing moisture damage'
                  }
                ]
              }
            }
          ]
        }
      }
    },
    advanced: {
      name: 'Advanced Topics',
      icon: '🚀',
      description: 'Investment strategies and advanced collecting',
      tabs: {
        'investment-strategies': {
          name: 'Investment Strategies',
          description: 'Advanced collecting and investment',
          lessons: [
            {
              id: 'investment-intro',
              title: 'Investment Strategies',
              description: 'Strategies for card investment',
              duration: '20 min',
              difficulty: 'advanced',
              content: `Card collecting can be both a hobby and an investment. Learn strategies for building value.

## Investment Principles

### Buy Quality
- Focus on high-grade cards
- Invest in graded cards
- Choose popular players
- Select limited editions

### Diversify
- Multiple sports
- Different eras
- Various price points
- Mix of players

### Research
- Study market trends
- Track price history
- Follow player news
- Monitor demand

### Patience
- Long-term holding
- Avoid panic selling
- Wait for appreciation
- Build gradually

## Investment Strategies

### Rookie Card Strategy
- Buy rookie cards of promising players
- Grade and hold
- Sell when player peaks
- High potential returns

### Vintage Strategy
- Focus on older cards
- Condition premium
- Limited supply
- Stable value

### Graded Card Strategy
- Buy undergraded cards
- Regrade for higher score
- Sell at premium
- Requires expertise

### Set Completion
- Complete vintage sets
- Rare and valuable
- Collector premium
- Long-term hold

## Risk Management

- Don't invest money you need
- Diversify your portfolio
- Understand the market
- Have exit strategy
- Keep records

## Market Cycles

- Rookie cards peak early
- Vintage appreciates slowly
- Trends change quickly
- Player performance matters
- Condition always important`,
              knowledgeCheck: {
                id: 'kc-investment',
                title: 'Investment Strategies Quiz',
                questions: [
                  {
                    id: 'q1',
                    question: 'What is the most important factor in card investment?',
                    options: [
                      'Buying cheap cards',
                      'Buying quality and doing research',
                      'Following trends blindly',
                      'Buying rare errors'
                    ],
                    correctAnswer: 'Buying quality and doing research',
                    hint: 'Think about long-term value'
                  }
                ]
              }
            }
          ]
        }
      }
    }
  };

  // Flatten all lessons for search
  const allLessons = useMemo(() => {
    const lessons = [];
    Object.values(categories).forEach(category => {
      Object.values(category.tabs).forEach(tab => {
        tab.lessons.forEach(lesson => {
          lessons.push({
            ...lesson,
            categoryId: Object.keys(categories).find(key => categories[key].tabs[Object.keys(categories[key].tabs).find(tabKey => categories[key].tabs[tabKey].lessons.includes(lesson))] === tab),
            tabId: Object.keys(category.tabs).find(tabKey => category.tabs[tabKey].lessons.includes(lesson))
          });
        });
      });
    });
    return lessons;
  }, []);

  // Filter lessons based on search
  const filteredLessons = useMemo(() => {
    if (!searchQuery && Object.keys(searchFilters).length === 0) {
      return allLessons;
    }

    return allLessons.filter(lesson => {
      const matchesQuery = !searchQuery || 
        lesson.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        lesson.description.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesDifficulty = !searchFilters.difficulty || 
        lesson.difficulty === searchFilters.difficulty;

      return matchesQuery && matchesDifficulty;
    });
  }, [searchQuery, searchFilters, allLessons]);

  const currentCategory = categories[activeCategory];
  const currentTab = currentCategory?.tabs[activeTab];
  const currentLesson = selectedLesson ? 
    allLessons.find(l => l.id === selectedLesson) : 
    null;

  const handleLessonSelect = (lessonId) => {
    setSelectedLesson(lessonId);
    setShowKnowledgeCheck(false);
  };

  const handleLessonComplete = () => {
    if (selectedLesson && !completedLessons.includes(selectedLesson)) {
      setCompletedLessons([...completedLessons, selectedLesson]);
    }
  };

  const handleKnowledgeCheckComplete = (score) => {
    handleLessonComplete();
    // Passing a quiz counts toward Learn Hub points/badges via the shared,
    // server-synced progress store (credits the Academy section).
    markComplete('academy');
    setShowKnowledgeCheck(false);
  };

  return (
    <div className="learn-hub-container">
      <div className="learn-hub-header">
        <h1>📚 Learn Hub</h1>
        <p>Master card collecting with our comprehensive guides and resources</p>
      </div>

      <LearnHubSearch 
        onSearch={(query, filters) => {
          setSearchQuery(query);
          setSearchFilters(filters);
        }}
      />

      <div className="learn-hub-content">
        {/* Sidebar Navigation */}
        <aside className="learn-hub-sidebar">
          <div className="categories-list">
            {Object.entries(categories).map(([catId, category]) => (
              <div key={catId} className="category-group">
                <button
                  className={`category-btn ${activeCategory === catId ? 'active' : ''}`}
                  onClick={() => {
                    setActiveCategory(catId);
                    const firstTabId = Object.keys(category.tabs)[0];
                    setActiveTab(firstTabId);
                    setSelectedLesson(null);
                  }}
                >
                  <span className="category-icon">{category.icon}</span>
                  <span className="category-name">{category.name}</span>
                </button>
              </div>
            ))}
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="learn-hub-main">
          {selectedLesson && currentLesson ? (
            // Lesson View
            <div className="lesson-view">
              <div className="lesson-header">
                <button 
                  className="back-btn"
                  onClick={() => setSelectedLesson(null)}
                >
                  ← Back to Lessons
                </button>
                <h2>{currentLesson.title}</h2>
                <div className="lesson-meta">
                  <span className="difficulty-badge" data-difficulty={currentLesson.difficulty}>
                    {currentLesson.difficulty}
                  </span>
                  <span className="duration">⏱️ {currentLesson.duration}</span>
                </div>
              </div>

              {!showKnowledgeCheck ? (
                <div className="lesson-content">
                  <div className="lesson-body">
                    {currentLesson.content.split('\n').map((paragraph, idx) => {
                      if (paragraph.startsWith('##')) {
                        return <h3 key={idx}>{paragraph.replace('## ', '')}</h3>;
                      }
                      if (paragraph.startsWith('###')) {
                        return <h4 key={idx}>{paragraph.replace('### ', '')}</h4>;
                      }
                      if (paragraph.startsWith('-')) {
                        return <li key={idx}>{paragraph.replace('- ', '')}</li>;
                      }
                      if (paragraph.trim()) {
                        return <p key={idx}>{paragraph}</p>;
                      }
                      return null;
                    })}
                  </div>

                  <div className="lesson-actions">
                    {currentLesson.knowledgeCheck && (
                      <button 
                        className="btn btn-primary"
                        onClick={() => setShowKnowledgeCheck(true)}
                      >
                        📝 Take Knowledge Check
                      </button>
                    )}
                    <button 
                      className="btn btn-secondary"
                      onClick={handleLessonComplete}
                      disabled={completedLessons.includes(selectedLesson)}
                    >
                      {completedLessons.includes(selectedLesson) ? '✓ Completed' : 'Mark as Complete'}
                    </button>
                  </div>
                </div>
              ) : (
                <KnowledgeCheck
                  checkId={currentLesson.knowledgeCheck.id}
                  title={currentLesson.knowledgeCheck.title}
                  questions={currentLesson.knowledgeCheck.questions}
                  difficulty={currentLesson.difficulty}
                  onComplete={handleKnowledgeCheckComplete}
                  onBack={() => setShowKnowledgeCheck(false)}
                />
              )}
            </div>
          ) : (
            // Lessons List View
            <div className="lessons-list-view">
              {/* Category and Tab Navigation */}
              <div className="tabs-navigation">
                <div className="category-info">
                  <h2>{currentCategory?.name}</h2>
                  <p>{currentCategory?.description}</p>
                </div>

                {currentCategory && (
                  <div className="tabs-list">
                    {Object.entries(currentCategory.tabs).map(([tabId, tab]) => (
                      <button
                        key={tabId}
                        className={`tab-btn ${activeTab === tabId ? 'active' : ''}`}
                        onClick={() => {
                          setActiveTab(tabId);
                          setSelectedLesson(null);
                        }}
                      >
                        {tab.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Lessons Grid */}
              {currentTab && (
                <div className="lessons-grid">
                  {currentTab.lessons.map(lesson => (
                    <div 
                      key={lesson.id}
                      className={`lesson-card ${completedLessons.includes(lesson.id) ? 'completed' : ''}`}
                      onClick={() => handleLessonSelect(lesson.id)}
                    >
                      <div className="lesson-card-header">
                        <h3>{lesson.title}</h3>
                        {completedLessons.includes(lesson.id) && (
                          <span className="completed-badge">✓</span>
                        )}
                      </div>
                      <p className="lesson-description">{lesson.description}</p>
                      <div className="lesson-card-footer">
                        <span className="difficulty-badge" data-difficulty={lesson.difficulty}>
                          {lesson.difficulty}
                        </span>
                        <span className="duration">⏱️ {lesson.duration}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Related full guides (sourced from the Learn content registry) */}
              {(() => {
                if (!getByCategory || !navigateToSection) return null
                const regCat = ACADEMY_TO_REGISTRY_CATEGORY[activeCategory]
                const related = regCat ? getByCategory(regCat) : []
                if (!related.length) return null
                return (
                  <div className="related-guides" style={{ marginTop: '1.5rem' }}>
                    <h4 style={{ marginBottom: '0.5rem' }}>📖 Related full guides</h4>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                      {related.map(s => (
                        <button
                          key={s.key}
                          onClick={() => navigateToSection(s.key)}
                          style={{ textAlign: 'left', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.5rem 0.75rem', cursor: 'pointer', fontSize: '0.85rem', color: 'var(--text)' }}
                          title={s.summary}
                        >
                          {s.title} →
                        </button>
                      ))}
                    </div>
                  </div>
                )
              })()}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default LearnHubReorganized;
