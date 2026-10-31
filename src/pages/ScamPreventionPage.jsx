import { useState } from 'react';
import './ScamPreventionPage.css';

export default function ScamPreventionPage() {
  const [selectedScam, setSelectedScam] = useState(null);

  const scams = [
    {
      id: 1,
      name: 'Counterfeit Cards',
      severity: 'Critical',
      icon: '🪙',
      description: 'Fake cards that look similar to authentic versions',
      howToSpot: [
        'Print quality is noticeably lower or blurry',
        'Card stock feels different (too thin or thick)',
        'Colors appear off or inconsistent',
        'Text is misaligned or has spelling errors',
        'Hologram or special features are missing or poor quality',
        'Serial numbers don\'t match official databases',
      ],
      prevention: [
        'Buy from reputable dealers only',
        'Compare to known authentic examples',
        'Check official manufacturer databases',
        'Use magnifying glass to inspect details',
        'Feel the card stock - authentic cards have specific weight',
        'Verify with grading companies if unsure',
      ],
      recovery: [
        'Document everything with photos',
        'Contact the seller immediately',
        'Request refund or chargeback',
        'Report to platform (eBay, etc.)',
        'File complaint with authorities if needed',
        'Share experience to warn others',
      ],
    },
    {
      id: 2,
      name: 'Trimmed Cards',
      severity: 'High',
      icon: '✂️',
      description: 'Cards that have been cut to appear better centered',
      howToSpot: [
        'Borders appear uneven or too small',
        'Card edges look freshly cut or sharp',
        'Card dimensions are slightly off',
        'Corners appear too sharp or angular',
        'Edges show signs of cutting tool marks',
        'Card feels lighter than normal',
      ],
      prevention: [
        'Measure card dimensions (should be 2.5" x 3.5")',
        'Compare border widths to known authentic cards',
        'Inspect edges under magnification',
        'Feel the edges - trimmed cards feel different',
        'Check weight - trimmed cards are lighter',
        'Ask dealer about centering before buying',
      ],
      recovery: [
        'Request refund citing trimming',
        'Provide measurements as evidence',
        'Contact grading company for verification',
        'File dispute with payment processor',
        'Report to marketplace if applicable',
        'Leave detailed feedback for other buyers',
      ],
    },
    {
      id: 3,
      name: 'Recolored Cards',
      severity: 'High',
      icon: '🎨',
      description: 'Cards that have been artificially brightened or recolored',
      howToSpot: [
        'Colors appear unnaturally bright or vibrant',
        'Some areas look artificially enhanced',
        'Color inconsistencies between similar cards',
        'Fading patterns don\'t match normal wear',
        'Certain colors appear too saturated',
        'Comparison to PSA examples shows differences',
      ],
      prevention: [
        'Compare to PSA/BGS graded examples',
        'Look for natural color fading patterns',
        'Check if colors are consistent throughout',
        'Be suspicious of unusually vibrant colors',
        'Ask about restoration history',
        'Request detailed photos before buying',
      ],
      recovery: [
        'Document color inconsistencies with photos',
        'Compare to graded examples',
        'Request refund for misrepresentation',
        'Contact grading company for assessment',
        'File dispute with payment processor',
        'Report to marketplace',
      ],
    },
    {
      id: 4,
      name: 'Fake Autographs',
      severity: 'Critical',
      icon: '✍️',
      description: 'Forged signatures on cards',
      howToSpot: [
        'Signature doesn\'t match known authentic examples',
        'Pen pressure or ink appears inconsistent',
        'Signature looks printed rather than handwritten',
        'Autograph placement seems off',
        'Multiple "autographed" cards have identical signatures',
        'Signature lacks natural variation',
      ],
      prevention: [
        'Compare to authenticated examples',
        'Buy from reputable autograph dealers',
        'Request COA (Certificate of Authenticity)',
        'Check authentication databases',
        'Be suspicious of cheap autographed cards',
        'Get professional authentication',
      ],
      recovery: [
        'Request full refund immediately',
        'Provide authentication comparison',
        'Contact COA issuer if applicable',
        'File dispute with payment processor',
        'Report to marketplace',
        'Consider legal action for high-value items',
      ],
    },
    {
      id: 5,
      name: 'Misrepresented Grades',
      severity: 'Medium',
      icon: '📊',
      description: 'Cards claimed to be higher grade than actual condition',
      howToSpot: [
        'Card shows visible wear but claimed as high grade',
        'Corners or edges show damage inconsistent with grade',
        'Surface has scratches or marks',
        'Centering is off for claimed grade',
        'Seller won\'t provide detailed photos',
        'Grade doesn\'t match official grading standards',
      ],
      prevention: [
        'Learn grading standards thoroughly',
        'Request detailed photos from multiple angles',
        'Compare to officially graded examples',
        'Don\'t trust verbal grades',
        'Ask for grading company verification',
        'Buy graded cards from reputable sources',
      ],
      recovery: [
        'Request refund citing grade discrepancy',
        'Provide grading standard comparison',
        'Get card professionally graded',
        'File dispute with payment processor',
        'Report to marketplace',
        'Leave detailed feedback',
      ],
    },
    {
      id: 6,
      name: 'Switched Cards',
      severity: 'High',
      icon: '🔄',
      description: 'Different card substituted after purchase',
      howToSpot: [
        'Serial number doesn\'t match listing',
        'Card condition differs from photos',
        'Grade on slab doesn\'t match description',
        'Player or set is different than advertised',
        'Card arrived in different holder than shown',
        'Condition is significantly worse than photos',
      ],
      prevention: [
        'Verify serial numbers before buying',
        'Take detailed photos of received cards',
        'Compare to listing photos immediately',
        'Check grading company databases',
        'Buy from established dealers',
        'Use secure payment methods',
      ],
      recovery: [
        'Document discrepancies with photos',
        'Contact seller immediately',
        'Request return and refund',
        'File dispute with payment processor',
        'Report to marketplace',
        'File police report if needed',
      ],
    },
  ];

  const redFlags = [
    'Price is significantly below market value',
    'Seller won\'t provide detailed photos',
    'Seller pressures you to buy quickly',
    'Seller has no return policy',
    'Seller has negative feedback about authenticity',
    'Seller won\'t answer questions about condition',
    'Seller claims "too good to be true" deals',
    'Seller won\'t provide authentication',
  ];

  return (
    <div className="scam-prevention-page">
      <div className="page-header">
        <h1>🛡️ Scam Prevention Guide</h1>
        <p>Protect yourself from common card collecting scams and fraud</p>
      </div>

      <div className="warning-banner">
        <span className="warning-icon">⚠️</span>
        <div className="warning-content">
          <h3>Stay Vigilant</h3>
          <p>Scammers are constantly evolving their tactics. Always verify authenticity before making large purchases.</p>
        </div>
      </div>

      <div className="scams-grid">
        {scams.map(scam => (
          <div
            key={scam.id}
            className={`scam-card ${selectedScam?.id === scam.id ? 'selected' : ''}`}
            onClick={() => setSelectedScam(selectedScam?.id === scam.id ? null : scam)}
          >
            <div className="scam-header">
              <span className="scam-icon">{scam.icon}</span>
              <div className="scam-title">
                <h3>{scam.name}</h3>
                <span className={`severity-badge severity-${scam.severity.toLowerCase()}`}>
                  {scam.severity}
                </span>
              </div>
            </div>
            <p className="scam-description">{scam.description}</p>
          </div>
        ))}
      </div>

      {selectedScam && (
        <div className="scam-detail-panel">
          <div className="detail-header">
            <h2>{selectedScam.name}</h2>
            <button className="btn-close" onClick={() => setSelectedScam(null)}>✕</button>
          </div>

          <div className="detail-content">
            <div className="detail-section">
              <h3>🔍 How to Spot It</h3>
              <ul className="detail-list">
                {selectedScam.howToSpot.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="detail-section">
              <h3>🛡️ Prevention Tips</h3>
              <ul className="detail-list">
                {selectedScam.prevention.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="detail-section">
              <h3>💪 If You're Scammed</h3>
              <ul className="detail-list">
                {selectedScam.recovery.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      <div className="red-flags-section">
        <h3>🚩 Universal Red Flags</h3>
        <p>Be suspicious if you see any of these warning signs:</p>
        <div className="red-flags-list">
          {redFlags.map((flag, idx) => (
            <div key={idx} className="red-flag-item">
              <span className="flag-icon">🚩</span>
              <span>{flag}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="authentication-section">
        <h3>✅ Authentication Resources</h3>
        <div className="resources-grid">
          <div className="resource-card">
            <h4>Grading Companies</h4>
            <ul>
              <li>PSA (Professional Sports Authenticator)</li>
              <li>BGS/Beckett (Beckett Grading Services)</li>
              <li>SGC (Sportscard Guaranty)</li>
              <li>CGC (Certified Guaranty Company)</li>
            </ul>
          </div>

          <div className="resource-card">
            <h4>Verification Tools</h4>
            <ul>
              <li>Official manufacturer databases</li>
              <li>Grading company lookup tools</li>
              <li>Serial number verification</li>
              <li>Hologram authentication</li>
            </ul>
          </div>

          <div className="resource-card">
            <h4>Expert Help</h4>
            <ul>
              <li>Professional authenticators</li>
              <li>Reputable dealers</li>
              <li>Collector forums</li>
              <li>Authentication services</li>
            </ul>
          </div>

          <div className="resource-card">
            <h4>Report Fraud</h4>
            <ul>
              <li>eBay Resolution Center</li>
              <li>PayPal Dispute Resolution</li>
              <li>Credit card chargeback</li>
              <li>Local law enforcement</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="best-practices">
        <h3>✨ Best Practices for Safe Buying</h3>
        <div className="practices-grid">
          <div className="practice-card">
            <h4>1. Research Sellers</h4>
            <p>Check feedback, reviews, and history. Avoid new sellers with no track record.</p>
          </div>

          <div className="practice-card">
            <h4>2. Ask Questions</h4>
            <p>Request detailed photos, condition descriptions, and authentication details.</p>
          </div>

          <div className="practice-card">
            <h4>3. Verify Authenticity</h4>
            <p>Use grading company databases and compare to known authentic examples.</p>
          </div>

          <div className="practice-card">
            <h4>4. Use Secure Payment</h4>
            <p>Use credit cards or PayPal for buyer protection. Avoid wire transfers.</p>
          </div>

          <div className="practice-card">
            <h4>5. Document Everything</h4>
            <p>Take photos of received items and keep all communications with sellers.</p>
          </div>

          <div className="practice-card">
            <h4>6. Trust Your Instincts</h4>
            <p>If something feels off, it probably is. Don't rush into purchases.</p>
          </div>
        </div>
      </div>

      <div className="action-buttons">
        <button className="btn btn-primary">📥 Download Prevention Checklist</button>
        <button className="btn btn-secondary">📞 Report Fraud</button>
        <button className="btn btn-secondary">💾 Save Guide</button>
      </div>
    </div>
  );
}
