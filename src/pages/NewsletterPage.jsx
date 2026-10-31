import { useState } from 'react';
import './NewsletterPage.css';

export default function NewsletterPage() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [selectedNewsletter, setSelectedNewsletter] = useState(null);
  const [preferences, setPreferences] = useState({
    marketMovers: true,
    rookieWatch: true,
    gradingTips: true,
    releaseReminders: true,
    investmentInsights: true,
    communityHighlights: true,
  });

  const newsletters = [
    {
      id: 1,
      name: 'Market Movers',
      icon: '📈',
      frequency: 'Weekly',
      description: 'Top performing cards and market trends',
      subscribers: 12450,
      latestIssue: 'May 12, 2026',
    },
    {
      id: 2,
      name: 'Rookie Watch',
      icon: '🌟',
      frequency: 'Bi-weekly',
      description: 'Emerging rookie cards to watch',
      subscribers: 8920,
      latestIssue: 'May 10, 2026',
    },
    {
      id: 3,
      name: 'Grading Tips',
      icon: '✅',
      frequency: 'Weekly',
      description: 'Expert grading advice and authentication',
      subscribers: 6780,
      latestIssue: 'May 11, 2026',
    },
    {
      id: 4,
      name: 'Release Reminders',
      icon: '📅',
      frequency: 'As needed',
      description: 'Upcoming product releases and drops',
      subscribers: 15230,
      latestIssue: 'May 13, 2026',
    },
    {
      id: 5,
      name: 'Investment Insights',
      icon: '💰',
      frequency: 'Monthly',
      description: 'Investment strategies and portfolio tips',
      subscribers: 9450,
      latestIssue: 'May 1, 2026',
    },
    {
      id: 6,
      name: 'Community Highlights',
      icon: '🏆',
      frequency: 'Weekly',
      description: 'Best collections and community stories',
      subscribers: 11200,
      latestIssue: 'May 12, 2026',
    },
  ];

  const sampleContent = [
    {
      title: 'LeBron James Cards Surge 15% This Week',
      category: 'Market Movers',
      date: 'May 12, 2026',
      excerpt: 'Recent playoff performance drives demand for LeBron cards...',
    },
    {
      title: 'Top 5 Rookie Cards to Watch in 2026',
      category: 'Rookie Watch',
      date: 'May 10, 2026',
      excerpt: 'These emerging rookies show strong potential for appreciation...',
    },
    {
      title: 'How to Spot Trimmed Cards',
      category: 'Grading Tips',
      date: 'May 11, 2026',
      excerpt: 'Expert tips for identifying cards that have been cut...',
    },
    {
      title: 'New Topps Release Coming May 20',
      category: 'Release Reminders',
      date: 'May 13, 2026',
      excerpt: 'Mark your calendar for the latest baseball release...',
    },
  ];

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (email) {
      setSubscribed(true);
      setEmail('');
      setTimeout(() => setSubscribed(false), 3000);
    }
  };

  const togglePreference = (key) => {
    setPreferences(prev => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  return (
    <div className="newsletter-page">
      <div className="page-header">
        <h1>📧 Newsletter & Alerts</h1>
        <p>Stay informed with curated content delivered to your inbox</p>
      </div>

      <div className="subscription-section">
        <div className="subscription-card">
          <h2>Subscribe to Our Newsletter</h2>
          <p>Get the latest market trends, rookie insights, and expert tips delivered weekly.</p>
          
          {subscribed ? (
            <div className="success-message">
              ✅ Thanks for subscribing! Check your email to confirm.
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="subscription-form">
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-primary">Subscribe</button>
            </form>
          )}

          <div className="benefits">
            <h4>What You'll Get:</h4>
            <ul>
              <li>📈 Weekly market analysis</li>
              <li>🌟 Rookie card recommendations</li>
              <li>✅ Grading and authentication tips</li>
              <li>📅 Release date reminders</li>
              <li>💰 Investment strategies</li>
              <li>🏆 Community highlights</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="newsletters-grid">
        {newsletters.map(newsletter => (
          <div
            key={newsletter.id}
            className={`newsletter-card ${selectedNewsletter?.id === newsletter.id ? 'selected' : ''}`}
            onClick={() => setSelectedNewsletter(selectedNewsletter?.id === newsletter.id ? null : newsletter)}
          >
            <div className="newsletter-icon">{newsletter.icon}</div>
            <h3>{newsletter.name}</h3>
            <p className="frequency">{newsletter.frequency}</p>
            <p className="description">{newsletter.description}</p>
            <div className="newsletter-stats">
              <span className="subscribers">{newsletter.subscribers.toLocaleString()} subscribers</span>
              <span className="latest">Latest: {newsletter.latestIssue}</span>
            </div>
          </div>
        ))}
      </div>

      {selectedNewsletter && (
        <div className="newsletter-detail-panel">
          <div className="detail-header">
            <h2>{selectedNewsletter.name}</h2>
            <button className="btn-close" onClick={() => setSelectedNewsletter(null)}>✕</button>
          </div>

          <div className="detail-content">
            <div className="newsletter-info">
              <div className="info-item">
                <span className="label">Frequency</span>
                <span className="value">{selectedNewsletter.frequency}</span>
              </div>
              <div className="info-item">
                <span className="label">Subscribers</span>
                <span className="value">{selectedNewsletter.subscribers.toLocaleString()}</span>
              </div>
              <div className="info-item">
                <span className="label">Latest Issue</span>
                <span className="value">{selectedNewsletter.latestIssue}</span>
              </div>
            </div>

            <div className="newsletter-description">
              <h3>About This Newsletter</h3>
              <p>{selectedNewsletter.description}</p>
            </div>

            <div className="action-buttons">
              <button className="btn btn-primary">Subscribe to {selectedNewsletter.name}</button>
              <button className="btn btn-secondary">View Latest Issue</button>
            </div>
          </div>
        </div>
      )}

      <div className="sample-content-section">
        <h3>📰 Sample Content</h3>
        <div className="sample-grid">
          {sampleContent.map((item, idx) => (
            <div key={idx} className="sample-card">
              <div className="sample-header">
                <span className="category-badge">{item.category}</span>
                <span className="date">{item.date}</span>
              </div>
              <h4>{item.title}</h4>
              <p>{item.excerpt}</p>
              <button className="btn btn-secondary">Read More</button>
            </div>
          ))}
        </div>
      </div>

      <div className="preferences-section">
        <h3>⚙️ Email Preferences</h3>
        <div className="preferences-card">
          <p>Choose which newsletters you'd like to receive:</p>
          <div className="preferences-list">
            {Object.entries(preferences).map(([key, value]) => {
              const labels = {
                marketMovers: 'Market Movers',
                rookieWatch: 'Rookie Watch',
                gradingTips: 'Grading Tips',
                releaseReminders: 'Release Reminders',
                investmentInsights: 'Investment Insights',
                communityHighlights: 'Community Highlights',
              };
              return (
                <div key={key} className="preference-item">
                  <input
                    type="checkbox"
                    id={key}
                    checked={value}
                    onChange={() => togglePreference(key)}
                  />
                  <label htmlFor={key}>{labels[key]}</label>
                </div>
              );
            })}
          </div>
          <button className="btn btn-primary">Save Preferences</button>
        </div>
      </div>

      <div className="faq-section">
        <h3>❓ FAQ</h3>
        <div className="faq-list">
          <div className="faq-item">
            <h4>How often will I receive emails?</h4>
            <p>Frequency varies by newsletter. Weekly newsletters send every Monday, bi-weekly on alternating Mondays, and monthly on the first of each month.</p>
          </div>

          <div className="faq-item">
            <h4>Can I unsubscribe anytime?</h4>
            <p>Yes! Every email includes an unsubscribe link. You can also manage your preferences in your account settings.</p>
          </div>

          <div className="faq-item">
            <h4>Will you share my email?</h4>
            <p>Never. We respect your privacy. Your email is only used for our newsletters and account communications.</p>
          </div>

          <div className="faq-item">
            <h4>Can I customize which newsletters I receive?</h4>
            <p>Absolutely! Use the preferences section above to choose exactly which newsletters you want to receive.</p>
          </div>

          <div className="faq-item">
            <h4>What if I miss an issue?</h4>
            <p>All past issues are available in your account dashboard. You can browse and read any newsletter anytime.</p>
          </div>
        </div>
      </div>

      <div className="alerts-section">
        <h3>🔔 Price Alerts</h3>
        <div className="alerts-card">
          <p>Set up alerts for specific cards and get notified when prices change:</p>
          <div className="alert-examples">
            <div className="alert-example">
              <span className="alert-type">Price Drop Alert</span>
              <p>Get notified when a card you're watching drops below your target price</p>
            </div>
            <div className="alert-example">
              <span className="alert-type">New Listing Alert</span>
              <p>Be the first to know when a specific card is listed for sale</p>
            </div>
            <div className="alert-example">
              <span className="alert-type">Trend Alert</span>
              <p>Get notified when a player or set starts trending upward</p>
            </div>
          </div>
          <button className="btn btn-primary">Set Up Price Alerts</button>
        </div>
      </div>
    </div>
  );
}
