import { useState, useEffect } from 'react';
import '../styles/tools.css';
import PriceTrackerPage from './PriceTrackerPage';
import CardDatabasePage from './CardDatabasePage';
import ReleaseCalendarPage from './ReleaseCalendarPage';
import PortfolioTrackerPage from './PortfolioTrackerPage';

export default function ToolsPage() {
  const [activeSection, setActiveSection] = useState('dealfinder');
  const [toolsData, setToolsData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const res = await fetch('/api/tools/dashboard');
        const data = await res.json();
        setToolsData(data);
      } catch (error) {
        console.error('Error fetching tools data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const sections = [
    { key: 'dealfinder', label: 'Deal Finder', icon: '🔍' },
    { key: 'pricetracker', label: 'Price Tracker', icon: '📈' },
    { key: 'carddatabase', label: 'Card Database', icon: '🗂️' },
    { key: 'releasecalendar', label: 'Release Calendar', icon: '📅' },
    { key: 'portfoliotracker', label: 'Portfolio Tracker', icon: '💼' },
    { key: 'tax', label: 'Tax Reporting', icon: '📋' },
    { key: 'export', label: 'Data Export', icon: '📥' },
    { key: 'cert', label: 'Certificate Verification', icon: '✅' },
    { key: 'counterfeit', label: 'Counterfeit Detection', icon: '⚠️' },
    { key: 'protection', label: 'Buyer Protection', icon: '🛡️' },
    { key: 'dispute', label: 'Dispute Resolution', icon: '⚖️' },
  ];

  if (loading) {
    return <div className="tools-page"><p>Loading tools...</p></div>;
  }

  return (
    <div className="tools-page">
      <div className="tools-header">
        <h1>🛠️ Tools & Utilities</h1>
        <p>Powerful tools to enhance your collecting experience</p>
      </div>

      <nav className="tools-nav">
        {sections.map(section => (
          <button
            key={section.key}
            className={`tools-nav-btn ${activeSection === section.key ? 'active' : ''}`}
            onClick={() => setActiveSection(section.key)}
          >
            {section.icon} {section.label}
          </button>
        ))}
      </nav>

      <div className="tools-content">
        {activeSection === 'pricetracker' && <PriceTrackerPage />}
        {activeSection === 'carddatabase' && <CardDatabasePage />}
        {activeSection === 'releasecalendar' && <ReleaseCalendarPage />}
        {activeSection === 'portfoliotracker' && <PortfolioTrackerPage />}
        {activeSection === 'dealfinder' && (
          <div className="tools-section">
            <h2>Deal Finder</h2>
            <div className="dealfinder-container">
              <div className="search-box">
                <input type="text" placeholder="Search for cards..." />
                <button className="btn-primary">Search Deals</button>
              </div>
              <div className="deals-grid">
                <div className="deal-card">
                  <h3>1989 Topps PSA 8</h3>
                  <p className="deal-price">$450</p>
                  <p className="deal-market">Market: $520</p>
                  <p className="deal-savings">💰 Save $70 (13%)</p>
                  <button className="btn-secondary">View Deal</button>
                </div>
                <div className="deal-card">
                  <h3>1986 Fleer Jordan PSA 7</h3>
                  <p className="deal-price">$2,800</p>
                  <p className="deal-market">Market: $3,200</p>
                  <p className="deal-savings">💰 Save $400 (12%)</p>
                  <button className="btn-secondary">View Deal</button>
                </div>
                <div className="deal-card">
                  <h3>2000 Pokemon Charizard PSA 9</h3>
                  <p className="deal-price">$1,100</p>
                  <p className="deal-market">Market: $1,350</p>
                  <p className="deal-savings">💰 Save $250 (18%)</p>
                  <button className="btn-secondary">View Deal</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeSection === 'tax' && (
          <div className="tools-section">
            <h2>Tax Reporting</h2>
            <div className="tax-container">
              <div className="tax-summary">
                <div className="tax-card">
                  <h3>Total Sales</h3>
                  <p className="tax-value">$35,500</p>
                </div>
                <div className="tax-card">
                  <h3>Total Gains</h3>
                  <p className="tax-value">$8,750</p>
                </div>
                <div className="tax-card">
                  <h3>Tax Liability (Est.)</h3>
                  <p className="tax-value">$2,188</p>
                </div>
              </div>
              <div className="tax-actions">
                <button className="btn-primary">Generate Tax Report</button>
                <button className="btn-secondary">Export to CSV</button>
                <button className="btn-secondary">Export to Excel</button>
              </div>
              <div className="tax-details">
                <h3>Tax Report Details</h3>
                <table>
                  <thead>
                    <tr>
                      <th>Date Sold</th>
                      <th>Card</th>
                      <th>Sale Price</th>
                      <th>Cost Basis</th>
                      <th>Gain/Loss</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>May 15, 2026</td>
                      <td>1989 Topps PSA 9</td>
                      <td>$1,200</td>
                      <td>$800</td>
                      <td className="positive">+$400</td>
                    </tr>
                    <tr>
                      <td>May 10, 2026</td>
                      <td>1986 Fleer PSA 8</td>
                      <td>$2,500</td>
                      <td>$1,800</td>
                      <td className="positive">+$700</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeSection === 'export' && (
          <div className="tools-section">
            <h2>Data Export</h2>
            <div className="export-container">
              <div className="export-options">
                <div className="export-card">
                  <h3>📊 Export Portfolio</h3>
                  <p>Export your entire collection with all details</p>
                  <div className="format-buttons">
                    <button className="btn-secondary">CSV</button>
                    <button className="btn-secondary">Excel</button>
                    <button className="btn-secondary">JSON</button>
                  </div>
                </div>
                <div className="export-card">
                  <h3>📈 Export Analytics</h3>
                  <p>Export sales data and performance metrics</p>
                  <div className="format-buttons">
                    <button className="btn-secondary">CSV</button>
                    <button className="btn-secondary">Excel</button>
                    <button className="btn-secondary">PDF</button>
                  </div>
                </div>
                <div className="export-card">
                  <h3>💰 Export P&L Report</h3>
                  <p>Export profit and loss calculations</p>
                  <div className="format-buttons">
                    <button className="btn-secondary">CSV</button>
                    <button className="btn-secondary">Excel</button>
                    <button className="btn-secondary">PDF</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeSection === 'cert' && (
          <div className="tools-section">
            <h2>Certificate Verification</h2>
            <div className="cert-container">
              <div className="cert-search">
                <input type="text" placeholder="Enter certificate number..." />
                <button className="btn-primary">Verify Certificate</button>
              </div>
              <div className="cert-results">
                <div className="cert-card verified">
                  <h3>✅ Certificate Verified</h3>
                  <div className="cert-details">
                    <p><strong>Grader:</strong> PSA</p>
                    <p><strong>Certificate #:</strong> 12345678</p>
                    <p><strong>Card:</strong> 1989 Topps #1</p>
                    <p><strong>Grade:</strong> 9</p>
                    <p><strong>Status:</strong> Authentic</p>
                  </div>
                </div>
                <div className="cert-card">
                  <h3>Supported Graders</h3>
                  <ul>
                    <li>✅ PSA (Professional Sports Authenticator)</li>
                    <li>✅ BGS (Beckett Grading Services)</li>
                    <li>✅ SGC (Sportscard Guaranty)</li>
                    <li>✅ CGC (Certified Guaranty Company)</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeSection === 'counterfeit' && (
          <div className="tools-section">
            <h2>Counterfeit Detection</h2>
            <div className="counterfeit-container">
              <div className="detection-info">
                <h3>Protect Yourself from Counterfeits</h3>
                <p>Our AI-powered detection system helps identify potentially counterfeit cards</p>
              </div>
              <div className="detection-tips">
                <div className="tip-card">
                  <h3>🔍 Visual Inspection</h3>
                  <ul>
                    <li>Check print quality and alignment</li>
                    <li>Verify card stock and texture</li>
                    <li>Look for color accuracy</li>
                  </ul>
                </div>
                <div className="tip-card">
                  <h3>📋 Documentation Check</h3>
                  <ul>
                    <li>Verify certificate authenticity</li>
                    <li>Check grader database</li>
                    <li>Confirm serial numbers</li>
                  </ul>
                </div>
                <div className="tip-card">
                  <h3>🛡️ Buyer Protection</h3>
                  <ul>
                    <li>Buy from verified sellers</li>
                    <li>Use secure payment methods</li>
                    <li>Request detailed photos</li>
                  </ul>
                </div>
              </div>
              <button className="btn-primary">Report Suspicious Card</button>
            </div>
          </div>
        )}

        {activeSection === 'protection' && (
          <div className="tools-section">
            <h2>Buyer Protection Program</h2>
            <div className="protection-container">
              <div className="protection-info">
                <h3>Your Purchases Are Protected</h3>
                <p>CardSparky Buyer Protection covers all purchases made through our platform</p>
              </div>
              <div className="protection-coverage">
                <div className="coverage-card">
                  <h3>✅ Item Not Received</h3>
                  <p>Full refund if item doesn't arrive</p>
                </div>
                <div className="coverage-card">
                  <h3>✅ Item Not As Described</h3>
                  <p>Return for refund if item doesn't match description</p>
                </div>
                <div className="coverage-card">
                  <h3>✅ Counterfeit Items</h3>
                  <p>Full refund for verified counterfeit items</p>
                </div>
                <div className="coverage-card">
                  <h3>✅ Damaged in Shipping</h3>
                  <p>Compensation for items damaged during delivery</p>
                </div>
              </div>
              <div className="protection-actions">
                <button className="btn-secondary">View My Claims</button>
                <button className="btn-primary">File a Claim</button>
              </div>
            </div>
          </div>
        )}

        {activeSection === 'dispute' && (
          <div className="tools-section">
            <h2>Dispute Resolution</h2>
            <div className="dispute-container">
              <div className="dispute-process">
                <h3>How Disputes Are Resolved</h3>
                <div className="process-steps">
                  <div className="step">
                    <span className="step-number">1</span>
                    <h4>File Dispute</h4>
                    <p>Submit your dispute with evidence</p>
                  </div>
                  <div className="step">
                    <span className="step-number">2</span>
                    <h4>Seller Response</h4>
                    <p>Seller has 48 hours to respond</p>
                  </div>
                  <div className="step">
                    <span className="step-number">3</span>
                    <h4>Review</h4>
                    <p>CardSparky reviews all evidence</p>
                  </div>
                  <div className="step">
                    <span className="step-number">4</span>
                    <h4>Resolution</h4>
                    <p>Decision made within 5 business days</p>
                  </div>
                </div>
              </div>
              <div className="dispute-actions">
                <button className="btn-secondary">View Active Disputes</button>
                <button className="btn-primary">File New Dispute</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
