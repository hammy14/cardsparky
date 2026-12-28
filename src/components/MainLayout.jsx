import { useState, useEffect } from 'react'

export default function MainLayout({ tabs, navGroups, navAreas, activeTab, onTabChange, topbarLeft, topbarRight, footer, children }) {
  const [collapsed, setCollapsed] = useState(false)

  // Which area contains the active tab (for active-state + accordion expand).
  const areaOf = (tab) => navAreas?.find(a => a.key === tab || a.items.some(i => i.key === tab))?.key
  const [expanded, setExpanded] = useState(() => areaOf(activeTab))
  useEffect(() => { const a = areaOf(activeTab); if (a) setExpanded(a) /* eslint-disable-next-line */ }, [activeTab])

  const renderItem = (t) => (
    <button
      key={t.key}
      className={`sidebar-item ${activeTab === t.key ? 'sidebar-item-active' : ''} ${t.locked ? 'sidebar-item-locked' : ''}`}
      onClick={() => onTabChange(t.locked ? 'premium' : t.key)}
      aria-label={t.label}
      aria-current={activeTab === t.key ? 'page' : undefined}
      title={collapsed ? t.label : (t.locked ? `${t.requiredTier} plan — click to upgrade` : undefined)}
    >
      <span className="sidebar-icon">{t.icon}</span>
      {!collapsed && <span className="sidebar-label">{t.label}</span>}
      {!collapsed && t.locked && <span className="sidebar-lock">🔒 {t.requiredTier}</span>}
    </button>
  )

  // Collapsible primary area (Collection/Explore/Sell) or single destination
  // (Dashboard/Learn/Research). Active area auto-expands; accordion-style.
  const renderArea = (a) => {
    const hasItems = a.items.length > 0
    const isOpen = !collapsed && hasItems && expanded === a.key
    const areaActive = activeTab === a.key || a.items.some(i => i.key === activeTab)
    return (
      <div key={a.key} className="nav-area">
        <button
          className={`sidebar-item ${areaActive ? 'sidebar-item-active' : ''}`}
          aria-label={a.label}
          aria-current={activeTab === a.key ? 'page' : undefined}
          aria-expanded={hasItems ? isOpen : undefined}
          title={collapsed ? a.label : undefined}
          onClick={() => {
            if (!hasItems) { onTabChange(a.key); return }
            setExpanded(e => (e === a.key ? null : a.key))
            if (areaOf(activeTab) !== a.key) {
              const first = a.items.find(i => !i.locked) || a.items[0]
              if (first) onTabChange(first.locked ? 'premium' : first.key)
            }
          }}
        >
          <span className="sidebar-icon">{a.icon}</span>
          {!collapsed && <span className="sidebar-label">{a.label}</span>}
          {!collapsed && hasItems && <span className="nav-caret">{isOpen ? '▾' : '▸'}</span>}
        </button>
        {isOpen && a.items.map(it => (
          <button
            key={it.key}
            className={`sidebar-subitem ${activeTab === it.key ? 'sidebar-subitem-active' : ''} ${it.locked ? 'sidebar-item-locked' : ''}`}
            aria-current={activeTab === it.key ? 'page' : undefined}
            title={it.locked ? `${it.requiredTier} plan — click to upgrade` : undefined}
            onClick={() => onTabChange(it.locked ? 'premium' : it.key)}
          >
            {it.label}{it.locked && <span className="sidebar-lock">🔒</span>}
          </button>
        ))}
      </div>
    )
  }

  return (
    <div className="layout">
      {/* Keyboard users can jump straight to content, bypassing the sidebar. */}
      <a href="#layout-main" className="skip-link">Skip to main content</a>
      {/* Top bar */}
      <header className="layout-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button
            className="sidebar-collapse-btn"
            onClick={() => setCollapsed(c => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            title="Toggle sidebar"
          >
            {collapsed ? '▶' : '◀'}
          </button>
          <div className="layout-topbar-left">{topbarLeft}</div>
        </div>
        <div className="layout-topbar-right">{topbarRight}</div>
      </header>

      <div className="layout-body">
        {/* Sidebar */}
        {(navAreas || navGroups || tabs) && (
          <nav className={`layout-sidebar ${collapsed ? 'layout-sidebar-collapsed' : ''}`} aria-label="Primary">
            {navAreas
              ? (<>
                  <div className="nav-areas-top">{navAreas.filter(a => !a.admin).map(renderArea)}</div>
                  {navAreas.some(a => a.admin) && (
                    <div className="nav-areas-admin">
                      {!collapsed && <div className="sidebar-group-label">Admin</div>}
                      {navAreas.filter(a => a.admin).map(renderArea)}
                    </div>
                  )}
                </>)
              : navGroups
              ? navGroups.map(g => (
                  <div key={g.label} className="sidebar-group">
                    {!collapsed && <div className="sidebar-group-label">{g.label}</div>}
                    {g.items.map(renderItem)}
                  </div>
                ))
              : tabs.map(renderItem)}
          </nav>
        )}

        {/* Main content */}
        <main className="layout-main" id="layout-main" tabIndex={-1}>
          {children}
          {footer && (
            <footer className="layout-footer">
              <div className="layout-footer-text">{footer}</div>
            </footer>
          )}
        </main>
      </div>
    </div>
  )
}

export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="page-header">
      <div className="page-header-text">
        <h1 className="page-header-title">{title}</h1>
        {subtitle && <p className="page-header-subtitle">{subtitle}</p>}
      </div>
      {action && <div className="page-header-action">{action}</div>}
    </div>
  )
}

export function Breadcrumb({ crumbs }) {
  return (
    <nav className="breadcrumb">
      {crumbs.map((c, i) => (
        <span key={i} className="breadcrumb-item">
          {i > 0 && <span className="breadcrumb-sep">›</span>}
          {c.onClick
            ? <button className="breadcrumb-link" onClick={c.onClick}>{c.label}</button>
            : <span className="breadcrumb-current">{c.label}</span>
          }
        </span>
      ))}
    </nav>
  )
}
