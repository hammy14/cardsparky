#!/usr/bin/env node
// Verify the Research endpoints post-#2088/#2086 by minting a valid admin token
// (same HMAC scheme as server.js signToken) and calling production. Confirms the
// status-model migration reads correctly end-to-end. JWT_SECRET must match prod.
import crypto from 'crypto'

const SECRET = process.env.JWT_SECRET
const BASE = process.env.VERIFY_BASE || 'https://cardsparky.com'
if (!SECRET) { console.error('JWT_SECRET required'); process.exit(1) }

function signToken(payload, ttl = 3600) {
  const now = Math.floor(Date.now() / 1000)
  const body = { ...payload, iat: now, exp: now + ttl }
  const data = Buffer.from(JSON.stringify(body)).toString('base64url')
  const sig = crypto.createHmac('sha256', SECRET).update(data).digest('base64url')
  return `${data}.${sig}`
}
const token = signToken({ uid: 0, owner: 'verify-bot', role: 'admin', plan: 'elite' })
const H = { Authorization: `Bearer ${token}` }
const db = 'tex7275_Baseball', table = 'BaseballSets'
// Known done-counts from the pre-migration dry run:
const EXPECT = { ct: 2209, st: 848, mb: 2697 }

async function get(path) {
  const r = await fetch(`${BASE}${path}`, { headers: H })
  const txt = await r.text()
  let j; try { j = JSON.parse(txt) } catch { j = txt.slice(0, 120) }
  return { status: r.status, j }
}

async function main() {
  console.log('Auth check (no token should 401):')
  console.log('  summary no-token ->', (await fetch(`${BASE}/api/${db}/summary/${table}`)).status)

  console.log('\n#2088 — Summary (relabeled buckets + progress counts):')
  const s = await get(`/api/${db}/summary/${table}`)
  console.log('  status', s.status)
  if (s.status === 200) {
    const labels = (s.j.byCardType || []).map(r => r.label)
    console.log('  byCardType labels:', JSON.stringify(labels), '(expect New/Completed, not 0/1)')
    console.log('  progress ct/st/mb:', s.j.progress?.ct, s.j.progress?.st, s.j.progress?.mb,
      '| expected', EXPECT.ct, EXPECT.st, EXPECT.mb,
      '=>', (Number(s.j.progress?.ct) === EXPECT.ct && Number(s.j.progress?.st) === EXPECT.st && Number(s.j.progress?.mb) === EXPECT.mb) ? 'MATCH ✓' : 'MISMATCH ✗')
  }

  console.log('\n#2088 — Set Finder rows (status cols should be numeric 0/1):')
  const f = await get(`/api/${db}/setfinder/${table}?perpage=3`)
  console.log('  status', f.status)
  if (f.status === 200 && f.j.rows?.length) {
    const r0 = f.j.rows[0]
    console.log('  row0 CardTypeStatus=', JSON.stringify(r0.CardTypeStatus), 'SetTypeStatus=', JSON.stringify(r0.SetTypeStatus), 'MFGBrandStatus=', JSON.stringify(r0.MFGBrandStatus), 'TCDB=', JSON.stringify(r0.TCDB))
  }

  console.log('\n#2088 — Set Editor KPI (done counts should equal migrated sums):')
  const e = await get(`/api/${db}/seteditor/${table}?fstatus=all&perpage=1`)
  console.log('  status', e.status)
  if (e.status === 200) {
    const k = e.j.kpi || {}
    console.log('  kpi cardTypeDone/setTypeDone/mfgBrandDone:', k.cardTypeDone, k.setTypeDone, k.mfgBrandDone,
      '=>', (Number(k.cardTypeDone) === EXPECT.ct && Number(k.setTypeDone) === EXPECT.st && Number(k.mfgBrandDone) === EXPECT.mb) ? 'MATCH ✓' : 'MISMATCH ✗')
  }

  console.log('\n#2088 — Year Summary (completion columns present):')
  const y = await get(`/api/${db}/yearsummary/${table}?perpage=2`)
  console.log('  status', y.status)
  if (y.status === 200 && y.j.rows?.length) {
    const r = y.j.rows[0]
    console.log('  row0 Year=', r.Year, 'cardTypeDone=', r.cardTypeDone, 'setTypeDone=', r.setTypeDone, 'mfgBrandDone=', r.mfgBrandDone)
  }

  console.log('\n#2086 — a few more research endpoints respond (no 500):')
  for (const ep of [`/api/${db}/numbers/${table}?perpage=1`, `/api/${db}/cardlist/${table}?perpage=1`, `/api/${db}/bulkprogress/${table}`]) {
    console.log('  ', ep, '->', (await get(ep)).status)
  }
}
main().catch(e => { console.error('FATAL', e.message); process.exit(1) })
