import { useEffect, useState, useCallback } from 'react'
import { API } from '../config/api'
import EmptyState from '../components/EmptyState'

const money = v => '$' + Number(v ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const whenText = ts => {
  if (!ts) return ''
  const d = new Date(ts)
  if (isNaN(d)) return ''
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) + ' · ' +
         d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

/**
 * Notifications center (task 2715). A full page for the price-alert
 * notifications surfaced in the header bell, with read/unread state and a
 * weekly collection digest preview. The digest content is live from
 * /api/mycards/digest; email delivery is intentionally not wired yet (no email
 * provider configured) — the opt-in below records intent locally and the page
 * previews exactly what the weekly email will contain once sending is enabled.
 */
export default function NotificationsPage({ owner, onNavigateToTab }) {
  const [notifs, setNotifs] = useState(null)
  const [digest, setDigest] = useState(null)
  const [busy, setBusy] = useState(false)
  const digestOptInKey = owner ? `cs_digest_optin_${owner}` : null
  const [digestOptIn, setDigestOptIn] = useState(() => (digestOptInKey ? localStorage.getItem(digestOptInKey) === '1' : false))

  const load = useCallback(() => {
    if (!owner) return
    fetch(`${API.WISHLIST}/notifications`).then(r => r.ok ? r.json() : []).then(d => setNotifs(Array.isArray(d) ? d : [])).catch(() => setNotifs([]))
    fetch(`${API.MYCARDS}/digest?owner=${encodeURIComponent(owner)}`).then(r => r.ok ? r.json() : null).then(d => setDigest(d)).catch(() => {})
  }, [owner])
  useEffect(() => { load() }, [load])

  const markOne = async id => {
    setNotifs(ns => ns.map(n => n.ID === id ? { ...n, is_read: 1 } : n))
    try { await fetch(`${API.WISHLIST}/notifications/${id}/read`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ owner }) }) } catch { /* optimistic */ }
  }
  const markAll = async () => {
    setBusy(true)
    setNotifs(ns => ns.map(n => ({ ...n, is_read: 1 })))
    try { await fetch(`${API.WISHLIST}/notifications/read-all`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ owner }) }) } catch { /* optimistic */ }
    finally { setBusy(false) }
  }
  const toggleOptIn = () => {
    const next = !digestOptIn
    setDigestOptIn(next)
    if (digestOptInKey) localStorage.setItem(digestOptInKey, next ? '1' : '0')
  }

  const unread = (notifs || []).filter(n => !n.is_read).length
  const v = digest?.value
  const change = v?.change
  const changeColor = change == null ? 'var(--text-muted)' : change > 0 ? 'var(--green)' : change < 0 ? 'var(--red)' : 'var(--text-muted)'

  return (
    <div className="notif-page">
      <div className="notif-head">
        <div>
          <h1>Notifications</h1>
          <p className="notif-sub">{unread > 0 ? `${unread} unread` : 'All caught up'}</p>
        </div>
        {unread > 0 && <button className="btn btn--secondary btn--sm" onClick={markAll} disabled={busy}>Mark all read</button>}
      </div>

      {/* Weekly collection digest preview */}
      <section className="notif-digest" aria-label="Weekly collection digest">
        <div className="notif-digest-head">
          <h2>📬 Weekly collection digest</h2>
          <label className="notif-optin">
            <input type="checkbox" checked={digestOptIn} onChange={toggleOptIn} />
            <span>Email me this weekly</span>
          </label>
        </div>
        {v ? (
          <div className="notif-digest-body">
            <div className="notif-digest-stat">
              <span className="notif-digest-label">Collection value {v.now != null ? 'now' : ''}</span>
              <span className="notif-digest-value">{v.now != null ? money(v.now) : '—'}</span>
            </div>
            <div className="notif-digest-stat">
              <span className="notif-digest-label">Change (last {digest.periodDays} days)</span>
              <span className="notif-digest-value" style={{ color: changeColor }}>
                {change == null ? 'Not enough history yet'
                  : `${change >= 0 ? '+' : ''}${money(change)}${v.changePct != null ? ` (${v.changePct >= 0 ? '+' : ''}${v.changePct.toFixed(1)}%)` : ''}`}
              </span>
            </div>
            <div className="notif-digest-stat">
              <span className="notif-digest-label">Wishlist cards that hit target</span>
              <span className="notif-digest-value">{digest.wishlistHits?.length || 0}</span>
            </div>
          </div>
        ) : (
          <p className="notif-sub">Building your first digest — value history accrues as prices refresh.</p>
        )}
        <p className="notif-digest-note">
          {digestOptIn
            ? 'You\u2019ll get this summary by email once weekly delivery is turned on. Until then it\u2019s previewed here.'
            : 'Preview of your weekly summary. Opt in above to receive it by email once delivery is enabled.'}
        </p>
      </section>

      {/* Notification list */}
      {notifs === null ? (
        <p className="notif-sub">Loading…</p>
      ) : notifs.length === 0 ? (
        <EmptyState
          icon="🔔"
          title="No notifications yet"
          message="Turn on a price alert from a Wishlist card and you'll be notified here when it hits your target."
          action={<button className="btn btn--primary btn--sm" onClick={() => onNavigateToTab?.('wishlist')}>Go to Wishlist</button>}
        />
      ) : (
        <ul className="notif-list">
          {notifs.map(n => (
            <li key={n.ID} className={`notif-item ${n.is_read ? '' : 'is-unread'}`}>
              <span className="notif-item-icon" aria-hidden="true">🔔</span>
              <button className="notif-item-main" onClick={() => { markOne(n.ID); onNavigateToTab?.('wishlist') }}>
                <span className="notif-item-title"><b>{n.Name}</b> hit your target</span>
                <span className="notif-item-meta">
                  Now {money(n.new_price)}{n.target_price != null ? ` · target ${money(n.target_price)}` : ''}
                  {n.old_price != null ? ` · was ${money(n.old_price)}` : ''}
                </span>
                <span className="notif-item-when">{whenText(n.created_at)}</span>
              </button>
              {!n.is_read && <button className="notif-item-read" onClick={() => markOne(n.ID)} aria-label="Mark as read" title="Mark as read">✓</button>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
