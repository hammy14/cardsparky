import { createContext, useContext, useState, useEffect } from 'react'
import { TOKEN_KEY } from '../config/httpAuth'

const AuthContext = createContext(null)
const SESSION_KEY = 'cs_session'
const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3001'
const API = `${API_BASE}/api/auth`
const TAB_VISIBILITY_KEY = 'cs_tab_visibility'

export const ALL_TABS = [
  { key: 'home',     label: 'Home',           icon: '🏠', locked: ['admin'] },
  { key: 'learn',    label: 'Learn Hub',      icon: '📚', locked: [] },
  { key: 'setexplorer', label: 'Set Explorer', icon: '🔎', locked: [] },
  { key: 'research', label: 'Research',        icon: '🔍', locked: [] },
  { key: 'mycards',  label: 'My Cards',        icon: '🃏', locked: [] },
  { key: 'ebay',     label: 'eBay Manager',    icon: '🛍️', locked: [] },
  { key: 'data',     label: 'Analysis',        icon: '📊', locked: [] },
  { key: 'marketplace', label: 'Marketplace',  icon: '🏪', locked: [] },
  { key: 'cart',     label: 'Shopping Cart',   icon: '🛒', locked: [] },
  { key: 'checkout', label: 'Checkout',        icon: '💳', locked: [] },
  { key: 'shipping', label: 'Shipping',        icon: '📦', locked: [] },
  { key: 'search',   label: 'Advanced Search', icon: '🔎', locked: [] },
  { key: 'wishlist', label: 'Wishlist',        icon: '❤️', locked: [] },
  { key: 'notifications', label: 'Notifications', icon: '🔔', locked: [] },
  { key: 'premium',  label: 'Plans/Upgrades',  icon: '👑', locked: [] },
  { key: 'portfolio', label: 'Portfolio',      icon: '💼', locked: [] },
  { key: 'community', label: 'Community',      icon: '🤝', locked: [] },
  { key: 'tools',    label: 'Tools',           icon: '🛠️', locked: [] },
]

// ── Subscription tiers ──────────────────────────────────────────────────────
// Ordered low→high. 'admin' is a role override (full access, $0, internal only)
// and is intentionally NOT a public plan.
export const TIERS = ['explorer', 'collector', 'premier', 'elite']
// priceAnnual = 10x monthly (two months free). Keep pricing here, not in the
// component (task #2478), so cadence changes never require touching the UI.
export const TIER_META = {
  explorer:  { label: 'Explorer',  price: 0,     priceAnnual: 0,      blurb: 'Learn, look up cards, and start your collection.' },
  collector: { label: 'Collector', price: 5.99,  priceAnnual: 59.90,  blurb: 'Track your collection, cost basis, and ROI.' },
  premier:   { label: 'Premier',   price: 12.99, priceAnnual: 129.90, blurb: 'Research, trends, and buy/sell with other collectors.' },
  elite:     { label: 'Elite',     price: 27.99, priceAnnual: 279.90, blurb: 'eBay selling, advanced analytics, and power tools.' },
}

// Minimum tier required to access each tab.
// `research` has no tier entry: it's the admin catalog-QA workbench, gated by
// role via ADMIN_ONLY_TABS below, not by plan. `setexplorer` is the customer-
// facing catalog browser — free to open, but the price/trend columns inside
// it are gated tier-by-tier server-side (see requireTier in server.js).
export const TAB_MIN_TIER = {
  home: 'explorer', learn: 'explorer', premium: 'explorer', community: 'explorer',
  wishlist: 'explorer', tools: 'explorer', mycards: 'explorer', setexplorer: 'explorer',
  portfolio: 'collector',
  search: 'premier', cart: 'premier', checkout: 'premier', shipping: 'premier',
  ebay: 'elite', data: 'elite',
}

// Per-tier usage limits (null = unlimited). Admin is always unlimited.
export const TIER_LIMITS = {
  explorer:  { lookupsPerDay: 50,   maxCards: 100 },
  collector: { lookupsPerDay: 500,  maxCards: 5000 },
  premier:   { lookupsPerDay: 2000, maxCards: 50000 },
  elite:     { lookupsPerDay: null, maxCards: null },
}

export function tierRank(plan) {
  const i = TIERS.indexOf(plan)
  return i < 0 ? 0 : i
}

// Tabs only admins ever see (internal / not part of any public plan).
// Research is the admin catalog-building/QA workbench (Set Editor, Numbers
// Update, Card List Update, etc.) — customers get the read-only Set Explorer
// tab instead, which shares the same underlying catalog data.
export const ADMIN_ONLY_TABS = new Set(['research'])

