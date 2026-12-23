import { useState } from 'react';
import '../styles/tools.css';
import ReleaseCalendarPage from './ReleaseCalendarPage';
import ToolsTaxReport from './tools/ToolsTaxReport';
import ToolsDataExport from './tools/ToolsDataExport';
import ToolsDealFinder from './tools/ToolsDealFinder';
import ToolsCertVerify from './tools/ToolsCertVerify';

// Removed mock/duplicate tabs (tasks #2482-#2484): Price Tracker and Portfolio
// Tracker duplicate real features; Buyer Protection and Dispute Resolution imply
// a marketplace that doesn't exist. The dead /api/tools/dashboard fetch was
// removed (#2487). Card Database now links to Set Explorer (#2486).
export default function ToolsPage({ onNavigateToTab } = {}) {
  const [activeSection, setActiveSection] = useState('dealfinder');

  const sections = [
    { key: 'dealfinder', label: 'Deal Finder', icon: '🔍' },
    { key: 'carddatabase', label: 'Card Database', icon: '🗂️' },
    { key: 'releasecalendar', label: 'Release Calendar', icon: '📅' },
    { key: 'tax', label: 'Tax Reporting', icon: '📋' },
    { key: 'export', label: 'Data Export', icon: '📥' },
    { key: 'cert', label: 'Certificate Verification', icon: '✅' },
    { key: 'counterfeit', label: 'Counterfeit Detection', icon: '⚠️' },
  ];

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
        {activeSection === 'carddatabase' && (
          <div className="tools-section">
            <h2>Card Database</h2>
            <div className="tools-redirect">
              <p>Browse the full card catalog across every sport in <strong>Set Explorer</strong>, backed by the live per-sport databases.</p>
              <button className="btn-primary" onClick={() => onNavigateToTab?.('setexplorer')}>Open Set Explorer →</button>
            </div>
          </div>
        )}
        {activeSection === 'releasecalendar' && <ReleaseCalendarPage />}
        {activeSection === 'dealfinder' && (
          <ToolsDealFinder onNavigateToTab={onNavigateToTab} />
        )}

        {activeSection === 'tax' && (
          <ToolsTaxReport />
        )}

        {activeSection === 'export' && (
          <ToolsDataExport />
        )}

        {activeSection === 'cert' && (
          <ToolsCertVerify />
        )}

        {activeSection === 'counterfeit' && (
          <div className="tools-section">
            <h2>Counterfeit Detection</h2>
            <div className="counterfeit-container">
              <div className="detection-info">
                <h3>Protect Yourself from Counterfeits</h3>
                <p>Use these checks to spot likely fakes before you buy. For a deeper guide, see the Learn Hub.</p>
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
              {onNavigateToTab && (
                <button className="btn-primary" onClick={() => onNavigateToTab('learn')}>Learn more in Learn Hub →</button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
