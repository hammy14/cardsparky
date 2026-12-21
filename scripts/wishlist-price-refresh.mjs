#!/usr/bin/env node
/**
 * Scheduled wishlist price refresh + alert check.
 *
 * Refreshes the "loose" market price of every mapped card on an owner's
 * wishlist and raises an in-app notification whenever an alert-enabled item
 * drops to/through its target price. Point your host's scheduler at this
 * script (same model as scripts/scheduled-price-refresh.mjs).
 *
 * Env (cron environment or a .env):
 *   API_BASE                 default http://localhost:3003
 *   REFRESH_ADMIN_EMAIL      admin login email
 *   REFRESH_ADMIN_PASSWORD   admin login password
 *   WISHLIST_OWNERS          comma-separated owners to refresh (admin targets any)
 *
 * Example (cPanel cron, daily at 4am):
 *   0 4 * * *  cd /home/USER/cardsparky && node scripts/wishlist-price-refresh.mjs >> logs/wishlist-refresh.log 2>&1
 */
import dotenv from 'dotenv'
dotenv.config({ path: process.env.ENV_PATH || '.env' })

const API_BASE = process.env.API_BASE || 'http://localhost:3003'
const EMAIL = process.env.REFRESH_ADMIN_EMAIL
const PASSWORD = process.env.REFRESH_ADMIN_PASSWORD
const OWNERS = (process.env.WISHLIST_OWNERS || '').split(',').map(s => s.trim()).filter(Boolean)

const log = (...a) => console.log(new Date().toISOString(), ...a)

async function main() {
  if (!EMAIL || !PASSWORD || !OWNERS.length) {
    console.error('Missing REFRESH_ADMIN_EMAIL / REFRESH_ADMIN_PASSWORD / WISHLIST_OWNERS')
    process.exit(1)
  }

  const loginRes = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  })
  const login = await loginRes.json().catch(() => ({}))
  if (!loginRes.ok || !login.token) {
    console.error('Login failed:', login.error || loginRes.status)
    process.exit(1)
  }
  const auth = { 'Content-Type': 'application/json', Authorization: `Bearer ${login.token}` }

  let totalTriggered = 0
  for (const owner of OWNERS) {
    const res = await fetch(`${API_BASE}/api/wishlist/refresh-prices`, {
      method: 'POST', headers: auth, body: JSON.stringify({ owner }),
    })
    const r = await res.json().catch(() => ({}))
    if (!res.ok) { console.error(`[${owner}] refresh failed:`, r.error || res.status); continue }
    totalTriggered += r.triggered || 0
    log(`[${owner}] checked ${r.checked ?? 0}, updated ${r.updated ?? 0}, alerts ${r.triggered ?? 0}`)
  }
  log(`Done. ${totalTriggered} new price alert(s) across ${OWNERS.length} owner(s).`)
}

main().catch(e => { console.error('FATAL', e.message); process.exit(1) })