// Tabs a user can see, driven by their plan. Admin sees everything; guests get
// only the Explorer (free) tabs. Admin-only tabs never show for non-admins.
export function getVisibleTabKeys(user) {
  if (!user) return ['home', 'learn']
  if (user.role === 'admin') return ALL_TABS.map(t => t.key)
  const visible = t => !ADMIN_ONLY_TABS.has(t.key)
  if (user.role === 'guest') return ALL_TABS.filter(t => visible(t) && (TAB_MIN_TIER[t.key] || 'explorer') === 'explorer').map(t => t.key)
  const rank = tierRank(user.plan || 'explorer')
  return ALL_TABS.filter(t => visible(t) && tierRank(TAB_MIN_TIER[t.key] || 'explorer') <= rank).map(t => t.key)
}

export function getUserLimits(user) {
  if (!user || user.role === 'admin') return { lookupsPerDay: null, maxCards: null }
  return TIER_LIMITS[user.plan] || TIER_LIMITS.explorer
}

// Sidebar grouping — organizes tabs into the user's journey (which maps to
// tiers). Order within each group is the display order.
export const NAV_GROUPS = [
  { label: 'Collect',  keys: ['home', 'learn', 'mycards', 'wishlist', 'portfolio'] },
  { label: 'Discover', keys: ['setexplorer', 'search', 'data'] },
  { label: 'Sell',     keys: ['marketplace', 'cart', 'checkout', 'shipping', 'ebay'] },
  { label: 'Account',  keys: ['premium', 'community', 'tools'] },
  { label: 'Admin',    keys: ['research'] },
]

// Returns nav groups with per-tab access info. Above-tier tabs are returned
// as `locked` (shown but greyed, linking to upgrade) rather than hidden —
// this surfaces the upgrade path. Admin-only tabs are hidden from non-admins.
export function getNavGroups(user) {
  const isAdmin = user?.role === 'admin'
  const rank = isAdmin ? Infinity : tierRank(user?.plan || 'explorer')
  return NAV_GROUPS.map(g => {
    const items = g.keys
      .map(key => ALL_TABS.find(t => t.key === key))
      .filter(Boolean)
      .filter(t => isAdmin || !ADMIN_ONLY_TABS.has(t.key))
      .map(t => {
        const minTier = TAB_MIN_TIER[t.key] || 'explorer'
        const locked = !isAdmin && tierRank(minTier) > rank
        return { key: t.key, label: t.label, icon: t.icon, locked, requiredTier: TIER_META[minTier]?.label || minTier }
      })
    return { label: g.label, items }
  }).filter(g => g.items.length > 0)
}

// ── Redesign (project #138): 5 primary AREAS for the sidebar. Areas with
// sub-items are collapsible; Dashboard/Learn are single destinations; the
// admin Research workbench is its own admin-only area pinned to the bottom.
// Account/Plans/Community/Tools move OUT of the sidebar into the header menu.
export const NAV_AREAS = [
  { key: 'home',       label: 'Dashboard',  icon: '🏠', items: [] },
  { key: 'collection', label: 'Collection', icon: '🗂️', items: [
    { key: 'mycards', label: 'Cards' }, { key: 'wishlist', label: 'Wishlist' }, { key: 'portfolio', label: 'Portfolio' },
  ] },
  { key: 'explore',    label: 'Explore',    icon: '🔎', items: [
    { key: 'setexplorer', label: 'Set Explorer' }, { key: 'search', label: 'Search' }, { key: 'data', label: 'Analysis' },
  ] },
  { key: 'sell',       label: 'Sell',       icon: '🏷️', items: [
    { key: 'ebay', label: 'eBay Manager' }, { key: 'marketplace', label: 'Marketplace' },
  ] },
  { key: 'learn',      label: 'Learn',      icon: '🎓', items: [] },
  { key: 'research',   label: 'Research',   icon: '🛠️', items: [], admin: true },
]

// Secondary tabs that live in the header account menu, not the sidebar.
export const ACCOUNT_MENU_TABS = ['premium', 'community', 'tools']

// Build the sidebar areas for a user: filters admin-only areas, resolves each
// sub-item's label/icon/lock state (above-tier items show locked -> upgrade).
export function getNavAreas(user) {
  const isAdmin = user?.role === 'admin'
  const rank = isAdmin ? Infinity : tierRank(user?.plan || 'explorer')
  const itemInfo = (key, labelOverride) => {
    const t = ALL_TABS.find(x => x.key === key)
    if (!t) return null
    const minTier = TAB_MIN_TIER[key] || 'explorer'
    const locked = !isAdmin && tierRank(minTier) > rank
    return { key, label: labelOverride || t.label, icon: t.icon, locked, requiredTier: TIER_META[minTier]?.label || minTier }
  }
  return NAV_AREAS
    .filter(a => !a.admin || isAdmin)
    .map(a => ({
      key: a.key, label: a.label, icon: a.icon, admin: !!a.admin,
      navKey: a.items.length ? null : a.key,
      items: a.items.map(it => itemInfo(it.key, it.label)).filter(Boolean),
    }))
}

// Which area owns a tab (for active-state + auto-expand).
export function areaForTab(tab) {
  for (const a of NAV_AREAS) {
    if (a.key === tab) return a.key
    if (a.items.some(it => it.key === tab)) return a.key
  }
  return 'home'
}

