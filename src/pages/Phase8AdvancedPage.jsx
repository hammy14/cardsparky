import { useState, useEffect } from 'react';
import './Phase8AdvancedPage.css';

export default function Phase8AdvancedPage() {
  const [activeTab, setActiveTab] = useState('marketplace');
  const [auctions, setAuctions] = useState([]);
  const [aiFeatures, setAiFeatures] = useState([]);
  const [products, setProducts] = useState([]);

  useEffect(() => {
    // Simulate fetching data
    setAuctions([
      { id: 1, title: 'PSA 10 LeBron James Rookie', startingBid: 5000, currentBid: 12500, endTime: '2 days' },
      { id: 2, title: 'BGS 9 Tom Brady Rookie', startingBid: 2000, currentBid: 4800, endTime: '1 day' },
      { id: 3, title: 'SGC 8 Mike Trout Rookie', startingBid: 3000, currentBid: 7200, endTime: '3 days' },
    ]);

    setAiFeatures([
      { id: 1, name: 'Card Identification', description: 'AI-powered card recognition from photos', icon: '🔍' },
      { id: 2, name: 'Price Prediction', description: 'ML-based price forecasting', icon: '📈' },
      { id: 3, name: 'Deal Scoring', description: 'AI evaluation of listing value', icon: '⭐' },
      { id: 4, name: 'Counterfeit Detection', description: 'Advanced authentication analysis', icon: '🛡️' },
      { id: 5, name: 'Recommendations', description: 'Personalized collection suggestions', icon: '💡' },
    ]);

    setProducts([
      { id: 1, name: 'Sealed Products', count: 1250, icon: '📦' },
      { id: 2, name: 'Memorabilia', count: 850, icon: '🏆' },
      { id: 3, name: 'Ticket Stubs', count: 420, icon: '🎫' },
      { id: 4, name: 'Comic Books', count: 2100, icon: '📚' },
      { id: 5, name: 'Funko Pops', count: 3500, icon: '🎨' },
      { id: 6, name: 'Video Games', count: 1800, icon: '🎮' },
    ]);
  }, []);

  return (
    <div className="phase8-page">
      <div className="page-header">
        <h1>🚀 Advanced Features & Expansion</h1>
        <p>Auction format, AI-powered features, and product expansion beyond cards</p>
      </div>

      <div className="tabs-nav">
        <button className={`tab-btn ${activeTab === 'marketplace' ? 'active' : ''}`} onClick={() => setActiveTab('marketplace')}>
          🏪 Marketplace
        </button>
        <button className={`tab-btn ${activeTab === 'ai' ? 'active' : ''}`} onClick={() => setActiveTab('ai')}>
          🤖 AI Features
        </button>
        <button className={`tab-btn ${activeTab === 'products' ? 'active' : ''}`} onClick={() => setActiveTab('products')}>
          📦 Products
        </button>
      </div>

      <div className="tab-content">
        {activeTab === 'marketplace' && (
          <div className="section">
            <h2>Advanced Marketplace Features</h2>
            
            <div className="feature-section">
              <h3>🔨 Auction Format</h3>
              <div className="auctions-list">
                {auctions.map(auction => (
                  <div key={auction.id} className="auction-card">
                    <div className="auction-header">
                      <h4>{auction.title}</h4>
                      <span className="time-left">{auction.endTime}</span>
                    </div>
                    <div className="auction-bids">
                      <div className="bid-info">
                        <span className="label">Starting Bid:</span>
                        <span className="value">${auction.startingBid.toLocaleString()}</span>
                      </div>
                      <div className="bid-info">
                        <span className="label">Current Bid:</span>
                        <span className="value highlight">${auction.currentBid.toLocaleString()}</span>
                      </div>
                    </div>
                    <button className="btn-primary">Place Bid</button>
                  </div>
                ))}
              </div>
            </div>

            <div className="feature-section">
              <h3>💬 Best Offer Negotiation</h3>
              <p>Make offers on listings and negotiate directly with sellers.</p>
              <button className="btn-primary">Browse Listings</button>
            </div>

            <div className="feature-section">
              <h3>📦 Combined Shipping</h3>
              <p>Save on shipping by combining multiple purchases into one shipment.</p>
              <button className="btn-primary">View Cart</button>
            </div>

            <div className="feature-section">
              <h3>🏢 Fulfillment Centers</h3>
              <p>Store your cards in secure fulfillment centers for faster shipping.</p>
              <button className="btn-primary">Learn More</button>
            </div>

            <div className="feature-section">
              <h3>✅ Authentication Center</h3>
              <p>Professional authentication services for your valuable cards.</p>
              <button className="btn-primary">Submit Card</button>
            </div>

            <div className="feature-section">
              <h3>🌐 International Marketplace</h3>
              <p>Access regional marketplaces with local currencies and languages.</p>
              <button className="btn-primary">Explore Regions</button>
            </div>
          </div>
        )}

        {activeTab === 'ai' && (
          <div className="section">
            <h2>AI-Powered Features</h2>
            <div className="ai-features-grid">
              {aiFeatures.map(feature => (
                <div key={feature.id} className="ai-feature-card">
                  <div className="feature-icon">{feature.icon}</div>
                  <h3>{feature.name}</h3>
                  <p>{feature.description}</p>
                  <button className="btn-secondary">Try Now</button>
                </div>
              ))}
            </div>

            <div className="ai-info">
              <h3>How Our AI Works</h3>
              <div className="info-grid">
                <div className="info-item">
                  <h4>Machine Learning Models</h4>
                  <p>Trained on millions of card sales and market data.</p>
                </div>
                <div className="info-item">
                  <h4>Real-time Analysis</h4>
                  <p>Instant insights and recommendations.</p>
                </div>
                <div className="info-item">
                  <h4>Continuous Improvement</h4>
                  <p>Models updated daily with new market data.</p>
                </div>
                <div className="info-item">
                  <h4>Privacy First</h4>
                  <p>Your data is encrypted and never shared.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'products' && (
          <div className="section">
            <h2>Product Expansion</h2>
            <p>Track and trade collectibles beyond sports cards.</p>
            
            <div className="products-grid">
              {products.map(product => (
                <div key={product.id} className="product-card">
                  <div className="product-icon">{product.icon}</div>
                  <h3>{product.name}</h3>
                  <p className="product-count">{product.count.toLocaleString()} items tracked</p>
                  <button className="btn-secondary">Explore</button>
                </div>
              ))}
            </div>

            <div className="expansion-info">
              <h3>Why Expand Beyond Cards?</h3>
              <div className="reasons-grid">
                <div className="reason-card">
                  <h4>📈 Diversification</h4>
                  <p>Expand your collectibles portfolio across multiple categories.</p>
                </div>
                <div className="reason-card">
                  <h4>💰 New Markets</h4>
                  <p>Access growing markets for comics, Funko, and video games.</p>
                </div>
                <div className="reason-card">
                  <h4>🎯 Cross-selling</h4>
                  <p>Reach collectors interested in multiple product types.</p>
                </div>
                <div className="reason-card">
                  <h4>🌟 Community</h4>
                  <p>Connect with a broader community of collectors.</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
