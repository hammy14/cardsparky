/**
 * Redesign shell pieces (project #138): the global-header controls, the ⌘K
 * command palette, and the dashboard hero. Header controls render on the dark
 * brand topbar, so text is light. All fetches go through the global fetch
 * wrapper (httpAuth attaches the token), same as the rest of the app.
 */
import { useState, useEffect, useRef, useCallback } from 'react'
import { API } from '../../config/api'

const money = v => '$' + Number(v ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 })

// Trust signal (#2717): a short "source · updated {date}" label for any
// collection-value display, built from the /summary `freshness` block. Returns
// '' when we have no freshness data so callers can omit the label cleanly.
function freshnessLabel(freshness) {
  if (!freshness) return ''
  const src = freshness.source || 'SportsCardsPro / PriceCharting'
  if (!freshness.last_checked) return `Values from ${src}`
  const d = new Date(freshness.last_checked)
  if (isNaN(d)) return `Values from ${src}`
  return `Values from ${src} · updated ${d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`
}

function useOutside(ref, onClose, active) {
  useEffect(() => {
    if (!active) return
    const onDoc = e => { if (ref.current && !ref.current.contains(e.target)) onClose() }
    const onKey = e => { if (e.key === 'Escape') onClose() }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey) }
  }, [ref, onClose, active])
}

// Live collection value in the header (task 2700).
export function CollectionValueChip({ owner, onNavigate }) {
  const [data, setData] = useState(null)
  useEffect(() => {
    if (!owner) return
    let on = true
    fetch(`${API.MYCARDS}/summary?owner=${encodeURIComponent(owner)}`)
      .then(r => r.ok ? r.json() : null).then(d => { if (on && d) setData(d) }).catch(() => {})
    return () => { on = false }
  }, [owner])
  if (!data) return null
  const fresh = freshnessLabel(data.freshness)
  return (
    <button className="gh-value" onClick={() => onNavigate?.('portfolio')} title={fresh ? `${fresh}. Open Portfolio` : 'Open Portfolio'}>
      <span className="gh-value-v">{money(data.totals?.TotalValue)}</span>
      <span className="gh-value-l">{Number(data.totals?.TotalCards ?? 0).toLocaleString()} cards</span>
    </button>
  )
}

// Unified alerts dropdown (task 2702): armed (watching) + triggered, from the
// shared Wishlist alert engine.
export function AlertsBell({ owner, onNavigate }) {
  const [open, setOpen] = useState(false)
  const [notifs, setNotifs] = useState([])
  const [armed, setArmed] = useState([])
  const ref = useRef(null)
  useOutside(ref, () => setOpen(false), open)
  const load = useCallback(() => {
    if (!owner) return
    fetch(`${API.WISHLIST}/notifications`).then(r => r.ok ? r.json() : []).then(d => setNotifs((Array.isArray(d) ? d : []).filter(n => !n.is_read))).catch(() => {})
    fetch(`${API.WISHLIST}`).then(r => r.ok ? r.json() : []).then(d => setArmed((Array.isArray(d) ? d : []).filter(i => i.alert_enabled))).catch(() => {})
  }, [owner])
  useEffect(() => { load() }, [load])
  const unread = notifs.length
  return (
    <div className="gh-pop" ref={ref}>
      <button
        className="gh-ibtn"
        onClick={() => { setOpen(o => !o); if (!open) load() }}
        title="Alerts"
        aria-label={unread > 0 ? `Alerts, ${unread} unread` : 'Alerts'}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span aria-hidden="true">🔔</span>{unread > 0 && <span className="gh-dot" aria-hidden="true" />}
      </button>
      {open && (
        <div className="gh-menu" role="menu" aria-label="Price alerts" style={{ minWidth: 280 }}>
          <div className="gh-menu-h">Price alerts</div>
          {notifs.length === 0 && armed.length === 0 && <div className="gh-menu-empty">No alerts. Turn one on from a Wishlist card.</div>}
          {notifs.map(n => (
            <button key={'n' + n.ID} className="gh-menu-row" role="menuitem" onClick={() => { setOpen(false); onNavigate?.('portfolio') }}>
              <span aria-hidden="true">🔔</span><span className="gh-menu-row-t"><b>{n.Name}</b><small>Hit target — now {money(n.new_price)}</small></span>
            </button>
          ))}
          {armed.slice(0, 6).map(a => {
            const cur = a.current_price == null ? null : Number(a.current_price)
            const tgt = a.target_price == null ? null : Number(a.target_price)
            const met = cur != null && tgt != null && cur <= tgt
            return (
              <button key={'a' + a.ID} className="gh-menu-row" role="menuitem" onClick={() => { setOpen(false); onNavigate?.('wishlist') }}>
                <span aria-hidden="true">{met ? '✅' : '👁'}</span>
                <span className="gh-menu-row-t"><b>{a.Name}</b><small>{cur == null ? 'No price' : money(cur)}{tgt != null ? ` · target ${money(tgt)}` : ''} {met ? '· at target' : '· watching'}</small></span>
              </button>
            )
          })}
          <div className="gh-menu-div" />
          <button className="gh-menu-row gh-menu-link" role="menuitem" onClick={() => { setOpen(false); onNavigate?.('notifications') }}>View all notifications →</button>
        </div>
      )}
    </div>
  )
}

