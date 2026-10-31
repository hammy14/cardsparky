import { useState } from 'react';
import './SellingStrategyPage.css';

export default function SellingStrategyPage() {
  const [activeTab, setActiveTab] = useState('overview');

  const auctionVsFixed = [
    { factor: 'Best For', auction: 'Hot/trending cards', fixed: 'Steady sellers' },
    { factor: 'Price Control', auction: 'Less control', fixed: 'Full control' },
    { factor: 'Speed', auction: 'Slower (7 days)', fixed: 'Faster (varies)' },
    { factor: 'Fees', auction: 'Same as fixed', fixed: 'Same as auction' },
    { factor: 'Visibility', auction: 'Higher', fixed: 'Lower' },
    { factor: 'Best Price', auction: 'Often higher', fixed: 'Often lower' }
  ];

  const photoTips = [
    { tip: 'Use Natural Light', description: 'Photograph in daylight or bright indoor light' },
    { tip: 'Show All Angles', description: 'Take photos of front, back, and sides' },
    { tip: 'Close-ups', description: 'Show condition details (corners, edges, surface)' },
    { tip: 'Consistent Background', description: 'Use plain white or neutral background' },
    { tip: 'No Filters', description: 'Show true colors without filters' },
    { tip: 'Multiple Photos', description: 'Use 4-6 photos to show condition' }
  ];

  const titleOptimization = [
    { bad: 'Nice Card', good: '2020 Topps Chrome Jasson Dominguez Rookie PSA 8', reason: 'Specific details help buyers find your card' },
    { bad: 'Vintage Baseball', good: '1989 Topps Ken Griffey Jr. Rookie #1 PSA 7', reason: 'Include player, year, set, and grade' },
    { bad: 'Rare Card', good: '2021 Panini Prizm Luka Doncic Rookie Autograph', reason: 'Include key details that drive searches' }
  ];

  const offerStrategy = [
    { situation: 'Offer is 80%+ of asking', action: 'ACCEPT', reason: 'Good offer, take it' },
    { situation: 'Offer is 60-80% of asking', action: 'COUNTER', reason: 'Negotiate for better price' },
    { situation: 'Offer is <60% of asking', action: 'DECLINE', reason: 'Too low, wait for better offer' },
    { situation: 'Multiple offers', action: 'COUNTER HIGH', reason: 'Create bidding war' },
    { situation: 'No offers after 2 weeks', action: 'LOWER PRICE', reason: 'Price is too high' }
  ];

  const platformStrategies = [
    {
      platform: 'eBay',
      strategy: 'Use auction for hot cards, fixed price for steady sellers',
      tips: 'Optimize title, use all 12 photos, detailed description'
    },
    {
      platform: 'Facebook Groups',
      strategy: 'Direct negotiation, often lower prices but faster sales',
      tips: 'Build relationships, offer fair prices, respond quickly'
    },
    {
      platform: 'Card Shows',
      strategy: 'Negotiate in person, no shipping costs',
      tips: 'Price competitively, be willing to negotiate'
    },
    {
      platform: 'COMC',
      strategy: 'Consignment model, good for bulk selling',
      tips: 'Price competitively, use their shipping'
    }
  ];

  const commonMistakes = [
    { mistake: 'Poor Photos', impact: 'Fewer buyers, lower prices', fix: 'Use 6+ clear photos' },
    { mistake: 'Vague Title', impact: 'Fewer searches, fewer buyers', fix: 'Include all key details' },
    { mistake: 'Overpriced', impact: 'No offers, wasted time', fix: 'Price competitively' },
    { mistake: 'Poor Description', impact: 'Buyer questions, returns', fix: 'Be detailed and honest' },
    { mistake: 'Slow Shipping', impact: 'Negative feedback', fix: 'Ship within 2 days' },
    { mistake: 'Poor Packaging', impact: 'Damaged cards, returns', fix: 'Use proper packaging' }
  ];

  return (
    <div className="selling-strategy">
      <div className="guide-header">
        <h1>Selling Strategy Guide</h1>
        <p>Learn how to maximize profit when selling cards</p>
      </div>

      <div className="tabs-navigation">
        <button
          className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button
          className={`tab-btn ${activeTab === 'auction' ? 'active' : ''}`}
          onClick={() => setActiveTab('auction')}
        >
          Auction vs. Fixed
        </button>
        <button
          className={`tab-btn ${activeTab === 'photos' ? 'active' : ''}`}
          onClick={() => setActiveTab('photos')}
        >
          Photos & Titles
        </button>
        <button
          className={`tab-btn ${activeTab === 'offers' ? 'active' : ''}`}
          onClick={() => setActiveTab('offers')}
        >
          Offers & Negotiation
        </button>
      </div>

      <div className="tab-content">
        {activeTab === 'overview' && (
          <div className="content-section">
            <h2>Selling Strategy Overview</h2>
            <p>
              How you sell cards is just as important as what you sell. 
              The right strategy can increase your profit by 20-50%.
            </p>

            <div className="overview-boxes">
              <div className="box">
                <h3>Key Selling Principles</h3>
                <ul>
                  <li>Quality photos drive sales</li>
                  <li>Detailed titles help buyers find you</li>
                  <li>Competitive pricing sells faster</li>
                  <li>Fast shipping builds reputation</li>
                  <li>Good packaging prevents returns</li>
                </ul>
              </div>

              <div className="box">
                <h3>Platform Strategies</h3>
                {platformStrategies.map((item, idx) => (
                  <div key={idx} className="platform-strategy">
                    <strong>{item.platform}</strong>
                    <p>{item.strategy}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mistakes-section">
              <h3>Common Selling Mistakes</h3>
              <div className="mistakes-grid">
                {commonMistakes.map((item, idx) => (
                  <div key={idx} className="mistake">
                    <h4>❌ {item.mistake}</h4>
                    <p><strong>Impact:</strong> {item.impact}</p>
                    <p><strong>Fix:</strong> {item.fix}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'auction' && (
          <div className="content-section">
            <h2>Auction vs. Fixed Price</h2>
            <p>Choose the right selling format for your card:</p>

            <div className="comparison-table">
              <div className="table-header">
                <div className="col">Factor</div>
                <div className="col">Auction</div>
                <div className="col">Fixed Price</div>
              </div>
              {auctionVsFixed.map((item, idx) => (
                <div key={idx} className="table-row">
                  <div className="col"><strong>{item.factor}</strong></div>
                  <div className="col">{item.auction}</div>
                  <div className="col">{item.fixed}</div>
                </div>
              ))}
            </div>

            <div className="strategy-boxes">
              <div className="strategy-box auction">
                <h3>Use Auction For:</h3>
                <ul>
                  <li>Hot/trending cards</li>
                  <li>Rare cards</li>
                  <li>High-demand players</li>
                  <li>Cards you want top dollar for</li>
                </ul>
              </div>

              <div className="strategy-box fixed">
                <h3>Use Fixed Price For:</h3>
                <ul>
                  <li>Steady sellers</li>
                  <li>Common cards</li>
                  <li>Cards you want to move quickly</li>
                  <li>Bulk lots</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'photos' && (
          <div className="content-section">
            <h2>Photos & Titles</h2>
            <p>Quality photos and detailed titles are critical to selling success:</p>

            <div className="photo-tips">
              <h3>Photo Tips</h3>
              <div className="tips-grid">
                {photoTips.map((item, idx) => (
                  <div key={idx} className="tip-card">
                    <h4>{item.tip}</h4>
                    <p>{item.description}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="title-optimization">
              <h3>Title Optimization</h3>
              <div className="title-examples">
                {titleOptimization.map((item, idx) => (
                  <div key={idx} className="title-example">
                    <div className="bad">
                      <strong>❌ Bad:</strong> {item.bad}
                    </div>
                    <div className="good">
                      <strong>✅ Good:</strong> {item.good}
                    </div>
                    <p className="reason">{item.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'offers' && (
          <div className="content-section">
            <h2>Offers & Negotiation</h2>
            <p>How to handle offers and negotiate for better prices:</p>

            <div className="offer-strategy">
              <h3>Offer Response Strategy</h3>
              <div className="strategy-grid">
                {offerStrategy.map((item, idx) => (
                  <div key={idx} className="strategy-item">
                    <div className="situation">{item.situation}</div>
                    <div className={`action ${item.action.toLowerCase()}`}>{item.action}</div>
                    <div className="reason">{item.reason}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="negotiation-tips">
              <h3>💡 Negotiation Tips</h3>
              <ul>
                <li>Always counter if offer is too low</li>
                <li>Be willing to negotiate on price</li>
                <li>Respond quickly to offers</li>
                <li>Build relationships with repeat buyers</li>
                <li>Know your minimum acceptable price</li>
                <li>Don't be emotional about your cards</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
