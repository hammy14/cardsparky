import { useState, useEffect, useRef, useMemo } from 'react'
import { useAuth, ROLE_HOME_SECTIONS } from '../context/AuthContext'
import { sports } from '../config/sports'
import CardSparkyLogo from '../components/CardSparkyLogo'
import { useUserPrefs } from '../hooks/useUserPrefs'
import { useSiteContent } from '../hooks/useSiteContent'
import { useMarketMovers } from '../hooks/useMarketMovers'
import { useCommunityActivity } from '../hooks/useCommunityActivity'
import { useNewReleases } from '../hooks/useNewReleases'
import { API } from '../config/api'
import { track } from '../utils/track'

// Announcements & tips come from the Denick content hub (see useSiteContent).
// Favorites / recently-viewed are read through the shared useUserPrefs hook, so
// there are no ad-hoc localStorage reads scattered through this file.

// Defer rendering (and the data fetch) of a below-the-fold section until it is
// about to scroll into view, to cut initial render + network cost.
function Deferred({ children, minHeight = 120 }) {
  const ref = useRef(null)
  const [show, setShow] = useState(false)
  useEffect(() => {
    if (show) return
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') { setShow(true); return }
    const obs = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { setShow(true); obs.disconnect() }
    }, { rootMargin: '250px' })
    obs.observe(el)
    return () => obs.disconnect()
  }, [show])
  return <div ref={ref} style={show ? undefined : { minHeight }}>{show ? children : null}</div>
}

function RotatingTip({ tips = [] }) {
  const INTERVAL = 8 // seconds
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (tips.length < 2) return
    const id = setInterval(() => setIndex(i => (i + 1) % tips.length), INTERVAL * 1000)
    return () => clearInterval(id)
  }, [tips.length])

  if (tips.length === 0) return null
  const tip = tips[index % tips.length]

  return (
    <div className="home-card" style={{ marginBottom: '1.5rem' }}>
      <div className="home-card-header">
        <h3>💡 Tip of the Moment</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span className="badge" style={{ background: 'rgba(2,113,235,0.1)', color: 'var(--blue)' }}>{tip.category}</span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{index + 1} / {tips.length}</span>
          <button className="icon-btn" onClick={() => setIndex(i => (i - 1 + tips.length) % tips.length)}>‹</button>
          <button className="icon-btn" onClick={() => setIndex(i => (i + 1) % tips.length)}>›</button>
        </div>
      </div>
      <div style={{ padding: '1.25rem 1.5rem' }}>
        <div style={{ fontWeight: 600, marginBottom: '0.5rem' }}>{tip.title}</div>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>{tip.body}</p>
      </div>
    </div>
  )
}

