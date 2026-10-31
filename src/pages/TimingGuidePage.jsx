import { useState } from 'react';
import './TimingGuidePage.css';

export default function TimingGuidePage() {
  const [activeTab, setActiveTab] = useState('events');

  const timingEvents = [
    {
      event: 'Draft Day',
      timing: 'Annual (varies by sport)',
      opportunity: 'Rookie cards spike on draft day',
      strategy: 'Buy before draft, sell after',
      risk: 'Hype may not materialize'
    },
    {
      event: 'Rookie Season Starts',
      timing: 'September (NFL), October (NBA/MLB)',
      opportunity: 'Rookie cards gain value as player performs',
      strategy: 'Buy undervalued rookies, hold through season',
      risk: 'Player may underperform'
    },
    {
      event: 'All-Star Selection',
      timing: 'Mid-season',
      opportunity: 'All-Star cards spike in value',
      strategy: 'Buy before announcement, sell after',
      risk: 'Spike may be temporary'
    },
    {
      event: 'Playoff Run',
      timing: 'September-October (NFL), October-November (NBA), October (MLB)',
      opportunity: 'Cards of playoff teams spike',
      strategy: 'Buy playoff team cards, sell after elimination',
      risk: 'Team may be eliminated early'
    },
    {
      event: 'Award Season',
      timing: 'November-December',
      opportunity: 'MVP/Award winner cards spike',
      strategy: 'Buy before awards, sell after',
      risk: 'Predictions may be wrong'
    },
    {
      event: 'Trade Deadline',
      timing: 'Mid-season',
      opportunity: 'Traded player cards spike',
      strategy: 'Buy before trade rumors, sell after',
      risk: 'Trade may not happen'
    },
    {
      event: 'Off-Season Dip',
      timing: 'Off-season',
      opportunity: 'Cards drop in value during off-season',
      strategy: 'Buy during off-season, hold for season',
      risk: 'May drop further'
    },
    {
      event: 'Hot Streak',
      timing: 'During season',
      opportunity: 'Cards spike during hot streaks',
      strategy: 'Buy before streak, sell during peak',
      risk: 'Streak may end suddenly'
    }
  ];

  const hypeLifecycle = [
    {
      phase: 'Pre-Hype',
      description: 'Card is undervalued, few people interested',
      price: 'Low',
      action: 'BUY',
      timing: 'Early'
    },
    {
      phase: 'Building Hype',
      description: 'News breaks, interest starts growing',
      price: 'Rising',
      action: 'HOLD/BUY',
      timing: 'Early-Mid'
    },
    {
      phase: 'Peak Hype',
      description: 'Maximum interest, everyone talking about it',
      price: 'Peak',
      action: 'SELL',
      timing: 'Peak'
    },
    {
      phase: 'Hype Fading',
      description: 'Interest declining, news cycle moving on',
      price: 'Falling',
      action: 'SELL',
      timing: 'Late'
    },
    {
      phase: 'Post-Hype',
      description: 'Hype is gone, card settles at new value',
      price: 'Stable',
      action: 'HOLD/ANALYZE',
      timing: 'After'
    }
  ];

  const seasonalPatterns = [
    {
      season: 'Pre-Season',
      pattern: 'Cards start rising as season approaches',
      strategy: 'Buy undervalued cards before season'
    },
    {
      season: 'Regular Season',
      pattern: 'Cards fluctuate based on performance',
      strategy: 'Buy dips, sell peaks'
    },
    {
      season: 'Playoff Season',
      pattern: 'Cards spike for playoff teams',
      strategy: 'Buy playoff team cards'
    },
    {
      season: 'Off-Season',
      pattern: 'Cards drop in value',
      strategy: 'Buy during off-season dips'
    }
  ];

  const warningSignsHype = [
    'Card price up 100%+ in short time',
    'Social media buzz is extreme',
    'Everyone talking about the same card',
    'New collectors entering the market',
    'Mainstream media coverage',
    'Celebrity/influencer mentions',
    'FOMO (Fear of Missing Out) driving purchases'
  ];

  return (
    <div className="timing-guide">
      <div className="guide-header">
        <h1>Timing Guide for Flipping</h1>
        <p>Learn when to buy and sell cards for maximum profit</p>
      </div>

      <div className="tabs-navigation">
        <button
          className={`tab-btn ${activeTab === 'events' ? 'active' : ''}`}
          onClick={() => setActiveTab('events')}
        >
          Key Events
        </button>
        <button
          className={`tab-btn ${activeTab === 'hype' ? 'active' : ''}`}
          onClick={() => setActiveTab('hype')}
        >
          Hype Cycle
        </button>
        <button
          className={`tab-btn ${activeTab === 'seasonal' ? 'active' : ''}`}
          onClick={() => setActiveTab('seasonal')}
        >
          Seasonal Patterns
        </button>
        <button
          className={`tab-btn ${activeTab === 'warnings' ? 'active' : ''}`}
          onClick={() => setActiveTab('warnings')}
        >
          Warning Signs
        </button>
      </div>

      <div className="tab-content">
        {activeTab === 'events' && (
          <div className="content-section">
            <h2>Key Events That Drive Card Prices</h2>
            <p>
              Certain events create predictable spikes in card prices. 
              Smart flippers buy before these events and sell during the spike.
            </p>

            <div className="events-grid">
              {timingEvents.map((item, idx) => (
                <div key={idx} className="event-card">
                  <h3>{item.event}</h3>
                  <div className="event-detail">
                    <strong>Timing:</strong> {item.timing}
                  </div>
                  <div className="event-detail">
                    <strong>Opportunity:</strong> {item.opportunity}
                  </div>
                  <div className="event-detail strategy">
                    <strong>Strategy:</strong> {item.strategy}
                  </div>
                  <div className="event-detail risk">
                    <strong>Risk:</strong> {item.risk}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'hype' && (
          <div className="content-section">
            <h2>Understanding the Hype Cycle</h2>
            <p>
              Every card hype follows a predictable cycle. Understanding this cycle 
              helps you buy at the right time and sell before the crash.
            </p>

            <div className="hype-lifecycle">
              {hypeLifecycle.map((item, idx) => (
                <div key={idx} className="hype-phase">
                  <div className="phase-number">{idx + 1}</div>
                  <div className="phase-content">
                    <h3>{item.phase}</h3>
                    <p>{item.description}</p>
                    <div className="phase-metrics">
                      <div className="metric">
                        <span className="label">Price:</span>
                        <span className="value">{item.price}</span>
                      </div>
                      <div className="metric">
                        <span className="label">Action:</span>
                        <span className={`action ${item.action.toLowerCase()}`}>{item.action}</span>
                      </div>
                      <div className="metric">
                        <span className="label">Timing:</span>
                        <span className="value">{item.timing}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="hype-tips">
              <h3>💡 Hype Cycle Tips</h3>
              <ul>
                <li>Buy in Pre-Hype phase for best prices</li>
                <li>Sell at Peak Hype for maximum profit</li>
                <li>Don't hold through Hype Fading phase</li>
                <li>Avoid buying at Peak Hype</li>
                <li>Track hype cycles to predict future spikes</li>
              </ul>
            </div>
          </div>
        )}

        {activeTab === 'seasonal' && (
          <div className="content-section">
            <h2>Seasonal Patterns</h2>
            <p>
              Card prices follow seasonal patterns. Understanding these patterns 
              helps you time your buys and sells.
            </p>

            <div className="seasonal-grid">
              {seasonalPatterns.map((item, idx) => (
                <div key={idx} className="seasonal-card">
                  <h3>{item.season}</h3>
                  <p className="pattern">{item.pattern}</p>
                  <p className="strategy">📊 {item.strategy}</p>
                </div>
              ))}
            </div>

            <div className="seasonal-tips">
              <h3>Seasonal Strategy</h3>
              <div className="strategy-box">
                <h4>Best Time to Buy</h4>
                <p>Off-season when interest is low and prices are down</p>
              </div>
              <div className="strategy-box">
                <h4>Best Time to Sell</h4>
                <p>During season when interest is high and prices are up</p>
              </div>
              <div className="strategy-box">
                <h4>Avoid</h4>
                <p>Buying at peak season prices or selling during off-season</p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'warnings' && (
          <div className="content-section">
            <h2>Warning Signs of Hype Crash</h2>
            <p>
              Watch for these warning signs that hype is about to crash. 
              Sell before the crash to protect your profit.
            </p>

            <div className="warnings-list">
              {warningSignsHype.map((warning, idx) => (
                <div key={idx} className="warning-item">
                  <span className="warning-icon">⚠️</span>
                  <span className="warning-text">{warning}</span>
                </div>
              ))}
            </div>

            <div className="crash-prevention">
              <h3>How to Avoid Hype Crashes</h3>
              <div className="prevention-grid">
                <div className="prevention-item">
                  <strong>Set Profit Targets</strong>
                  <p>Sell when you hit your profit goal, don't get greedy</p>
                </div>
                <div className="prevention-item">
                  <strong>Use Stop Losses</strong>
                  <p>Sell if price drops below your buy price + fees</p>
                </div>
                <div className="prevention-item">
                  <strong>Don't Hold Too Long</strong>
                  <p>Sell within 2-4 weeks of buying</p>
                </div>
                <div className="prevention-item">
                  <strong>Diversify</strong>
                  <p>Don't put all money into one hype card</p>
                </div>
              </div>
            </div>

            <div className="real-example">
              <h3>Real Example: Hype Crash</h3>
              <p>
                A rookie card spikes from $20 to $100 after a great game. 
                You buy at $80 thinking it will go higher. The hype fades and 
                the card drops to $30. You lose $50 + fees. 
                <strong>Lesson: Sell at peak hype, don't hold hoping for more.</strong>
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
