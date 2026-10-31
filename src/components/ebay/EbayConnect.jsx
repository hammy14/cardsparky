import { useState, useEffect, useCallback } from 'react'
import { API } from '../../config/api'
import { useAuth } from '../../context/AuthContext'

/**
 * eBay account connection banner.
 *
 * Each elite user connects their OWN eBay seller account via eBay's OAuth
 * consent flow (they log in on eBay's site, not here). Shows current
 * connection status and Connect / Disconnect controls.
 */
export default function EbayConnect() {
  const { currentUser } = useAuth()
  const owner = currentUser?.owner || currentUser?.name || ''

  const [status, setStatus] = useState(null) // { connected, ebayUsername, connectedAt }
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)

  const loadStatus = useCallback(async () => {
    if (!owner) { setLoading(false); return }
    try {
      const res = await fetch(`${API.BASE}/api/ebay/oauth/status?owner=${encodeURIComponent(owner)}`)
      const data = await res.json()
      setStatus(data)
    } catch {
      setStatus({ connected: false })
    } finally {
      setLoading(false)
    }
  }, [owner])

  useEffect(() => { loadStatus() }, [loadStatus])

  // Surface the result of the OAuth redirect (?ebayConnect=success|denied|error)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const result = params.get('ebayConnect')
    if (!result) return
    if (result === 'success') setMessage({ type: 'success', text: 'Your eBay account is connected.' })
    else if (result === 'denied') setMessage({ type: 'error', text: 'eBay connection was declined.' })
    else if (result === 'error') setMessage({ type: 'error', text: `eBay connection failed: ${params.get('reason') || 'unknown error'}` })
    // Clean the query string so the message doesn't persist on refresh.
    const url = new URL(window.location.href)
    url.searchParams.delete('ebayConnect')
    url.searchParams.delete('reason')
    window.history.replaceState({}, '', url.toString())
    loadStatus()
  }, [loadStatus])

  function handleConnect() {
    if (!owner) return
    // Full-page navigate to the server login route, which redirects to eBay's
    // consent page. eBay redirects back to our callback, which returns the
    // browser here with ?ebayConnect=success.
    window.location.href = `${API.BASE}/api/ebay/oauth/login?owner=${encodeURIComponent(owner)}`
  }

  async function handleDisconnect() {
    if (!owner) return
    setBusy(true)
    setMessage(null)
    try {
      const res = await fetch(`${API.BASE}/api/ebay/oauth/disconnect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ owner }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to disconnect')
      setMessage({ type: 'success', text: data.note || 'Disconnected from eBay.' })
      await loadStatus()
    } catch (err) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setBusy(false)
    }
  }

  const connected = status?.connected

  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      gap: '1rem', flexWrap: 'wrap',
      padding: '1rem 1.25rem', marginBottom: '1.5rem',
      background: connected ? 'rgba(3,194,82,0.06)' : 'rgba(2,113,235,0.06)',
      border: `1px solid ${connected ? 'rgba(3,194,82,0.3)' : 'rgba(2,113,235,0.25)'}`,
      borderRadius: 'var(--radius)',
    }}>
      <div>
        <div style={{ fontWeight: 600, color: 'var(--text)', marginBottom: '0.25rem' }}>
          {loading ? 'Checking eBay connection…'
            : connected ? '✓ eBay account connected'
            : '🔗 Connect your eBay seller account'}
        </div>
        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          {connected
            ? `${status.ebayUsername ? `Connected as ${status.ebayUsername}. ` : ''}You can push cards to your eBay listings.`
            : 'Log in with eBay to let CardSparky create and manage listings on your behalf. You will be redirected to eBay to sign in — CardSparky never sees your eBay password.'}
        </div>
        {message && (
          <div style={{
            marginTop: '0.5rem', fontSize: '0.8rem',
            color: message.type === 'success' ? 'var(--green)' : 'var(--red)',
          }}>
            {message.type === 'success' ? '✓' : '⚠️'} {message.text}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: '0.5rem' }}>
        {!loading && !connected && (
          <button
            onClick={handleConnect}
            disabled={!owner}
            style={{
              padding: '0.6rem 1.2rem', background: 'var(--blue)', color: 'white',
              border: 'none', borderRadius: 'var(--radius)', fontSize: '0.9rem',
              fontWeight: 600, cursor: owner ? 'pointer' : 'not-allowed', opacity: owner ? 1 : 0.6,
            }}
          >
            Connect eBay
          </button>
        )}
        {!loading && connected && (
          <button
            onClick={handleDisconnect}
            disabled={busy}
            style={{
              padding: '0.6rem 1.2rem', background: 'var(--gray-200)', color: 'var(--text)',
              border: '1px solid var(--border)', borderRadius: 'var(--radius)', fontSize: '0.9rem',
              fontWeight: 600, cursor: busy ? 'not-allowed' : 'pointer', opacity: busy ? 0.6 : 1,
            }}
          >
            {busy ? 'Disconnecting…' : 'Disconnect'}
          </button>
        )}
      </div>
    </div>
  )
}