const DEFAULT_ROLE_TABS = {
  guest: ['home', 'learn'],
  user:  ['home', 'learn', 'setexplorer', 'research', 'mycards', 'ebay', 'data', 'marketplace', 'cart', 'checkout', 'shipping', 'search', 'wishlist', 'premium', 'portfolio', 'community', 'tools'],
  admin: ['home', 'learn', 'setexplorer', 'research', 'mycards', 'ebay', 'data', 'marketplace', 'cart', 'checkout', 'shipping', 'search', 'wishlist', 'premium', 'portfolio', 'community', 'tools'],
}

function loadRoleTabs() {
  try {
    const saved = JSON.parse(localStorage.getItem(TAB_VISIBILITY_KEY))
    if (saved) {
      // Admin/site management now lives in the Denick admin portal. Filter any
      // stale 'admin'/'settings'/'api' keys out of saved tab visibility, and
      // always ensure each role keeps home.
      const removed = ['admin', 'settings', 'api', 'analytics', 'phase7']
      const clean = (arr) => (arr ?? []).filter(k => !removed.includes(k))
      return {
        ...DEFAULT_ROLE_TABS,
        ...saved,
        admin: Array.from(new Set(['home', ...clean(saved.admin ?? DEFAULT_ROLE_TABS.admin)])),
        guest: Array.from(new Set(['home', ...clean(saved.guest ?? DEFAULT_ROLE_TABS.guest)])),
        user:  Array.from(new Set(['home', ...clean(saved.user  ?? DEFAULT_ROLE_TABS.user)])),
      }
    }
  } catch {}
  return DEFAULT_ROLE_TABS
}

function loadSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY)) ?? null }
  catch { return null }
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(loadSession)
  const [users, setUsers] = useState([])
  const [roleTabs, setRoleTabsState] = useState(loadRoleTabs)

  function saveSession(user) {
    setCurrentUser(user)
    localStorage.setItem(SESSION_KEY, JSON.stringify(user))
  }

  function setRoleTabs(updated) {
    setRoleTabsState(updated)
    localStorage.setItem(TAB_VISIBILITY_KEY, JSON.stringify(updated))
  }

  async function login(email, password) {
    try {
      const res = await fetch(`${API}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
      const data = await res.json()
      if (!res.ok) return { error: data.error }
      // Persist the signed token so httpAuth.js attaches it to every API call.
      if (data.token) localStorage.setItem(TOKEN_KEY, data.token)
      saveSession(data)
      return { success: true, mustResetPassword: data.mustResetPassword }
    } catch {
      return { error: 'Cannot connect to server' }
    }
  }

  function loginAsGuest() {
    // Guests have no server token — they can only use public/customer pages.
    localStorage.removeItem(TOKEN_KEY)
    saveSession({ id: null, name: 'Guest', email: null, role: 'guest', owner: '' })
  }

  function logout() {
    setCurrentUser(null)
    localStorage.removeItem(SESSION_KEY)
    localStorage.removeItem(TOKEN_KEY)
  }

  // When the API reports an expired/invalid token (401 with our auth code),
  // httpAuth.js fires this event — drop the stale session and force re-login.
  useEffect(() => {
    function onExpired() {
      setCurrentUser(null)
      localStorage.removeItem(SESSION_KEY)
      localStorage.removeItem(TOKEN_KEY)
    }
    window.addEventListener('cs-auth-expired', onExpired)
    return () => window.removeEventListener('cs-auth-expired', onExpired)
  }, [])

  async function loadUsers() {
    try {
      const res = await fetch(`${API}/users`)
      const data = await res.json()
      setUsers(data)
      return data
    } catch { return [] }
  }

  async function addUser(user) {
    await fetch(`${API}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(user)
    })
    await loadUsers()
  }

  async function updateUser(id, changes) {
    await fetch(`${API}/users/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(changes)
    })
    if (currentUser?.id === id) {
      const updated = { ...currentUser, ...changes }
      saveSession(updated)
    }
    await loadUsers()
  }

  async function removeUser(id) {
    await fetch(`${API}/users/${id}`, { method: 'DELETE' })
    await loadUsers()
  }

  return (
    <AuthContext.Provider value={{ currentUser, users, roleTabs, setRoleTabs, login, loginAsGuest, logout, loadUsers, addUser, updateUser, removeUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}

export const ROLE_HOME_SECTIONS = {
  guest: ['announcements', 'news', 'marketmovers', 'community', 'newreleases', 'newsletter', 'tips', 'gettingstarted', 'whysignup', 'featuredaffiliate'],
  user:  ['announcements', 'news', 'marketmovers', 'community', 'newreleases', 'tips', 'kpis', 'continue', 'quickaccess', 'featuredaffiliate'],
  admin: ['announcements', 'news', 'marketmovers', 'community', 'newreleases', 'tips', 'kpis', 'continue', 'quickaccess', 'featuredaffiliate'],
}
