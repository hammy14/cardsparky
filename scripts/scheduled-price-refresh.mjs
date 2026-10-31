#!/usr/bin/env node
/**
 * Scheduled price refresh (#2072).
 *
 * Runs the existing bulk price refresh for an owner's mapped cards on a
 * schedule, WITHOUT an in-process timer on the web server (which is unreliable
 * across restarts and would double-run with multiple instances). Point your
 * host's scheduler at this script instead.
 *
 * It logs in to get a session token (the My Cards API now requires auth),
 * triggers POST /api/mycards/bulk-refresh-prices, and polls the job to finish.
 *
 * Env (set in the cron environment or a .env):
 *   API_BASE                 default http://localhost:3003
 *   REFRESH_ADMIN_EMAIL      admin login email (needs the 'elite'/admin tier)
 *   REFRESH_ADMIN_PASSWORD   admin login password
 *   REFRESH_OWNER            whose collection to refresh (admin may target any owner)
 *
 * Example (GoDaddy / cPanel cron, daily at 3am):
 *   0 3 * * *  cd /home/USER/cardsparky && node scripts/scheduled-price-refresh.mjs >> logs/price-refresh.log 2>&1
 */
import dotenv from 'dotenv'
dotenv.config({ path: process.env.ENV_PATH || '.env' })

const API_BASE = process.env.API_BASE || 'http://localhost:3003'
const EMAIL = process.env.REFRESH_ADMIN_EMAIL
const PASSWORD = process.env.REFRESH_ADMIN_PASSWORD
const OWNER = process.env.REFRESH_OWNER

const log = (...a) => console.log(new Date().toISOString(), ...a)
const sleep = ms => new Promise(r => setTimeout(r, ms))

async function main() {
  if (!EMAIL || !PASSWORD || !OWNER) {
    console.error('Missing REFRESH_ADMIN_EMAIL / REFRESH_ADMIN_PASSWORD / REFRESH_OWNER')
    process.exit(1)
  }

  // 1) Authenticate for a session token.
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

  // 2) Trigger the bulk refresh for the target owner's mapped cards.
  log(`Starting price refresh for owner "${OWNER}"…`)
  const startRes = await fetch(`${API_BASE}/api/mycards/bulk-refresh-prices`, {
    method: 'POST', headers: auth, body: JSON.stringify({ owner: OWNER }),
  })
  const start = await startRes.json().catch(() => ({}))
  if (!startRes.ok) { console.error('Refresh start failed:', start.error || startRes.status); process.exit(1) }
  if (!start.jobId) { log(start.message || 'Nothing to refresh.'); return }
  log(`Job ${start.jobId} started — ${start.total} mapped cards.`)

  // 3) Poll until done (cap the wait so a stuck job can't hang the cron).
  const deadline = Date.now() + 30 * 60 * 1000 // 30 min
  while (Date.now() < deadline) {
    await sleep(5000)
    const sRes = await fetch(`${API_BASE}/api/mycards/bulk-refresh-status/${start.jobId}?owner=${encodeURIComponent(OWNER)}`, { headers: auth })
    const s = await sRes.json().catch(() => ({}))
    if (!sRes.ok) { console.error('Status check failed:', s.error || sRes.status); break }
    log(`… ${s.processed ?? 0}/${s.total ?? start.total} processed, ${s.updated ?? 0} updated`)
    if (s.done) { log(`Done. Updated ${s.updated ?? 0} card(s), ${s.errors?.length ?? 0} error(s).`); return }
  }
  log('Stopped polling (timeout). The job may still finish server-side.')
}

main().catch(e => { console.error('FATAL', e.message); process.exit(1) })
