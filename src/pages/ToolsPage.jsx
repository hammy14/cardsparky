import { useState } from 'react';
import '../styles/tools.css';
import ToolsTaxReport from './tools/ToolsTaxReport';

// Project #132 moves: Data Export -> My Cards > Individual Cards; Certificate
// Verification + Counterfeit Detection -> Learn Hub > Grading; Release Calendar
// -> Learn Hub > Releases. Project #136: Card Database tab removed (use Set
// Explorer); Deal Finder moved into Wishlist (it scans the wishlist). Tools now
// keeps Tax Reporting.
export default function ToolsPage({ onNavigateToTab } = {}) {
  const [activeSection, setActiveSection] = useState('tax');

  const sections = [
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
        {activeSection === 'tax' && (
          <ToolsTaxReport />
        )}
      </div>
    </div>
  );
}
