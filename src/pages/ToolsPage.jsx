import { useState } from 'react';
import '../styles/tools.css';
import ToolsTaxReport from './tools/ToolsTaxReport';
import ToolsDealFinder from './tools/ToolsDealFinder';

// Project #132 moves: Data Export -> My Cards > Individual Cards; Certificate
// Verification + Counterfeit Detection -> Learn Hub > Grading; Release Calendar
// -> Learn Hub > Releases. Tools now keeps Deal Finder, Card Database (links to
// Set Explorer), and Tax Reporting.
export default function ToolsPage({ onNavigateToTab } = {}) {
  const [activeSection, setActiveSection] = useState('dealfinder');

  const sections = [
    { key: 'dealfinder', label: 'Deal Finder', icon: '🔍' },
    { key: 'carddatabase', label: 'Card Database', icon: '🗂️' },
    { key: 'tax', label: 'Tax Reporting', icon: '📋' },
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
        {activeSection === 'dealfinder' && (
          <ToolsDealFinder onNavigateToTab={onNavigateToTab} />
        )}
        {activeSection === 'tax' && (
          <ToolsTaxReport />
        )}
      </div>
    </div>
  );
}