function AnnouncementsSection({ announcements = [] }) {
  const isImportant = a => a.priority === 'High' || a.priority === 'Critical'
  // Pinned first, then important, preserving the server's order otherwise.
  const sorted = useMemo(
    () => [...announcements].sort((a, b) => ((b.is_pinned ? 1 : 0) - (a.is_pinned ? 1 : 0)) || (isImportant(b) - isImportant(a))),
    [announcements]
  )
  if (!announcements.length) return null
  const fmtDate = d => { try { return d ? new Date(d).toLocaleDateString() : '' } catch { return '' } }
  return (
    <div className="home-card" style={{ marginBottom: '1.5rem' }}>
      <div className="home-card-header"><h3>📢 Announcements</h3></div>
      <div className="home-card-list">
        {sorted.map(a => (
          <div key={a.id} className="home-list-item" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '0.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%' }}>
              <span className="home-list-title">{a.title}</span>
              {isImportant(a) && <span className="badge" style={{ background: 'rgba(224,92,75,0.1)', color: 'var(--orange)' }}>Important</span>}
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>{fmtDate(a.start_date || a.created_at)}</span>
            </div>
            <span className="home-list-sub">{a.body}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function QuickAccessSection({ onNavigate }) {
  const { favorites } = useUserPrefs()

  if (!favorites.length) return null

  function SportCard({ sportKey }) {
    const sport = sports[sportKey]
    if (!sport) return null
    return (
      <button
        onClick={() => onNavigate && onNavigate(sportKey)}
        className="home-card"
        style={{ padding: '0.75rem 1rem', cursor: 'pointer', border: 'none', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '0.75rem' }}
      >
        <span style={{ fontSize: '1.5rem' }}>{sport.icon}</span>
        <div>
          <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{sport.label}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{sport.db}</div>
        </div>
      </button>
    )
  }

  return (
    <div style={{ marginBottom: '1.5rem' }}>
      {favorites.length > 0 && (
        <>
          <h3 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.75rem', color: 'var(--text-muted)' }}>⭐ Favorites</h3>
          <div className="home-grid" style={{ marginBottom: '1rem' }}>
            {favorites.map(key => <SportCard key={key} sportKey={key} />)}
          </div>
        </>
      )}
    </div>
  )
}

function StatsSection({ owner }) {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!owner) return
    const controller = new AbortController()
    let active = true
    setLoading(true)
    fetch(`${API.MYCARDS}/summary?owner=${encodeURIComponent(owner)}`, { signal: controller.signal })
      .then(r => r.json())
      .then(d => {
        if (!active) return
        if (d.error) throw new Error(d.error)
        const totalCards = Number(d.totals?.TotalCards ?? 0)
        const totalValue = Number(d.totals?.TotalValue ?? 0)
        const totalCost  = Number(d.totals?.TotalCost ?? 0)
        const sports     = d.rows?.length ?? 0
        // Copy before sorting so we don't mutate the fetched array.
        const topSport   = [...(d.rows ?? [])].sort((a, b) => Number(b.TotalCards) - Number(a.TotalCards))[0]
        setStats({ totalCards, totalValue, totalCost, sports, topSport })
        setLoading(false)
      })
      .catch(err => { if (active && err.name !== 'AbortError') setLoading(false) })
    // Abort the in-flight request and ignore its result when owner changes/unmounts.
    return () => { active = false; controller.abort() }
  }, [owner])

  const fcur = n => '$' + Number(n ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 })
  const fnum = n => Number(n ?? 0).toLocaleString()

  if (loading) return (
    <div className="kpi-grid" style={{ marginBottom: '1.5rem' }}>
      {[1,2,3,4].map(i => <div key={i} className="kpi-card" style={{ minHeight: 72 }} />)}
    </div>
  )

  if (!stats) return null

  const pl = stats.totalValue - stats.totalCost

  return (
    <div className="kpi-grid" style={{ marginBottom: '1.5rem' }}>
      {[
        { label: 'My Cards',      value: fnum(stats.totalCards),  accent: 'var(--blue)' },
        { label: 'Est. Value',    value: fcur(stats.totalValue),  accent: 'var(--green)' },
        { label: 'Profit / Loss', value: (pl >= 0 ? '+' : '') + fcur(pl), accent: pl >= 0 ? 'var(--green)' : 'var(--red)' },
        { label: 'Sports',        value: fnum(stats.sports),      accent: 'var(--purple)' },
        { label: 'Top Sport',     value: stats.topSport?.Sport ?? '—', accent: 'var(--orange)' },
      ].map(k => (
        <div key={k.label} className="kpi-card">
          <div className="kpi-accent" style={{ background: k.accent }} />
          <div className="kpi-content">
            <span className="kpi-value" style={{ fontSize: k.label === 'Top Sport' ? '1rem' : undefined }}>{k.value}</span>
            <span className="kpi-label">{k.label}</span>
          </div>
        </div>
      ))}
    </div>
  )
}

