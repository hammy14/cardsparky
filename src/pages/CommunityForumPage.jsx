import React, { useState } from 'react';
import './CommunityForumPage.css';

const CommunityForumPage = () => {
  const [activeCategory, setActiveCategory] = useState('general');
  const [selectedThread, setSelectedThread] = useState(null);
  const [showNewThread, setShowNewThread] = useState(false);
  const [newThreadTitle, setNewThreadTitle] = useState('');
  const [newThreadContent, setNewThreadContent] = useState('');
  const [userPoints, setUserPoints] = useState(245);
  const [userBadges, setUserBadges] = useState(['helpful', 'active']);

  const categories = [
    {
      id: 'general',
      name: 'General Discussion',
      icon: '💬',
      description: 'General topics and off-topic discussions',
      threads: 342,
      posts: 2156
    },
    {
      id: 'collecting',
      name: 'Card Collecting',
      icon: '🎴',
      description: 'Tips, tricks, and advice for collectors',
      threads: 521,
      posts: 4203
    },
    {
      id: 'pricing',
      name: 'Pricing & Valuation',
      icon: '💰',
      description: 'Discuss card prices and market trends',
      threads: 287,
      posts: 1842
    },
    {
      id: 'grading',
      name: 'Grading & Authentication',
      icon: '🔍',
      description: 'Questions about card grading and authentication',
      threads: 198,
      posts: 1456
    },
    {
      id: 'trading',
      name: 'Trading & Selling',
      icon: '🤝',
      description: 'Buy, sell, and trade cards with other collectors',
      threads: 612,
      posts: 3847
    },
    {
      id: 'storage',
      name: 'Storage & Care',
      icon: '🛡️',
      description: 'Best practices for storing and protecting cards',
      threads: 156,
      posts: 892
    }
  ];

  const threads = {
    general: [
      {
        id: 1,
        title: 'Welcome to CardSparky Community!',
        author: 'CardSparky Team',
        avatar: '🤖',
        replies: 45,
        views: 1203,
        lastReply: new Date(Date.now() - 2 * 60 * 60000),
        pinned: true,
        points: 150,
        badges: ['official']
      },
      {
        id: 2,
        title: 'Best way to organize a large collection?',
        author: 'CollectorPro',
        avatar: '👤',
        replies: 23,
        views: 456,
        lastReply: new Date(Date.now() - 4 * 60 * 60000),
        points: 85,
        badges: ['helpful']
      },
      {
        id: 3,
        title: 'New to collecting - where to start?',
        author: 'NewCollector',
        avatar: '👤',
        replies: 18,
        views: 234,
        lastReply: new Date(Date.now() - 6 * 60 * 60000),
        points: 62,
        badges: []
      }
    ],
    collecting: [
      {
        id: 4,
        title: 'Rookie cards worth investing in 2026',
        author: 'InvestmentGuru',
        avatar: '👤',
        replies: 67,
        views: 2341,
        lastReply: new Date(Date.now() - 1 * 60 * 60000),
        points: 234,
        badges: ['expert']
      },
      {
        id: 5,
        title: 'Vintage vs Modern - which should I focus on?',
        author: 'VintageCollector',
        avatar: '👤',
        replies: 42,
        views: 1203,
        lastReply: new Date(Date.now() - 3 * 60 * 60000),
        points: 156,
        badges: ['helpful']
      }
    ],
    pricing: [
      {
        id: 6,
        title: 'Market trends for Q2 2026',
        author: 'MarketAnalyst',
        avatar: '👤',
        replies: 34,
        views: 892,
        lastReply: new Date(Date.now() - 5 * 60 * 60000),
        points: 128,
        badges: ['expert']
      }
    ],
    grading: [
      {
        id: 7,
        title: 'PSA vs BGS - which is better?',
        author: 'GradingExpert',
        avatar: '👤',
        replies: 56,
        views: 1567,
        lastReply: new Date(Date.now() - 2 * 60 * 60000),
        points: 198,
        badges: ['expert']
      }
    ],
    trading: [
      {
        id: 8,
        title: 'Trading post - looking for specific cards',
        author: 'ActiveTrader',
        avatar: '👤',
        replies: 89,
        views: 2103,
        lastReply: new Date(Date.now() - 1 * 60 * 60000),
        points: 267,
        badges: ['active']
      }
    ],
    storage: [
      {
        id: 9,
        title: 'Best storage solutions for large collections',
        author: 'StorageExpert',
        avatar: '👤',
        replies: 28,
        views: 634,
        lastReply: new Date(Date.now() - 7 * 60 * 60000),
        points: 104,
        badges: ['helpful']
      }
    ]
  };

  const currentCategory = categories.find(c => c.id === activeCategory);
  const currentThreads = threads[activeCategory] || [];

  const handleCreateThread = () => {
    if (!newThreadTitle.trim() || !newThreadContent.trim()) return;

    const newThread = {
      id: Math.max(...currentThreads.map(t => t.id), 0) + 1,
      title: newThreadTitle,
      author: 'You',
      avatar: '👤',
      replies: 0,
      views: 1,
      lastReply: new Date(),
      points: 10,
      badges: []
    };

    threads[activeCategory] = [newThread, ...currentThreads];
    setNewThreadTitle('');
    setNewThreadContent('');
    setShowNewThread(false);
    setUserPoints(userPoints + 10);
  };

  const formatDate = (date) => {
    const now = new Date();
    const diff = now - date;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  const getBadgeColor = (badge) => {
    const colors = {
      official: '#3b82f6',
      expert: '#a855f7',
      helpful: '#10b981',
      active: '#f59e0b'
    };
    return colors[badge] || '#64748b';
  };

  return (
    <div className="community-forum-page">
      <div className="forum-header">
        <h1>🤝 Community Forum</h1>
        <p>Connect with other collectors, share experiences, and get advice</p>
      </div>

      <div className="forum-container">
        {/* Sidebar */}
        <aside className="forum-sidebar">
          <div className="user-stats">
            <div className="user-header">
              <div className="user-avatar">👤</div>
              <div className="user-info">
                <p className="user-name">You</p>
                <p className="user-level">Level 3</p>
              </div>
            </div>

            <div className="stats-grid">
              <div className="stat">
                <span className="stat-value">{userPoints}</span>
                <span className="stat-label">Points</span>
              </div>
              <div className="stat">
                <span className="stat-value">12</span>
                <span className="stat-label">Posts</span>
              </div>
              <div className="stat">
                <span className="stat-value">8</span>
                <span className="stat-label">Threads</span>
              </div>
            </div>

            <div className="user-badges">
              <p className="badges-label">Badges</p>
              <div className="badges-list">
                {userBadges.map(badge => (
                  <span
                    key={badge}
                    className="badge"
                    style={{ backgroundColor: getBadgeColor(badge) }}
                    title={badge}
                  >
                    {badge === 'helpful' && '⭐'}
                    {badge === 'active' && '🔥'}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <button
            className="btn-new-thread"
            onClick={() => setShowNewThread(true)}
          >
            ➕ New Thread
          </button>

          <div className="categories-list">
            <h3>Categories</h3>
            {categories.map(category => (
              <button
                key={category.id}
                className={`category-btn ${activeCategory === category.id ? 'active' : ''}`}
                onClick={() => {
                  setActiveCategory(category.id);
                  setSelectedThread(null);
                }}
              >
                <span className="category-icon">{category.icon}</span>
                <span className="category-name">{category.name}</span>
                <span className="category-count">{category.threads}</span>
              </button>
            ))}
          </div>
        </aside>

        {/* Main Content */}
        <main className="forum-main">
          {selectedThread ? (
            // Thread View
            <div className="thread-view">
              <button
                className="back-btn"
                onClick={() => setSelectedThread(null)}
              >
                ← Back to {currentCategory.name}
              </button>

              <div className="thread-header">
                <h2>{selectedThread.title}</h2>
                <div className="thread-meta">
                  <span className="meta-item">
                    <span className="meta-icon">👤</span>
                    {selectedThread.author}
                  </span>
                  <span className="meta-item">
                    <span className="meta-icon">💬</span>
                    {selectedThread.replies} replies
                  </span>
                  <span className="meta-item">
                    <span className="meta-icon">👁️</span>
                    {selectedThread.views} views
                  </span>
                </div>
              </div>

              <div className="thread-content">
                <div className="post original-post">
                  <div className="post-header">
                    <div className="post-author">
                      <div className="author-avatar">{selectedThread.avatar}</div>
                      <div className="author-info">
                        <p className="author-name">{selectedThread.author}</p>
                        <p className="author-meta">
                          {selectedThread.points} points • {selectedThread.badges.map(b => b).join(', ')}
                        </p>
                      </div>
                    </div>
                    <span className="post-time">{formatDate(selectedThread.lastReply)}</span>
                  </div>
                  <div className="post-body">
                    <p>This is the original post content. Users can read and discuss this topic here.</p>
                  </div>
                </div>

                <div className="replies-section">
                  <h3>Replies ({selectedThread.replies})</h3>
                  {[1, 2, 3].map(i => (
                    <div key={i} className="post reply-post">
                      <div className="post-header">
                        <div className="post-author">
                          <div className="author-avatar">👤</div>
                          <div className="author-info">
                            <p className="author-name">Community Member {i}</p>
                            <p className="author-meta">42 points</p>
                          </div>
                        </div>
                        <span className="post-time">{i}h ago</span>
                      </div>
                      <div className="post-body">
                        <p>Great question! Here's my take on this topic...</p>
                      </div>
                      <div className="post-actions">
                        <button className="action-btn">👍 Like</button>
                        <button className="action-btn">💬 Reply</button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="reply-form">
                  <h3>Add Your Reply</h3>
                  <textarea
                    placeholder="Share your thoughts..."
                    rows="5"
                  />
                  <button className="btn-submit">Post Reply</button>
                </div>
              </div>
            </div>
          ) : (
            // Category View
            <div className="category-view">
              <div className="category-header">
                <div className="category-info">
                  <h2>{currentCategory.icon} {currentCategory.name}</h2>
                  <p>{currentCategory.description}</p>
                </div>
                <div className="category-stats">
                  <div className="stat-box">
                    <span className="stat-number">{currentCategory.threads}</span>
                    <span className="stat-text">Threads</span>
                  </div>
                  <div className="stat-box">
                    <span className="stat-number">{currentCategory.posts}</span>
                    <span className="stat-text">Posts</span>
                  </div>
                </div>
              </div>

              <div className="threads-list">
                {currentThreads.map(thread => (
                  <div
                    key={thread.id}
                    className={`thread-item ${thread.pinned ? 'pinned' : ''}`}
                    onClick={() => setSelectedThread(thread)}
                  >
                    {thread.pinned && <span className="pinned-icon">📌</span>}
                    <div className="thread-main">
                      <h3 className="thread-title">{thread.title}</h3>
                      <div className="thread-info">
                        <span className="info-item">
                          <span className="info-icon">👤</span>
                          {thread.author}
                        </span>
                        <span className="info-item">
                          <span className="info-icon">💬</span>
                          {thread.replies} replies
                        </span>
                        <span className="info-item">
                          <span className="info-icon">👁️</span>
                          {thread.views} views
                        </span>
                        <span className="info-item">
                          <span className="info-icon">⏱️</span>
                          {formatDate(thread.lastReply)}
                        </span>
                      </div>
                      {thread.badges.length > 0 && (
                        <div className="thread-badges">
                          {thread.badges.map(badge => (
                            <span
                              key={badge}
                              className="badge-small"
                              style={{ backgroundColor: getBadgeColor(badge) }}
                            >
                              {badge}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="thread-stats">
                      <span className="points">{thread.points} pts</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* New Thread Modal */}
      {showNewThread && (
        <div className="modal-overlay" onClick={() => setShowNewThread(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Create New Thread</h2>
              <button
                className="modal-close"
                onClick={() => setShowNewThread(false)}
              >
                ✕
              </button>
            </div>

            <div className="modal-body">
              <div className="form-group">
                <label>Thread Title</label>
                <input
                  type="text"
                  placeholder="What's your question or topic?"
                  value={newThreadTitle}
                  onChange={(e) => setNewThreadTitle(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>Category</label>
                <select value={activeCategory}>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>
                      {cat.icon} {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Content</label>
                <textarea
                  placeholder="Describe your topic in detail..."
                  value={newThreadContent}
                  onChange={(e) => setNewThreadContent(e.target.value)}
                  rows="6"
                />
              </div>
            </div>

            <div className="modal-footer">
              <button
                className="btn-cancel"
                onClick={() => setShowNewThread(false)}
              >
                Cancel
              </button>
              <button
                className="btn-create"
                onClick={handleCreateThread}
                disabled={!newThreadTitle.trim() || !newThreadContent.trim()}
              >
                Create Thread
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CommunityForumPage;
