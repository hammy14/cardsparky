/**
 * Mobile Navigation Component
 * Bottom tab navigation with drawer/hamburger menu and gesture support
 * Task 1317: Mobile Navigation
 */

import { useState, useEffect, useRef } from 'react';
import '../styles/mobile.css';

export default function MobileNavigation({
  tabs = [],
  activeTab = '',
  onTabChange = () => {},
  showDrawer = true,
  onDrawerToggle = () => {}
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [touchStart, setTouchStart] = useState(null);
  const [touchEnd, setTouchEnd] = useState(null);
  const drawerRef = useRef(null);

  // Handle drawer toggle
  const toggleDrawer = () => {
    setDrawerOpen(!drawerOpen);
    onDrawerToggle?.(!drawerOpen);
  };

  // Close drawer when tab is selected
  const handleTabSelect = (tabKey) => {
    onTabChange(tabKey);
    setDrawerOpen(false);
  };

  // Gesture support - swipe to open/close drawer
  const handleTouchStart = (e) => {
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = (e) => {
    setTouchEnd(e.changedTouches[0].clientX);
    handleSwipe();
  };

  const handleSwipe = () => {
    if (!touchStart || !touchEnd) return;

    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > 50;
    const isRightSwipe = distance < -50;

    if (isRightSwipe && !drawerOpen) {
      setDrawerOpen(true);
      onDrawerToggle?.(true);
    } else if (isLeftSwipe && drawerOpen) {
      setDrawerOpen(false);
      onDrawerToggle?.(false);
    }
  };

  // Close drawer when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (drawerRef.current && !drawerRef.current.contains(e.target)) {
        if (drawerOpen && e.target.className !== 'sidebar-collapse-btn show-mobile') {
          setDrawerOpen(false);
        }
      }
    };

    if (drawerOpen) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [drawerOpen]);

  // Get primary tabs for bottom navigation (max 5)
  const primaryTabs = tabs.slice(0, 5);
  const secondaryTabs = tabs.slice(5);

  return (
    <>
      {/* Drawer Overlay */}
      {drawerOpen && (
        <div
          className="mobile-drawer open"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      {/* Drawer Menu */}
      {showDrawer && (
        <div
          ref={drawerRef}
          className={`mobile-drawer ${drawerOpen ? 'open' : ''}`}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div className="mobile-drawer-content">
            <div className="mobile-drawer-header">
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 600 }}>
                Menu
              </h2>
              <button
                className="mobile-drawer-close"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
              >
                ✕
              </button>
            </div>

            <ul className="mobile-drawer-menu">
              {tabs.map((tab) => (
                <li key={tab.key} className="mobile-drawer-menu-item">
                  <button
                    className="mobile-drawer-menu-link"
                    onClick={() => handleTabSelect(tab.key)}
                    style={{
                      background: activeTab === tab.key ? 'var(--bg-secondary, #f3f4f6)' : 'transparent',
                      color: activeTab === tab.key ? 'var(--primary, #3b82f6)' : 'var(--text-primary, #1f2937)',
                      fontWeight: activeTab === tab.key ? 600 : 500
                    }}
                  >
                    <span style={{ marginRight: '0.5rem' }}>
                      {tab.icon || '•'}
                    </span>
                    {tab.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Bottom Tab Navigation */}
      <nav
        className="mobile-nav"
        role="navigation"
        aria-label="Mobile navigation"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Hamburger Menu Button */}
        {showDrawer && (
          <button
            className="mobile-nav-item"
            onClick={toggleDrawer}
            aria-label="Toggle menu"
            aria-expanded={drawerOpen}
            title="Menu"
          >
            <span className="mobile-nav-icon">☰</span>
            <span>Menu</span>
          </button>
        )}

        {/* Primary Tab Buttons */}
        {primaryTabs.map((tab) => (
          <button
            key={tab.key}
            className={`mobile-nav-item ${activeTab === tab.key ? 'active' : ''}`}
            onClick={() => handleTabSelect(tab.key)}
            aria-current={activeTab === tab.key ? 'page' : undefined}
            title={tab.label}
          >
            <span className="mobile-nav-icon">
              {tab.icon || '•'}
            </span>
            <span>{tab.label}</span>
          </button>
        ))}

        {/* More Menu Button (if there are secondary tabs) */}
        {secondaryTabs.length > 0 && (
          <button
            className="mobile-nav-item"
            onClick={toggleDrawer}
            aria-label="More options"
            title="More"
          >
            <span className="mobile-nav-icon">⋯</span>
            <span>More</span>
          </button>
        )}
      </nav>

      {/* Swipe Hint */}
      {!drawerOpen && (
        <div
          style={{
            position: 'fixed',
            left: 0,
            top: '50%',
            width: '20px',
            height: '60px',
            transform: 'translateY(-50%)',
            zIndex: 999,
            cursor: 'pointer',
            opacity: 0
          }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          aria-hidden="true"
        />
      )}
    </>
  );
}

/**
 * Mobile Navigation Item Component
 * Individual navigation item with icon and label
 */
export function MobileNavItem({ icon, label, active = false, onClick = () => {} }) {
  return (
    <button
      className={`mobile-nav-item ${active ? 'active' : ''}`}
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      title={label}
    >
      <span className="mobile-nav-icon">{icon}</span>
      <span>{label}</span>
    </button>
  );
}

/**
 * Mobile Drawer Component
 * Standalone drawer menu component
 */
export function MobileDrawer({ isOpen = false, onClose = () => {}, children }) {
  const drawerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (drawerRef.current && !drawerRef.current.contains(e.target)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [isOpen, onClose]);

  return (
    <>
      {isOpen && (
        <div
          className="mobile-drawer open"
          onClick={onClose}
        />
      )}
      <div
        ref={drawerRef}
        className={`mobile-drawer ${isOpen ? 'open' : ''}`}
      >
        <div className="mobile-drawer-content">
          <div className="mobile-drawer-header">
            <button
              className="mobile-drawer-close"
              onClick={onClose}
              aria-label="Close drawer"
            >
              ✕
            </button>
          </div>
          {children}
        </div>
      </div>
    </>
  );
}

/**
 * Mobile Bottom Sheet Component
 * Swipeable bottom sheet for mobile interactions
 */
export function MobileBottomSheet({ isOpen = false, onClose = () => {}, title = '', children }) {
  const [touchStart, setTouchStart] = useState(null);
  const [touchEnd, setTouchEnd] = useState(null);
  const sheetRef = useRef(null);

  const handleTouchStart = (e) => {
    setTouchStart(e.targetTouches[0].clientY);
  };

  const handleTouchEnd = (e) => {
    setTouchEnd(e.changedTouches[0].clientY);
    handleSwipe();
  };

  const handleSwipe = () => {
    if (!touchStart || !touchEnd) return;

    const distance = touchStart - touchEnd;
    const isDownSwipe = distance < -50;

    if (isDownSwipe) {
      onClose();
    }
  };

  return (
    <div
      className="mobile-modal"
      style={{
        opacity: isOpen ? 1 : 0,
        visibility: isOpen ? 'visible' : 'hidden'
      }}
      onClick={onClose}
    >
      <div
        ref={sheetRef}
        className="mobile-modal-content"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="swipe-indicator" />
        {title && (
          <div className="mobile-modal-header">
            <h2 className="mobile-modal-title">{title}</h2>
            <button
              className="mobile-modal-close"
              onClick={onClose}
              aria-label="Close"
            >
              ✕
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