// Header account menu (task 2700): Account/Plans/Community/Tools + theme + sign out.
export function AccountMenu({ user, dark, onToggleTheme, onNavigate, onSignOut }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useOutside(ref, () => setOpen(false), open)
  const initial = (user?.name || '?').charAt(0).toUpperCase()
  const go = tab => { setOpen(false); onNavigate?.(tab) }
  return (
    <div className="gh-pop" ref={ref}>
      <button className="gh-avatar" onClick={() => setOpen(o => !o)} title="Account" aria-label={user?.name ? `Account: ${user.name}` : 'Account'} aria-haspopup="menu" aria-expanded={open}>{initial}</button>
      {open && (
        <div className="gh-menu" role="menu" aria-label="Account" style={{ minWidth: 200 }}>
          <div className="gh-menu-h">{user?.name} <span className="gh-role">{user?.role}</span></div>
          <button className="gh-menu-row" role="menuitem" onClick={() => go('premium')}><span aria-hidden="true">👑</span> Plans / Upgrades</button>
          <button className="gh-menu-row" role="menuitem" onClick={() => go('community')}><span aria-hidden="true">🤝</span> Community</button>
          <button className="gh-menu-row" role="menuitem" onClick={() => go('tools')}><span aria-hidden="true">🧾</span> Tools</button>
          <button className="gh-menu-row" role="menuitem" onClick={() => { setOpen(false); onToggleTheme?.() }}>{dark ? '☀️ Light theme' : '🌙 Dark theme'}</button>
          <div className="gh-menu-div" />
          <button className="gh-menu-row" role="menuitem" onClick={() => { setOpen(false); onSignOut?.() }}>Sign out</button>
        </div>
      )}
    </div>
  )
}

const CMD_PAGES = [
  { label: 'Dashboard', tab: 'home' }, { label: 'Cards (My Cards)', tab: 'mycards' },
  { label: 'Wishlist', tab: 'wishlist' }, { label: 'Portfolio & P/L', tab: 'portfolio' },
  { label: 'Set Explorer', tab: 'setexplorer' }, { label: 'Analysis / Price Tracking', tab: 'data' },
  { label: 'Search', tab: 'search' }, { label: 'eBay Manager', tab: 'ebay' },
  { label: 'Marketplace', tab: 'marketplace' }, { label: 'Learn Hub', tab: 'learn' },
  { label: 'Plans / Upgrades', tab: 'premium' }, { label: 'Community', tab: 'community' }, { label: 'Tools', tab: 'tools' },
]