function ContinueSection({ onNavigate }) {
  const [keys, setKeys] = useState([])
  useEffect(() => {
    if (!localStorage.getItem('cs_token')) return // members only
    const controller = new AbortController()
    let active = true
    fetch(`${API.BASE}/api/mycards/recent-views?item_type=sport`, { signal: controller.signal })
      .then(r => (r.ok ? r.json() : []))
      .then(rows => { if (active) setKeys((rows || []).map(r => r.item_key).filter(k => sports[k])) })
      .catch(() => {})
    return () => { active = false; controller.abort() }
  }, [])
  if (!keys.length) return null
  return (
    <div style={{ marginBottom: '1.5rem' }}>
      <h3 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.75rem', color: 'var(--text-muted)' }}>↩️ Continue Where You Left Off</h3>
      <div className="home-grid">
        {keys.slice(0, 6).map(key => {
          const sport = sports[key]
          return (
            <button key={key} onClick={() => onNavigate && onNavigate(key)} className="home-card"
              style={{ padding: '0.75rem 1rem', cursor: 'pointer', border: 'none', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span style={{ fontSize: '1.5rem' }}>{sport.icon}</span>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{sport.label}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{sport.db}</div>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function NewsletterSection() {
  const [email, setEmail] = useState('')
  const [company, setCompany] = useState('') // honeypot
  const [status, setStatus] = useState(null) // 'ok' | 'error' | 'loading'
  const [message, setMessage] = useState('')

  async function submit(e) {
    e.preventDefault()
    if (!email.trim()) return
    setStatus('loading'); setMessage('')
    try {
      const res = await fetch(`${API.BASE}/api/newsletter/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), source: 'home', company }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Subscription failed')
      setStatus('ok'); setMessage("You're on the list! 🎉"); setEmail('')
      track('newsletter_subscribe', { source: 'home' })
    } catch (err) {
      setStatus('error'); setMessage(err.message || 'Something went wrong.')
    }
  }

  return (
    <div className="home-card" style={{ marginBottom: '1.5rem', overflow: 'hidden' }}>
      <div style={{ background: 'var(--brand)', padding: '1.5rem 2rem' }}>
        <h3 style={{ color: 'white', fontSize: '1.1rem', marginBottom: '0.35rem' }}>📬 The Pull — our collecting newsletter</h3>
        <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: '0.88rem', margin: '0 0 1rem' }}>New releases, price moves, and grading tips. No spam.</p>
        {status === 'ok' ? (
          <div style={{ color: 'white', fontWeight: 600 }}>{message}</div>
        ) : (
          <form onSubmit={submit} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              type="email" required value={email} onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              style={{ flex: '1 1 220px', minWidth: 200, padding: '0.55rem 0.75rem', border: 'none', borderRadius: 6, fontSize: '0.9rem' }}
            />
            {/* Honeypot: hidden from users; bots that fill it are silently ignored. */}
            <input type="text" value={company} onChange={e => setCompany(e.target.value)} tabIndex={-1} autoComplete="off"
              style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }} aria-hidden="true" />
            <button type="submit" className="btn-save" disabled={status === 'loading'} style={{ whiteSpace: 'nowrap' }}>
              {status === 'loading' ? 'Subscribing…' : 'Subscribe'}
            </button>
          </form>
        )}
        {status === 'error' && <div style={{ color: '#ffd7d2', fontSize: '0.82rem', marginTop: '0.5rem' }}>{message}</div>}
      </div>
    </div>
  )
}

function NewReleasesSection({ onNavigate }) {
  const [sport, setSport] = useState('')
  const { releases, sports, loading } = useNewReleases(sport)
  // Hide only on the very first load with nothing yet; once we know the sports
  // list, keep the card (with the picklist) even if a filter yields no sets.
  if (loading && !releases.length && !sports.length) return null
  if (!releases.length && !sports.length) return null
  return (
    <div className="home-card" style={{ marginBottom: '1.5rem' }}>
      <div className="home-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
        <h3>🆕 New &amp; Recent Sets</h3>
        {sports.length > 0 && (
          <select
            value={sport}
            onChange={e => setSport(e.target.value)}
            aria-label="Filter new & recent sets by sport"
            style={{ padding: '0.3rem 0.6rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)', background: 'var(--card)', color: 'var(--text)', fontSize: '0.8rem' }}
          >
            <option value="">All sports</option>
            {sports.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        )}
      </div>
      {releases.length === 0 ? (
        <div style={{ padding: '1rem 1.25rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
          No recent sets{sport ? ` for ${sport}` : ''}.
        </div>
      ) : (
      <div className="home-tile-grid">
        {releases.map((r, i) => (
          <div key={r.setName + i} className="home-tile">
            <div className="home-tile-body">
              <div className="home-tile-meta">
                <span className="badge" style={{ background: 'rgba(76,175,80,0.1)', color: 'var(--green)' }}>{r.year}</span>
                {r.sport && <span className="home-tile-date">{r.sport}</span>}
              </div>
              <div className="home-tile-title">{r.setName}</div>
              <div className="home-tile-foot" style={{ color: 'var(--text-muted)', fontWeight: 500 }}>{Number(r.count).toLocaleString()} cards tracked</div>
            </div>
          </div>
        ))}
      </div>
      )}
    </div>
  )
}

function HeroStats({ isGuest, onNavigate }) {
  const { collectors, loading } = useCommunityActivity()
  const fnum = n => Number(n ?? 0).toLocaleString()
  return (
    <div style={{ marginTop: '0.6rem', display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
      {!loading && collectors > 0 && (
        <span style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.8)' }}>
          <strong>{fnum(collectors)}</strong> collectors
        </span>
      )}
      {isGuest && (
        <button className="btn-save" onClick={() => onNavigate?.('learn101')} style={{ whiteSpace: 'nowrap' }}>
          Start Collecting →
        </button>
      )}
    </div>
  )
}

function CommunitySection() {
  const { collectors, addedThisWeek, loading } = useCommunityActivity()
  if (loading) return null
  if (!collectors && !addedThisWeek) return null
  const fnum = n => Number(n ?? 0).toLocaleString()
  const kpis = [
    { label: 'Collectors', value: fnum(collectors) },
    { label: 'Added This Week', value: fnum(addedThisWeek) },
  ]
  return (
    <div className="home-card" style={{ marginBottom: '1.5rem' }}>
      <div className="home-card-header"><h3>👥 Community Activity</h3></div>
      <div style={{ padding: '1.25rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          {kpis.map(k => (
            <div key={k.label} style={{ flex: '1 1 120px', minWidth: 120, background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.6rem 0.8rem' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>{k.label}</div>
              <div style={{ fontSize: '1.3rem', fontWeight: 700 }}>{k.value}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function TrendingPlayersSection() {
  const { trendingPlayers, loading } = useCommunityActivity()
  if (loading || !(trendingPlayers?.length)) return null
  return (
    <div className="home-card" style={{ marginBottom: '1.5rem' }}>
      <div className="home-card-header"><h3>🔥 Most Collected Players</h3></div>
      <div style={{ padding: '1.25rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {trendingPlayers.slice(0, 12).map((p, i) => (
            <span key={p.name + i} className="badge" style={{ background: 'rgba(2,113,235,0.1)', color: 'var(--blue)', flex: '0 0 auto', maxWidth: '100%' }}>
              {p.name} <span style={{ opacity: 0.7 }}>· {Number(p.count).toLocaleString()}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

function MarketMoversSection() {
  const { mostAdded, gainers, losers, loading } = useMarketMovers()
  if (loading) return null
  if (!mostAdded.length && !gainers.length && !losers.length) return null
  const fcur = n => '$' + Number(n ?? 0).toLocaleString(undefined, { maximumFractionDigits: 2 })

  function MoverRow({ m, up }) {
    return (
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', padding: '0.3rem 0' }}>
        <span style={{ fontSize: '0.82rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {m.name} <span style={{ color: 'var(--text-muted)' }}>· {m.setName}</span>
        </span>
        <span style={{ fontSize: '0.8rem', fontWeight: 700, whiteSpace: 'nowrap', color: up ? 'var(--green)' : 'var(--red)' }}>
          {up ? '▲' : '▼'} {Math.abs(Number(m.pct)).toFixed(1)}% <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>{fcur(m.current)}</span>
        </span>
      </div>
    )
  }

  return (
    <div className="home-card" style={{ marginBottom: '1.5rem' }}>
      <div className="home-card-header"><h3>📈 Market Movers</h3></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem', padding: '1.25rem' }}>
        {mostAdded.length > 0 && (
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.5rem' }}>🔥 Most Collected Sets</div>
            {mostAdded.slice(0, 6).map((s, i) => (
              <div key={s.setName + i} style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', padding: '0.3rem 0' }}>
                <span style={{ fontSize: '0.82rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  <span style={{ color: 'var(--text-muted)' }}>{i + 1}.</span> {s.setName}
                  {s.sport && <span style={{ color: 'var(--text-muted)' }}> · {s.sport}</span>}
                </span>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, whiteSpace: 'nowrap' }}>{Number(s.count).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
        {gainers.length > 0 && (
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--green)', marginBottom: '0.5rem' }}>▲ Top Gainers</div>
            {gainers.map((m, i) => <MoverRow key={i} m={m} up />)}
          </div>
        )}
        {losers.length > 0 && (
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--red)', marginBottom: '0.5rem' }}>▼ Top Decliners</div>
            {losers.map((m, i) => <MoverRow key={i} m={m} up={false} />)}
          </div>
        )}
      </div>
    </div>
  )
}

// RSS summaries (esp. Google News) often arrive as HTML/link markup. Strip tags,
// decode entities, drop bare URLs, and collapse whitespace so cards show plain text.
function cleanText(s = '') {
  if (!s) return ''
  return String(s)
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"').replace(/&#0*39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/<[^>]*>/g, ' ')          // strip HTML tags
    .replace(/https?:\/\/\S+/g, ' ')   // drop bare URLs
    .replace(/\s+/g, ' ')
    .trim()
}

const newsFmtDate = d => { try { return d ? new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '' } catch { return '' } }

function NewsTile({ n }) {
  const title = cleanText(n.title)
  const summary = cleanText(n.summary)
  return (
    <a href={n.url || '#'} target="_blank" rel="noopener noreferrer" className="home-tile">
      <div className="home-tile-body">
        <div className="home-tile-meta">
          {n.source && <span className="badge" style={{ background: 'rgba(2,113,235,0.1)', color: 'var(--blue)' }}>{n.source}</span>}
          {n.published_at && <span className="home-tile-date">{newsFmtDate(n.published_at)}</span>}
        </div>
        <div className="home-tile-title">{title}</div>
        {summary && <p className="home-tile-summary">{summary}</p>}
      </div>
    </a>
  )
}

// Expandable/collapsible year groups for the "View all" By-Year view.
function NewsYearGroups({ items }) {
  const groups = useMemo(() => {
    const m = new Map()
    for (const n of items) {
      const y = n.published_at ? String(new Date(n.published_at).getFullYear()) : 'Undated'
      if (!m.has(y)) m.set(y, [])
      m.get(y).push(n)
    }
    return [...m.entries()] // items are pre-sorted newest-first, so year order is desc
  }, [items])
  const [open, setOpen] = useState(() => new Set(groups.length ? [groups[0][0]] : []))
  const toggle = y => setOpen(prev => { const s = new Set(prev); s.has(y) ? s.delete(y) : s.add(y); return s })
  return (
    <div style={{ padding: '0 1.25rem' }}>
      {groups.map(([year, list]) => (
        <div key={year} style={{ borderTop: '1px solid var(--border)' }}>
          <button
            onClick={() => toggle(year)}
            aria-expanded={open.has(year)}
            style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'none', border: 'none', cursor: 'pointer', padding: '0.7rem 0', color: 'var(--text)', fontWeight: 600, fontSize: '0.9rem' }}
          >
            <span>{open.has(year) ? '▼' : '▶'} {year}</span>
            <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>{list.length}</span>
          </button>
          {open.has(year) && (
            <div className="home-tile-grid" style={{ paddingBottom: '1rem' }}>
              {list.map(n => <NewsTile key={n.id} n={n} />)}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

const NEWS_PER_PAGE = 10

function NewsSection({ news = [] }) {
  const sorted = useMemo(
    () => [...news].sort((a, b) => new Date(b.published_at || 0) - new Date(a.published_at || 0)),
    [news]
  )
  const [viewAll, setViewAll] = useState(false)
  const [mode, setMode] = useState('list') // 'list' | 'year'
  const [page, setPage] = useState(0)
  if (!news.length) return null

  const inline = sorted.slice(0, 10)
  const pageCount = Math.ceil(sorted.length / NEWS_PER_PAGE)
  const pageItems = sorted.slice(page * NEWS_PER_PAGE, page * NEWS_PER_PAGE + NEWS_PER_PAGE)
  const modeBtn = active => ({ padding: '0.3rem 0.7rem', fontSize: '0.78rem', borderRadius: 'var(--radius)', cursor: 'pointer', border: '1px solid var(--border)', background: active ? 'var(--brand)' : 'var(--card)', color: active ? '#fff' : 'var(--text)' })

  return (
    <div className="home-card" style={{ marginBottom: '1.5rem' }}>
      <div className="home-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
        <h3>📰 Hobby News</h3>
        {sorted.length > 10 && (
          <button className="home-view-all" onClick={() => { setViewAll(v => !v); setPage(0) }}>
            {viewAll ? 'Show less' : `View all (${sorted.length})`}
          </button>
        )}
      </div>

      {!viewAll ? (
        <div className="home-tile-grid">
          {inline.map(n => <NewsTile key={n.id} n={n} />)}
        </div>
      ) : (
        <div>
          <div style={{ display: 'flex', gap: '0.5rem', padding: '0.75rem 1.25rem' }}>
            <button style={modeBtn(mode === 'list')} onClick={() => setMode('list')}>List</button>
            <button style={modeBtn(mode === 'year')} onClick={() => setMode('year')}>By Year</button>
          </div>
          {mode === 'list' ? (
            <>
              <div className="home-tile-grid">
                {pageItems.map(n => <NewsTile key={n.id} n={n} />)}
              </div>
              {pageCount > 1 && (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem', padding: '1rem' }}>
                  <button className="home-view-all" disabled={page === 0} onClick={() => setPage(p => Math.max(0, p - 1))}>← Prev</button>
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Page {page + 1} of {pageCount}</span>
                  <button className="home-view-all" disabled={page >= pageCount - 1} onClick={() => setPage(p => Math.min(pageCount - 1, p + 1))}>Next →</button>
                </div>
              )}
            </>
          ) : (
            <NewsYearGroups items={sorted} />
          )}
        </div>
      )}
    </div>
  )
}

function GettingStartedSection({ onNavigate }) {
  return (
    <div className="home-card" style={{ marginBottom: '1.5rem', overflow: 'hidden' }}>
      <div style={{ background: 'var(--brand)', padding: '1.5rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h3 style={{ color: 'white', fontSize: '1.1rem', marginBottom: '0.35rem' }}>📚 New to Card Collecting?</h3>
          <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.88rem', margin: 0 }}>Our Collecting 101 guide covers everything — from rookie cards to grading to where to buy.</p>
        </div>
        <button className="btn-save" onClick={() => onNavigate?.('learn101')} style={{ whiteSpace: 'nowrap' }}>Start Learning →</button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 0, borderTop: '1px solid var(--border)' }}>
        {[
          { icon: '🃏', label: 'Types of Cards' },
          { icon: '🌟', label: 'Rookie Cards' },
          { icon: '🔬', label: 'Card Grading' },
          { icon: '💰', label: 'Determine Value' },
        ].map((item, i, arr) => (
          <div key={item.label} style={{ padding: '0.85rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', borderRight: i < arr.length - 1 ? '1px solid var(--border)' : 'none' }}>
            <span style={{ fontSize: '1.2rem' }}>{item.icon}</span>
            <span style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-muted)' }}>{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function WhySignUpSection() {
  return (
    <div className="home-card" style={{ marginBottom: '1.5rem' }}>
      <div className="home-card-header"><h3>🔓 Unlock More with an Account</h3></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', padding: '1.25rem' }}>
        {[
          { icon: '🃏', title: 'My Cards',  desc: 'Track your entire collection, costs, and estimated value in one place.' },
          { icon: '🔍', title: 'Research',  desc: 'Dive deep into set data across every sport and card type.' },
          { icon: '📊', title: 'Analysis',  desc: 'See cross-sport breakdowns, pricing trends, and collection insights.' },
        ].map(f => (
          <div key={f.title} style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
            <span style={{ fontSize: '1.5rem', lineHeight: 1 }}>{f.icon}</span>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.25rem' }}>{f.title}</div>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>{f.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function FeaturedAffiliateSection({ affiliates = [] }) {
  if (!affiliates.length) return null
  const featured = affiliates.slice(0, 4)
  return (
    <div className="home-card" style={{ marginBottom: '1.5rem' }}>
      <div className="home-card-header">
        <h3>🛒 Shop & Grade</h3>
        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>Affiliate links</span>
      </div>
      <div className="home-tile-grid">
        {featured.map(c => (
          <a key={c.id} href={c.href} target="_blank" rel="noopener noreferrer sponsored" className="home-tile">
            <div className="home-tile-body" style={{ flexDirection: 'row', gap: '0.75rem', alignItems: 'flex-start' }}>
              {c.image_url
                ? <img src={c.image_url} alt="" loading="lazy" style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 6, flexShrink: 0 }} onError={e => { e.currentTarget.style.display = 'none' }} />
                : <span style={{ fontSize: '1.4rem', lineHeight: 1, flexShrink: 0 }}>{c.icon}</span>}
              <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
                <div className="home-tile-title">{c.title}</div>
                {c.description && <p className="home-tile-summary">{c.description}</p>}
                <div className="home-tile-foot">{c.cta || 'Shop'} →</div>
              </div>
            </div>
          </a>
        ))}
      </div>
    </div>
  )
}

// Secondary tab bar grouping the discovery sections so the home page isn't one
// long scroll. Only the active panel renders/fetches. Tabs are filtered by the
// role's section config; "Card Tracked" is admin-only.
function DiscoverTabs({ sections, role, news }) {
  const tabs = useMemo(() => {
    const t = []
    if (sections.includes('marketmovers')) t.push(['marketmovers', '📈 Market Movers'])
    if (sections.includes('community'))    t.push(['community', '👥 Community Activity'])
    if (sections.includes('community'))    t.push(['trending', '🔥 Most Collected Players'])
    if (sections.includes('newreleases'))  t.push(['newreleases', '🆕 New & Recent Sets'])
    if (sections.includes('news'))         t.push(['news', '📰 Hobby News'])
    return t
  }, [sections, role])

  const [active, setActive] = useState(tabs[0]?.[0])
  useEffect(() => {
    if (tabs.length && !tabs.some(([k]) => k === active)) setActive(tabs[0][0])
  }, [tabs, active])

  if (!tabs.length) return null
  const key = tabs.some(([k]) => k === active) ? active : tabs[0][0]

  return (
    <div style={{ marginBottom: '1.5rem' }}>
      <div role="tablist" aria-label="Discover" className="home-subtabs">
        {tabs.map(([k, label]) => (
          <button
            key={k} role="tab" aria-selected={key === k}
            className={`home-subtab ${key === k ? 'active' : ''}`}
            onClick={() => setActive(k)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="home-subtab-panel">
        {key === 'marketmovers' && <MarketMoversSection />}
        {key === 'community'    && <CommunitySection />}
        {key === 'trending'     && <TrendingPlayersSection />}
        {key === 'newreleases'  && <NewReleasesSection />}
        {key === 'news'         && <NewsSection news={news} />}
      </div>
    </div>
  )
}

export default function HomePage({ onNavigateToSport, onNavigateToTab }) {
  const { currentUser } = useAuth()
  const role    = currentUser?.role ?? 'guest'
  const owner   = currentUser?.owner ?? currentUser?.name ?? ''
  const sections = ROLE_HOME_SECTIONS[role] ?? ROLE_HOME_SECTIONS.guest
  const { announcements, tips, news, affiliates } = useSiteContent()

  return (
    <>
      <div className="home-banner">
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-4)', flexWrap: 'wrap' }}>
          <CardSparkyLogo size={48} onDark={true} />
          <div style={{ flex: '1 1 260px' }}>
            <h2 className="home-greeting">Welcome{currentUser?.name ? `, ${currentUser.name}` : ' to CardSparky'} 👋</h2>
            <p className="home-slogan">The Thrill of the Pull Starts Here. Track your collection, check prices, and follow the hobby.</p>
            <HeroStats isGuest={role === 'guest'} onNavigate={onNavigateToTab} />
          </div>
        </div>
      </div>

      {sections.includes('kpis')          && <StatsSection owner={owner} />}
      {sections.includes('continue')      && <ContinueSection onNavigate={onNavigateToSport} />}
      {sections.includes('quickaccess')   && <QuickAccessSection onNavigate={onNavigateToSport} />}
      {sections.includes('announcements') && <AnnouncementsSection announcements={announcements} />}
      <Deferred><DiscoverTabs sections={sections} role={role} news={news} /></Deferred>
      {sections.includes('newsletter')    && <NewsletterSection />}
      {sections.includes('tips')          && <RotatingTip tips={tips} />}
      {sections.includes('gettingstarted') && <GettingStartedSection onNavigate={onNavigateToTab} />}
      {sections.includes('whysignup')      && <WhySignUpSection />}
      {sections.includes('featuredaffiliate') && <FeaturedAffiliateSection affiliates={affiliates} />}
    </>
  )
}
