import { useState } from 'react';
import './ReleaseCalendarPage.css';

export default function ReleaseCalendarPage() {
  const [selectedMonth, setSelectedMonth] = useState(5); // May
  const [selectedYear, setSelectedYear] = useState(2026);
  const [selectedRelease, setSelectedRelease] = useState(null);
  const [viewMode, setViewMode] = useState('month');

  // Mock release data
  const releases = [
    {
      id: 1,
      name: '2026 Topps Series 1 Baseball',
      sport: 'Baseball',
      date: '2026-05-15',
      rookieClass: true,
      details: 'First series of 2026 with rookie class',
      products: ['Hobby Box', 'Retail Box', 'Blaster Box'],
      estimatedPrice: '$99.99',
    },
    {
      id: 2,
      name: 'NBA Hoops 2025-26',
      sport: 'Basketball',
      date: '2026-05-20',
      rookieClass: false,
      details: 'Standard basketball release',
      products: ['Hobby Box', 'Retail Box'],
      estimatedPrice: '$89.99',
    },
    {
      id: 3,
      name: 'NFL Donruss 2026',
      sport: 'Football',
      date: '2026-06-01',
      rookieClass: true,
      details: 'NFL draft class included',
      products: ['Hobby Box', 'Retail Box', 'Blaster Box', 'Mega Box'],
      estimatedPrice: '$79.99',
    },
    {
      id: 4,
      name: 'Upper Deck Series 2 Hockey',
      sport: 'Hockey',
      date: '2026-06-10',
      rookieClass: false,
      details: 'Second series hockey release',
      products: ['Hobby Box', 'Retail Box'],
      estimatedPrice: '$89.99',
    },
    {
      id: 5,
      name: 'Panini Soccer 2026',
      sport: 'Soccer',
      date: '2026-06-15',
      rookieClass: false,
      details: 'International soccer release',
      products: ['Hobby Box', 'Retail Box'],
      estimatedPrice: '$69.99',
    },
    {
      id: 6,
      name: 'Ace Authentic Tennis 2026',
      sport: 'Tennis',
      date: '2026-07-01',
      rookieClass: false,
      details: 'Wimbledon season release',
      products: ['Hobby Box'],
      estimatedPrice: '$79.99',
    },
  ];

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const years = [2024, 2025, 2026, 2027];

  const getReleasesForMonth = () => {
    return releases.filter(release => {
      const releaseDate = new Date(release.date);
      return releaseDate.getMonth() === selectedMonth - 1 && releaseDate.getFullYear() === selectedYear;
    });
  };

  const getUpcomingReleases = () => {
    const today = new Date();
    return releases
      .filter(release => new Date(release.date) >= today)
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .slice(0, 5);
  };

  const monthReleases = getReleasesForMonth();
  const upcomingReleases = getUpcomingReleases();

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getDaysInMonth = (month, year) => {
    return new Date(year, month, 0).getDate();
  };

  const getFirstDayOfMonth = (month, year) => {
    return new Date(year, month - 1, 1).getDay();
  };

  const daysInMonth = getDaysInMonth(selectedMonth, selectedYear);
  const firstDay = getFirstDayOfMonth(selectedMonth, selectedYear);
  const calendarDays = [];

  for (let i = 0; i < firstDay; i++) {
    calendarDays.push(null);
  }

  for (let i = 1; i <= daysInMonth; i++) {
    calendarDays.push(i);
  }

  const hasReleaseOnDay = (day) => {
    if (!day) return false;
    const dateStr = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return releases.some(r => r.date === dateStr);
  };

  const getReleasesOnDay = (day) => {
    if (!day) return [];
    const dateStr = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return releases.filter(r => r.date === dateStr);
  };

  return (
    <div className="release-calendar-page">
      <div className="calendar-header">
        <h1>📅 Release Calendar</h1>
        <p>Stay informed about upcoming card releases, rookie classes, and product launches</p>
      </div>

      <div className="calendar-controls">
        <div className="month-year-selector">
          <select value={selectedMonth} onChange={(e) => setSelectedMonth(parseInt(e.target.value))}>
            {months.map((month, idx) => (
              <option key={idx} value={idx + 1}>{month}</option>
            ))}
          </select>
          <select value={selectedYear} onChange={(e) => setSelectedYear(parseInt(e.target.value))}>
            {years.map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>

        <div className="view-mode-selector">
          <button
            className={`view-btn ${viewMode === 'month' ? 'active' : ''}`}
            onClick={() => setViewMode('month')}
          >
            📅 Month
          </button>
          <button
            className={`view-btn ${viewMode === 'list' ? 'active' : ''}`}
            onClick={() => setViewMode('list')}
          >
            📋 List
          </button>
        </div>
      </div>

      {viewMode === 'month' ? (
        <div className="calendar-view">
          <div className="calendar-grid">
            <div className="calendar-header-row">
              <div className="day-header">Sun</div>
              <div className="day-header">Mon</div>
              <div className="day-header">Tue</div>
              <div className="day-header">Wed</div>
              <div className="day-header">Thu</div>
              <div className="day-header">Fri</div>
              <div className="day-header">Sat</div>
            </div>

            <div className="calendar-days">
              {calendarDays.map((day, idx) => (
                <div
                  key={idx}
                  className={`calendar-day ${day ? 'active' : 'empty'} ${hasReleaseOnDay(day) ? 'has-release' : ''}`}
                  onClick={() => {
                    if (day && hasReleaseOnDay(day)) {
                      setSelectedRelease(getReleasesOnDay(day)[0]);
                    }
                  }}
                >
                  {day && (
                    <>
                      <span className="day-number">{day}</span>
                      {hasReleaseOnDay(day) && (
                        <div className="release-indicator">
                          <span className="dot">●</span>
                        </div>
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>

          {monthReleases.length > 0 && (
            <div className="month-releases">
              <h3>Releases in {months[selectedMonth - 1]} {selectedYear}</h3>
              <div className="releases-list">
                {monthReleases.map(release => (
                  <div
                    key={release.id}
                    className={`release-item ${selectedRelease?.id === release.id ? 'selected' : ''}`}
                    onClick={() => setSelectedRelease(release)}
                  >
                    <div className="release-date">{formatDate(release.date)}</div>
                    <div className="release-name">{release.name}</div>
                    {release.rookieClass && <span className="rookie-badge">🌟 Rookie Class</span>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="list-view">
          <h3>Upcoming Releases</h3>
          <div className="releases-list">
            {upcomingReleases.map(release => (
              <div
                key={release.id}
                className={`release-item ${selectedRelease?.id === release.id ? 'selected' : ''}`}
                onClick={() => setSelectedRelease(release)}
              >
                <div className="release-date">{formatDate(release.date)}</div>
                <div className="release-name">{release.name}</div>
                <div className="release-sport">{release.sport}</div>
                {release.rookieClass && <span className="rookie-badge">🌟 Rookie Class</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {selectedRelease && (
        <div className="release-detail-panel">
          <div className="detail-header">
            <h2>Release Details</h2>
            <button className="btn-close" onClick={() => setSelectedRelease(null)}>✕</button>
          </div>

          <div className="detail-content">
            <div className="detail-section">
              <h3>{selectedRelease.name}</h3>
              
              <div className="info-grid">
                <div className="info-item">
                  <span className="label">Release Date</span>
                  <span className="value">{formatDate(selectedRelease.date)}</span>
                </div>
                <div className="info-item">
                  <span className="label">Sport</span>
                  <span className="value">{selectedRelease.sport}</span>
                </div>
                <div className="info-item">
                  <span className="label">Estimated Price</span>
                  <span className="value">{selectedRelease.estimatedPrice}</span>
                </div>
                {selectedRelease.rookieClass && (
                  <div className="info-item">
                    <span className="label">Rookie Class</span>
                    <span className="value">🌟 Yes</span>
                  </div>
                )}
              </div>

              <div className="description">
                <h4>Description</h4>
                <p>{selectedRelease.details}</p>
              </div>

              <div className="products">
                <h4>Available Products</h4>
                <div className="product-list">
                  {selectedRelease.products.map((product, idx) => (
                    <span key={idx} className="product-tag">{product}</span>
                  ))}
                </div>
              </div>

              <div className="action-buttons">
                <button className="btn btn-primary">Add to Calendar</button>
                <button className="btn btn-secondary">Set Reminder</button>
                <button className="btn btn-secondary">View Checklist</button>
              </div>
            </div>

            <div className="tips-section">
              <h4>💡 Release Tips</h4>
              <ul>
                <li>Pre-order early for popular releases</li>
                <li>Check multiple retailers for best prices</li>
                <li>Rookie class releases tend to hold value better</li>
                <li>Set reminders for release dates</li>
                <li>Compare product types before buying</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      <div className="calendar-legend">
        <h3>Legend</h3>
        <div className="legend-items">
          <div className="legend-item">
            <span className="legend-dot">●</span>
            <span>Release Date</span>
          </div>
          <div className="legend-item">
            <span className="legend-badge">🌟</span>
            <span>Rookie Class Included</span>
          </div>
        </div>
      </div>
    </div>
  );
}