// Global command-palette search (task 2701). Trigger in the header; ⌘/Ctrl+K opens it.
export function GlobalSearch({ owner, onNavigate }) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [cards, setCards] = useState([])
  const inputRef = useRef(null)
  useEffect(() => {
    const onKey = e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen(true) }
      else if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => { if (open) setTimeout(() => inputRef.current?.focus(), 30) }, [open])
  useEffect(() => {
    const term = q.trim()
    if (!open || term.length < 3 || !owner) { setCards([]); return }
    const t = setTimeout(() => {
      fetch(`${API.MYCARDS}/individual?owner=${encodeURIComponent(owner)}&name=${encodeURIComponent(term)}&perpage=6`)
        .then(r => r.ok ? r.json() : null).then(d => setCards(d?.rows || [])).catch(() => setCards([]))
    }, 250)
    return () => clearTimeout(t)
  }, [q, open, owner])
  const pages = CMD_PAGES.filter(p => p.label.toLowerCase().includes(q.trim().toLowerCase()))
  const close = () => { setOpen(false); setQ(''); setCards([]) }
  const pick = tab => { close(); onNavigate?.(tab) }
  return (
    <>
      <button className="gh-search" onClick={() => setOpen(true)} title="Search (⌘K)" aria-label="Search cards, sets and pages" aria-haspopup="dialog" aria-keyshortcuts="Meta+K Control+K">
        <span aria-hidden="true">🔎</span><span className="gh-search-ph">Search cards, sets, pages…</span><span className="gh-kbd" aria-hidden="true">⌘K</span>
      </button>
      {open && (
        <div className="cmd-overlay" onClick={close}>
          <div className="cmd" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Command palette">
            <input ref={inputRef} className="cmd-input" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') close() }} aria-label="Search cards, sets, or jump to a page" placeholder="Search cards, sets, or jump to a page…" />
            <div className="cmd-results">
              {cards.length > 0 && <div className="cmd-group">Your cards</div>}
              {cards.map(c => (
                <button key={c.ID} className="cmd-row" onClick={() => pick('mycards')}>
                  <span aria-hidden="true">🃏</span> <span>{[c.Year, c.Card, c.Name].filter(Boolean).join(' ')}{c.Number ? ` #${c.Number}` : ''}</span>
                </button>
              ))}
              <div className="cmd-group">Go to</div>
              {pages.map(p => <button key={p.tab + p.label} className="cmd-row" onClick={() => pick(p.tab)}><span aria-hidden="true">➜</span> <span>{p.label}</span></button>)}
              {pages.length === 0 && cards.length === 0 && <div className="cmd-empty">No matches.</div>}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

// Dashboard hero + quick actions (task 2705), shown above the existing Home content.
export function DashboardHero({ owner, onNavigate }) {
  const [data, setData] = useState(null)
  useEffect(() => {
    if (!owner) return
    let on = true
    fetch(`${API.MYCARDS}/summary?owner=${encodeURIComponent(owner)}`).then(r => r.ok ? r.json() : null).then(d => { if (on && d) setData(d) }).catch(() => {})
    return () => { on = false }
  }, [owner])
  return (
    <div className="dash-hero">
      <div className="dash-hero-main">
        <div className="dash-hero-label">Collection value</div>
        <div className="dash-hero-value">{data ? money(data.totals?.TotalValue) : '—'}</div>
        <div className="dash-hero-sub">{data ? `${Number(data.totals?.TotalCards ?? 0).toLocaleString()} cards · ${Number(data.rows?.length ?? 0)} sports` : 'Loading…'}</div>
        {data && freshnessLabel(data.freshness) && (
          <div className="dash-hero-fresh" title="Market values are pulled from SportsCardsPro (sports) and PriceCharting (non-sports) on each price refresh.">{freshnessLabel(data.freshness)}</div>
        )}
      </div>
      <div className="dash-hero-actions">
        <button className="btn btn--primary btn--sm" onClick={() => onNavigate?.('mycards')}>＋ Add cards</button>
        <button className="btn btn--secondary btn--sm" onClick={() => onNavigate?.('wishlist')}>🔍 Find deals</button>
        <button className="btn btn--secondary btn--sm" onClick={() => onNavigate?.('portfolio')}>💼 Portfolio</button>
        <button className="btn btn--secondary btn--sm" onClick={() => onNavigate?.('ebay')}>🏷 Sell on eBay</button>
      </div>
    </div>
  )
}

// First-run onboarding (task 2711): a short, dismissible "get started" checklist
// shown on the dashboard until the collector has added cards (or dismisses it).
// Each step is a clear next action; dismissal is persisted per owner so it
// doesn't nag returning users. Deliberately a lightweight inline panel rather
// than a blocking modal wizard — lower friction and lower regression risk.
const ONBOARD_STEPS = [
  { icon: '➕', tab: 'mycards',     title: 'Add your first card',        body: 'Search by name or set and add it to your collection to start tracking value.' },
  { icon: '🔍', tab: 'wishlist',    title: 'Build a wishlist',           body: 'Track cards you want and set a price alert so you know when one hits your target.' },
  { icon: '🧭', tab: 'setexplorer', title: 'Explore sets to collect',    body: 'Browse checklists and completion across sports and years.' },
  { icon: '🏷', tab: 'ebay',        title: 'Connect eBay to sell',       body: 'Link your eBay account to list cards and manage orders from here.' },
]

export function OnboardingChecklist({ owner, onNavigate }) {
  const storeKey = owner ? `cs_onboard_dismissed_${owner}` : null
  const [dismissed, setDismissed] = useState(() => (storeKey ? localStorage.getItem(storeKey) === '1' : false))
  const [hasCards, setHasCards] = useState(null) // null = unknown yet
  useEffect(() => {
    if (!owner) return
    let on = true
    fetch(`${API.MYCARDS}/summary?owner=${encodeURIComponent(owner)}`)
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (on && d) setHasCards(Number(d.totals?.TotalCards ?? 0) > 0) })
      .catch(() => {})
    return () => { on = false }
  }, [owner])
  // Only for genuinely new collectors: an empty collection, not yet dismissed.
  if (dismissed || hasCards === null || hasCards) return null
  const dismiss = () => { if (storeKey) localStorage.setItem(storeKey, '1'); setDismissed(true) }
  return (
    <section className="onboard" aria-label="Getting started">
      <div className="onboard-head">
        <div>
          <h2 className="onboard-title">👋 Welcome to CardSparky</h2>
          <p className="onboard-sub">A few quick steps to get your collection set up.</p>
        </div>
        <button className="onboard-dismiss" onClick={dismiss} aria-label="Dismiss getting started">✕</button>
      </div>
      <div className="onboard-steps">
        {ONBOARD_STEPS.map(s => (
          <button key={s.tab} className="onboard-step" onClick={() => onNavigate?.(s.tab)}>
            <span className="onboard-step-icon" aria-hidden="true">{s.icon}</span>
            <span className="onboard-step-t"><b>{s.title}</b><small>{s.body}</small></span>
            <span className="onboard-step-go" aria-hidden="true">→</span>
          </button>
        ))}
      </div>
    </section>
  )
}
