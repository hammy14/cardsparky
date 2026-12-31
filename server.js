import express from 'express'
import mysql from 'mysql2/promise'
import cors from 'cors'
import dotenv from 'dotenv'
import bcrypt from 'bcrypt'
import crypto from 'crypto'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import multer from 'multer'
import ebayAdvancedRoutes from './routes/ebayAdvanced.js'
import ebayTasks888_895Routes from './routes/ebayTasks888_895.js'
import mobileRoutes, { setMobileWishlistPool } from './routes/mobile.js'
import { createWishlistRouter } from './routes/wishlist.js'
import { createMarketplaceRouter } from './routes/marketplace.js'
import { createCommunityForumRouter } from './routes/community-forum.js'
import { createCatalogSyncRouter } from './routes/catalogSync.js'
import { createCatalogImportRouter, refreshCatalogCard } from './routes/catalogImport.js'

// sport label (lowercased) -> { db, table } for the per-sport set catalogs,
// used to compute real set-completion % from the research databases.
// (SPORT_MAP is imported from ./src/config/sports.js below.)
const buildSportDb = () => { const m = {}; for (const s of SPORT_MAP) m[s.label.toLowerCase()] = { db: s.db, table: s.table }; return m }
// Single source of truth for the category->db/table map (shared with the
// frontend). Used to derive the server-side table/db allow-lists.
import { VALID_SET_TABLES as SPORT_SET_TABLES, SPORT_MAP } from './src/config/sports.js'

// Load environment variables
// Try production path first, then fall back to .env.development for local dev
const productionEnvPath = process.env.ENV_PATH || '.env'
dotenv.config({ path: productionEnvPath })
// Also load .env.development to pick up local dev overrides (PORT, etc.)
if (!process.env.NODE_ENV || process.env.NODE_ENV === 'development') {
  dotenv.config({ path: '.env.development' })
}

const app = express()

// ── CORS Configuration ────────────────────────────────────────────────────────
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://localhost:5174').split(',').map(s => s.trim())

// Manual CORS middleware
app.use((req, res, next) => {
  const origin = req.get('origin')
  // Allow if no origin (same-origin requests) or if origin is in allowed list
  if (!origin || ALLOWED_ORIGINS.includes(origin)) {
    res.set('Access-Control-Allow-Origin', origin || '*')
    res.set('Access-Control-Allow-Credentials', 'true')
    res.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH')
    res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With')
    res.set('Access-Control-Max-Age', '86400')
  }
  // Always respond to OPTIONS requests
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200)
  }
  next()
})

app.use(express.json({ limit: '25mb' })) // headroom for large Set Finder CSV imports

// ── Card image uploads (task 2714) ─────────────────────────────────────────
// Uploaded card images live in <appdir>/uploads/cards and are served as public
// HTTPS files at /api/uploads/cards/<file>. The API is proxied under
// cardsparky.com/api and the /api auth middleware lets anonymous requests
// through, so these URLs are publicly fetchable (required by eBay listing and
// by <img> tags/crawlers) with no separate host/CDN. Filenames are random
// hashes, so the files are safe to cache immutably. Served *before* the
// no-store /api middleware below so static files keep their own cache headers
// and short-circuit the dynamic no-cache path. The dir persists across deploys
// (the backend rsync syncs only server.js/routes/src, never uploads/).
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const UPLOADS_DIR = path.join(__dirname, 'uploads', 'cards')
fs.mkdirSync(UPLOADS_DIR, { recursive: true })
const UPLOAD_PUBLIC_BASE = (process.env.SITE_BASE_URL || 'https://cardsparky.com').replace(/\/$/, '')
app.use('/api/uploads', express.static(path.join(__dirname, 'uploads'), {
  maxAge: '365d',
  immutable: true,
  fallthrough: true, // a missing file falls through to the 404 path, not an error
  index: false,
  dotfiles: 'ignore',
}))

// Accept a single image, store it on disk under a random hashed name, cap size.
const UPLOAD_EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }
const uploadImage = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOADS_DIR),
    filename: (req, file, cb) => cb(null, `${crypto.randomBytes(16).toString('hex')}.${UPLOAD_EXT[file.mimetype] || 'bin'}`),
  }),
  limits: { fileSize: 8 * 1024 * 1024, files: 1 }, // 8 MB is comfortably above a phone photo
  fileFilter: (req, file, cb) => cb(null, Boolean(UPLOAD_EXT[file.mimetype])),
}).single('image')

// ── No-cache for dynamic API responses ─────────────────────────────────────────
// Express auto-generates a (weak) ETag for JSON responses but sets no
// Cache-Control header. A response with an ETag and no Cache-Control is
// eligible for the browser's *heuristic* caching: the browser may reuse the
// cached copy without revalidating for a while. That caused a real bug where a
// card's price change (e.g. saved as 11.50) persisted in the DB, but the
// Individual Cards page kept showing the previously cached value (33.57) on
// refresh because the browser served a stale /api/mycards/individual response
// instead of refetching. These endpoints are all live, per-user data that
// must never be cached, so force revalidation and drop the ETag entirely.
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')
  res.set('Pragma', 'no-cache')
  res.set('Expires', '0')
  next()
})

// ── eBay Marketplace Account Deletion/Closure Notifications ────────────────────
// Mandatory compliance endpoint: every eBay production keyset must either
// subscribe to these notifications or apply for an exemption, or eBay disables
// the keyset. Since CardSparky's schema (ebay_orders: buyerId/buyerUsername)
// is designed to persist eBay user data, we comply by subscribing rather than
// claiming the "not persisting data" exemption.
//
// Setup: in the eBay Developer Portal (developer.ebay.com/my/keys), under the
// Production keyset's Notifications settings, register:
//   Endpoint URL:        https://cardsparky.com/api/ebay/deletion-notification
//   Verification Token:  value of EBAY_DELETION_VERIFICATION_TOKEN (below)
// eBay immediately sends a GET with ?challenge_code=... to validate the
// endpoint, then later sends real POST notifications when a user requests
// account deletion. Docs: https://developer.ebay.com/develop/guides-v2/marketplace-user-account-deletion
const EBAY_DELETION_ENDPOINT = process.env.EBAY_DELETION_ENDPOINT || 'https://cardsparky.com/api/ebay/deletion-notification'
const EBAY_DELETION_VERIFICATION_TOKEN = process.env.EBAY_DELETION_VERIFICATION_TOKEN

app.get('/api/ebay/deletion-notification', (req, res) => {
  const { challenge_code } = req.query
  if (!challenge_code) {
    return res.status(400).json({ error: 'Missing challenge_code' })
  }
  if (!EBAY_DELETION_VERIFICATION_TOKEN) {
    console.error('[eBay Deletion Notification] EBAY_DELETION_VERIFICATION_TOKEN is not set - cannot answer challenge')
    return res.status(500).json({ error: 'Verification token not configured' })
  }
  // eBay-mandated hash: SHA-256 of challengeCode + verificationToken + endpoint,
  // concatenated in exactly that order, using the exact registered endpoint URL.
  const hash = crypto.createHash('sha256')
  hash.update(challenge_code)
  hash.update(EBAY_DELETION_VERIFICATION_TOKEN)
  hash.update(EBAY_DELETION_ENDPOINT)
  const challengeResponse = hash.digest('hex')
  res.status(200).json({ challengeResponse })
})

app.post('/api/ebay/deletion-notification', async (req, res) => {
  try {
    const { metadata, notification } = req.body || {}
    const topic = metadata?.topic
    const notificationId = notification?.notificationId
    const userId = notification?.data?.userId
    const username = notification?.data?.username

    if (topic !== 'MARKETPLACE_ACCOUNT_DELETION') {
      console.warn('[eBay Deletion Notification] Unexpected topic:', topic)
      return res.sendStatus(200) // still ack so eBay doesn't retry indefinitely
    }

    console.log(`[eBay Deletion Notification] Received deletion request - notificationId=${notificationId} userId=${userId} username=${username}`)

    // Purge any eBay-sourced data tied to this user from our own tables.
    // ebay_orders was the only table designed to persist eBay user identifiers
    // (buyerId / buyerUsername), but it was never populated and was removed in
    // the Dec 2026 DB audit as a vestigial table. CardSparky fetches eBay
    // orders live and does not retain eBay buyer PII, so there is normally
    // nothing to purge; we still attempt the delete in case the table is
    // reintroduced, and treat "table doesn't exist" as a clean no-op.
    if (userId && pools['IndCards']) {
      try {
        await pools['IndCards'].query(
          'DELETE FROM ebay_orders WHERE buyerId = ? OR buyerUsername = ?',
          [userId, username || null]
        )
      } catch (dbErr) {
        // ER_NO_SUCH_TABLE (1146): the vestigial table is gone and we persist
        // no eBay buyer PII, so there is nothing to purge - not an error.
        if (dbErr.code !== 'ER_NO_SUCH_TABLE' && dbErr.errno !== 1146) {
          // Log but still acknowledge - eBay disables the keyset if we don't
          // return 2xx within 24h, and retrying won't fix a query/schema error.
          console.error('[eBay Deletion Notification] Failed to purge buyer data:', dbErr.message)
        }
      }
    }

    // 200/201/202/204 are all acceptable acknowledgements.
    res.sendStatus(204)
  } catch (err) {
    console.error('[eBay Deletion Notification] Handler error:', err.message)
    // Still ack with 2xx where possible is not appropriate here since we don't
    // know the notification was processed; let it fail so eBay retries.
    res.status(500).json({ error: err.message })
  }
})

const pools = {}
// One pool per database. With ~29 databases an unbounded pool could blow past
// the GoDaddy MySQL connection cap under load, so cap each pool and queue
// overflow instead of opening unlimited connections. Tunable via DB_CONN_LIMIT.
const DB_CONN_LIMIT = parseInt(process.env.DB_CONN_LIMIT) || 3
process.env.DB_NAMES.split(',').forEach(db => {
  const trimmedDb = db.trim()
  pools[trimmedDb] = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
    database: trimmedDb,
    waitForConnections: true,
    connectionLimit: DB_CONN_LIMIT,
    queueLimit: 0,
  })
  // Add alias for common database names (e.g., 'Auth' for 'tex7275_Auth')
  if (trimmedDb.includes('_Auth')) {
    pools['Auth'] = pools[trimmedDb]
  }
  if (trimmedDb.includes('_IndCards')) {
    pools['IndCards'] = pools[trimmedDb]
  }
})

// ── Authentication / authorization ──────────────────────────────────────────
// CardSparky previously had NO server-side auth: research writes were open to
// anyone and every /api/mycards/* route trusted a client-supplied "owner"
// string (IDOR). We now issue a compact signed token at login (HMAC-SHA256
// over the payload, JWT-style, using JWT_SECRET — no extra dependency) and:
//   • verify it on every /api request (invalid/expired token → 401; no token
//     → anonymous, so public pages keep working),
//   • require an admin token for the research catalog endpoints,
//   • require a logged-in token for /api/mycards and force the owner to come
//     from the token (non-admins can only ever touch their own collection),
//   • lock the user-management endpoints to admins.
const AUTH_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me'
const AUTH_TTL_SEC = (() => {
  const raw = String(process.env.JWT_EXPIRES_IN || '8h').trim()
  const m = raw.match(/^(\d+)\s*([smhd])?$/i)
  if (!m) return 8 * 3600
  const n = parseInt(m[1], 10)
  const unit = (m[2] || 's').toLowerCase()
  return n * ({ s: 1, m: 60, h: 3600, d: 86400 }[unit] || 1)
})()

function signToken(payload, ttlSec = AUTH_TTL_SEC) {
  const now = Math.floor(Date.now() / 1000)
  const body = { ...payload, iat: now, exp: now + ttlSec }
  const data = Buffer.from(JSON.stringify(body)).toString('base64url')
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(data).digest('base64url')
  return `${data}.${sig}`
}
function verifyToken(token) {
  if (!token || typeof token !== 'string' || token.indexOf('.') < 0) return null
  const [data, sig] = token.split('.')
  if (!data || !sig) return null
  const expected = crypto.createHmac('sha256', AUTH_SECRET).update(data).digest('base64url')
  const a = Buffer.from(sig), b = Buffer.from(expected)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null
  let body
  try { body = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) } catch { return null }
  if (!body.exp || body.exp < Math.floor(Date.now() / 1000)) return null
  return body
}
function getBearer(req) {
  const h = req.get('authorization') || ''
  const m = h.match(/^Bearer\s+(.+)$/i)
  return m ? m[1].trim() : null
}

// Attach req.auth from a valid bearer token. Anonymous requests (no token) are
// allowed through so public/customer pages still work; only a *present but
// invalid/expired* token is rejected.
app.use('/api', (req, res, next) => {
  const token = getBearer(req)
  if (!token) { req.auth = null; return next() }
  const payload = verifyToken(token)
  if (!payload) return res.status(401).json({ error: 'Session expired — please sign in again.', code: 'AUTH_EXPIRED' })
  req.auth = {
    uid: payload.uid ?? null,
    owner: payload.owner || '',
    role: payload.role || 'user',
    plan: payload.plan || 'explorer',
  }
  next()
})
function requireAuth(req, res, next) {
  if (!req.auth) return res.status(401).json({ error: 'Sign in required.', code: 'AUTH_REQUIRED' })
  next()
}
function requireAdmin(req, res, next) {
  if (!req.auth) return res.status(401).json({ error: 'Sign in required.', code: 'AUTH_REQUIRED' })
  if (req.auth.role !== 'admin') return res.status(403).json({ error: 'Admin access required.', code: 'ADMIN_REQUIRED' })
  next()
}

// Admin-only guard for the research catalog endpoints. One matcher covers all
// of /api/:db/<research-op>/... (reads + writes) so the whole admin workbench
// is protected without annotating ~20 routes individually. Customer-facing
// /setexplorer and the hardened read-only /query are intentionally excluded.
const RESEARCH_OPS = 'summary|numbers|cardtype|settype|mfgbrand|seteditor|setfinder|setcards|research-panel|yearsummary|cardlist|research|bulkprogress'
const RESEARCH_GUARD_RE = new RegExp(`^(?:/api)?/[^/]+/(?:${RESEARCH_OPS})(?:/|$)`)
app.use('/api', (req, res, next) => {
  if (RESEARCH_GUARD_RE.test(req.path)) return requireAdmin(req, res, next)
  next()
})

// My Cards: must be signed in, and the owner is taken from the token — never
// from the client — so a user can only ever read/modify their own cards. An
// admin may optionally target another owner via the usual query/body param.
// Express 5 makes req.query a read-only getter, so assigning req.query.owner is
// silently dropped — which broke every owner-scoped GET (owner came back empty
// -> "owner required"). Shadow the whole query object on the request instance
// (and set the mutable body) so handlers see the token-forced owner. Admins may
// still target another owner by passing an explicit owner; others are forced.
function forceOwnerFromToken(req) {
  const isAdmin = req.auth?.role === 'admin'
  const tokenOwner = req.auth?.owner || ''
  const q = { ...req.query }
  if (isAdmin) { if (q.owner == null || q.owner === '') q.owner = tokenOwner }
  else { q.owner = tokenOwner }
  Object.defineProperty(req, 'query', { value: q, writable: true, configurable: true, enumerable: true })
  if (req.body && typeof req.body === 'object') {
    if (isAdmin) { if (req.body.owner == null) req.body.owner = tokenOwner }
    else { req.body.owner = tokenOwner }
  }
}

app.use('/api/mycards', requireAuth, (req, res, next) => { forceOwnerFromToken(req); next() })

// ── Card image upload (task 2714) ──────────────────────────────────────────
// POST multipart/form-data with field `image` (and optional `cardId`). Stores
// the file and returns a public HTTPS URL. If cardId is given, the image is
// also saved onto that card's ImageUrl (scoped to the signed-in owner, so a
// user can only ever set images on their own cards). Requires auth.
app.post('/api/upload', requireAuth, (req, res) => {
  uploadImage(req, res, async (err) => {
    if (err) {
      const msg = err.code === 'LIMIT_FILE_SIZE' ? 'Image is too large (max 8 MB).' : 'Upload failed.'
      return res.status(400).json({ error: msg })
    }
    if (!req.file) return res.status(400).json({ error: 'Please choose a JPG, PNG, WEBP, or GIF image.' })
    const url = `${UPLOAD_PUBLIC_BASE}/api/uploads/cards/${req.file.filename}`
    const cardId = req.body?.cardId
    const owner = req.auth?.owner || ''
    if (cardId && owner && pools['IndCards']) {
      try {
        await pools['IndCards'].query(
          'UPDATE CardValue SET ImageUrl = ? WHERE ID = ? AND LOWER(Owner) = LOWER(?)',
          [url, cardId, owner]
        )
      } catch (e) {
        // The upload itself succeeded; surface the URL even if the card update
        // fails so the client can still use/save it.
        return res.json({ url, cardId, saved: false, warning: 'Image uploaded but could not be attached to the card.' })
      }
      return res.json({ url, cardId, saved: true })
    }
    res.json({ url })
  })
})

// ── Test ──────────────────────────────────────────────────────────────────────
app.get('/api/:db/test', async (req, res) => {
  const { db } = req.params
  try {
    await pools[db].query('SELECT 1')
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Debug CORS ─────────────────────────────────────────────────────────────────
app.get('/api/debug/cors', (req, res) => {
  res.json({
    allowedOrigins: ALLOWED_ORIGINS,
    requestOrigin: req.get('origin'),
    corsHeaders: {
      'Access-Control-Allow-Origin': res.get('Access-Control-Allow-Origin'),
      'Access-Control-Allow-Credentials': res.get('Access-Control-Allow-Credentials'),
    }
  })
})

// ── Research / set-catalog routes ───────────────────────────────────────────
// The `:table` (and `:db`) params are interpolated into SQL, so allow-list them
// against the known set-catalog tables/databases to prevent injection. Both
// lists are DERIVED from the shared category map (src/config/sports.js) so the
// server can never drift from the frontend — add a sport in one place.
const VALID_SET_TABLES = new Set(SPORT_SET_TABLES)
// Allow-list the :db param the same way as :table (#2083). `db` isn't
// interpolated into SQL (it only selects a connection pool), but validating it
// centrally rejects unknown databases up front with a clear 400 instead of
// relying on each handler's own `if (!pools[db])` check.
app.param('db', (req, res, next, db) => {
  if (!pools[db]) return res.status(400).json({ error: 'Unknown database' })
  next()
})
app.param('table', (req, res, next, table) => {
  if (!VALID_SET_TABLES.has(table)) return res.status(400).json({ error: 'Unknown table' })
  next()
})

// ── Shared research helpers (#2086) ──────────────────────────────────────────
// Parse page/perpage into {page, limit, offset} consistently (caps at 200).
// `def` preserves each endpoint's historical default page size.
function rpaginate(query, def = 50, max = 200) {
  const page = Math.max(1, parseInt(query.page) || 1)
  const limit = Math.min(parseInt(query.perpage) || def, max)
  return { page, limit, offset: (page - 1) * limit }
}

// ── Summary ───────────────────────────────────────────────────────────────────
app.get('/api/:db/summary/:table', async (req, res) => {
  const { db, table } = req.params
  try {
    const p = pools[db]
    const [[categories], [bySetType], [byCardType], [byPassFail], [byMfgBrand], [byCardType2], [byCardList], [progress]] = await Promise.all([
      p.query(`SELECT Category, SUM(PriceInfo) AS PriceInfo, COUNT(*) AS TotalSets, SUM(CardList) AS CardList, SUM(TotalCards) AS TotalCards, SUM(TotalValue) AS TotalValue, SUM(NoValue) AS NoValue FROM \`${table}\` GROUP BY Category ORDER BY Category`),
      p.query(`SELECT CASE WHEN SetTypeStatus=1 THEN 'Completed' ELSE 'New' END AS label, COUNT(CASE WHEN PriceInfo=0 THEN 1 END) AS pi0, COUNT(CASE WHEN PriceInfo=1 THEN 1 END) AS pi1, COUNT(*) AS total FROM \`${table}\` GROUP BY SetTypeStatus ORDER BY SetTypeStatus`),
      p.query(`SELECT CASE WHEN CardTypeStatus=1 THEN 'Completed' ELSE 'New' END AS label, COUNT(CASE WHEN PriceInfo=0 THEN 1 END) AS pi0, COUNT(CASE WHEN PriceInfo=1 THEN 1 END) AS pi1, COUNT(*) AS total FROM \`${table}\` GROUP BY CardTypeStatus ORDER BY CardTypeStatus`),
      p.query(`SELECT PassFail AS label, COUNT(CASE WHEN PriceInfo=0 THEN 1 END) AS pi0, COUNT(CASE WHEN PriceInfo=1 THEN 1 END) AS pi1, COUNT(*) AS total FROM \`${table}\` GROUP BY PassFail ORDER BY PassFail`),
      p.query(`SELECT CASE WHEN MFGBrandStatus=1 THEN 'Completed' ELSE 'New' END AS label, COUNT(CASE WHEN PriceInfo=0 THEN 1 END) AS pi0, COUNT(CASE WHEN PriceInfo=1 THEN 1 END) AS pi1, COUNT(*) AS total FROM \`${table}\` GROUP BY MFGBrandStatus ORDER BY MFGBrandStatus`),
      p.query(`SELECT COALESCE(CardType,'(Unspecified)') AS label, COUNT(CASE WHEN PriceInfo=0 THEN 1 END) AS pi0, COUNT(CASE WHEN PriceInfo=1 THEN 1 END) AS pi1, COUNT(*) AS total FROM \`${table}\` GROUP BY COALESCE(CardType,'(Unspecified)') ORDER BY total DESC`),
      p.query(`SELECT CardList AS label, COUNT(CASE WHEN PriceInfo=0 THEN 1 END) AS pi0, COUNT(CASE WHEN PriceInfo=1 THEN 1 END) AS pi1, COUNT(*) AS total FROM \`${table}\` GROUP BY CardList ORDER BY total DESC`),
      // Completion progress for each Set Finder / TCDB flag (checkbox) across all sets.
      p.query(`SELECT COUNT(*) AS total,
                 SUM(MFGBrandStatus) AS mb,
                 SUM(CardTypeStatus) AS ct,
                 SUM(SetTypeStatus) AS st,
                 SUM(CASE WHEN CardList=1 THEN 1 ELSE 0 END) AS list,
                 SUM(CASE WHEN TCDB=1 THEN 1 ELSE 0 END) AS tcdb,
                 SUM(CASE WHEN PriceInfo=1 THEN 1 ELSE 0 END) AS price,
                 SUM(CASE WHEN PassFail IN ('Pass','PassPrice','PassPrice0','Complete') THEN 1 ELSE 0 END) AS passed,
                 SUM(CASE WHEN ReleaseDate IS NOT NULL THEN 1 ELSE 0 END) AS releasedate
               FROM \`${table}\``),
    ])
    res.json({ categories, bySetType, byCardType, byPassFail, byMfgBrand, byCardType2, byCardList, progress: progress[0] })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Numbers Update ────────────────────────────────────────────────────────────
app.get('/api/:db/numbers/:table', async (req, res) => {
  const { db, table } = req.params
  const { page = 1, perpage = 100, fpriceinfo = '', fcards = '', fpassfail = '', fsearch = '' } = req.query
  const limit = Math.min(parseInt(perpage), 200)
  const offset = (parseInt(page) - 1) * limit
  const where = []
  const params = []
  if (fpriceinfo === '1') { where.push('PriceInfo = ?'); params.push(1) }
  if (fpriceinfo === '0') { where.push('(PriceInfo = 0 OR PriceInfo IS NULL)') }
  if (fcards === '0')     { where.push('TotalCards = 0') }
  if (fcards === 'gt0')   { where.push('TotalCards > 0') }
  const passfailOpts = ['Pass','Fail','PassPrice','PassPrice0','Complete','Duplicate','Error']
  if (fpassfail && passfailOpts.includes(fpassfail)) { where.push('PassFail = ?'); params.push(fpassfail) }
  if (fsearch) { where.push('SetName LIKE ?'); params.push(`%${fsearch}%`) }
  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''
  try {
    const [[rows], [countResult], [kpiResult]] = await Promise.all([
      pools[db].query(`SELECT id, SetName, PriceInfo, TotalValue, TotalCards, Memorabilia, Rookie, Autograph, Serial, PassFail, Link FROM \`${table}\` ${whereSql} ORDER BY SetName ASC LIMIT ? OFFSET ?`, [...params, limit, offset]),
      pools[db].query(`SELECT COUNT(*) AS total FROM \`${table}\` ${whereSql}`, params),
      pools[db].query(`SELECT COUNT(*) AS totalSets, SUM(CASE WHEN PriceInfo = 1 THEN 1 ELSE 0 END) AS priceComplete, SUM(CASE WHEN PassFail = 'Pass' OR PassFail = 'PassPrice' OR PassFail = 'PassPrice0' OR PassFail = 'Complete' THEN 1 ELSE 0 END) AS passed, SUM(CASE WHEN PassFail = 'Fail' OR PassFail = 'Error' THEN 1 ELSE 0 END) AS failed, SUM(CASE WHEN PassFail IS NULL OR PassFail = '' THEN 1 ELSE 0 END) AS unset, SUM(TotalCards) AS totalCards FROM \`${table}\``),
    ])
    res.json({ rows, total: countResult[0].total, kpi: kpiResult[0], page: parseInt(page), perpage: limit })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// (Removed, #2080) POST /numbers/:table/:id — superseded by /research/:table/batch
// (endpoint:'numbers'), which NumbersUpdate.jsx now calls and which also handles
// the PassFail='Duplicate' delete.

// ── Card Type Update ──────────────────────────────────────────────────────────
app.get('/api/:db/cardtype/:table', async (req, res) => {
  const { db, table } = req.params
  const { page = 1, perpage = 50, fsearch = '', fstatus = 'New', fcardtype = '' } = req.query
  const limit = Math.min(parseInt(perpage), 200)
  const offset = (parseInt(page) - 1) * limit
  const where = []
  const params = []
  if (fstatus && ['New','Completed'].includes(fstatus)) { where.push('CardTypeStatus = ?'); params.push(fstatus === 'Completed' ? 1 : 0) }
  if (fcardtype && ['Base','Parallel','Insert'].includes(fcardtype)) { where.push('CardType = ?'); params.push(fcardtype) }
  if (fsearch) { where.push('SetName LIKE ?'); params.push(`%${fsearch}%`) }
  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''
  try {
    const [[rows], [countResult], [typeCounts]] = await Promise.all([
      pools[db].query(`SELECT id, SetName, CardType, ParallelInsertVariation, InsertName, TotalCards, CardTypeStatus, Link FROM \`${table}\` ${whereSql} ORDER BY SetName ASC LIMIT ? OFFSET ?`, [...params, limit, offset]),
      pools[db].query(`SELECT COUNT(*) AS total FROM \`${table}\` ${whereSql}`, params),
      pools[db].query(`SELECT CardType, COUNT(*) AS cnt FROM \`${table}\` ${whereSql} GROUP BY CardType`, params),
    ])
    res.json({ rows, total: countResult[0].total, typeCounts, page: parseInt(page), perpage: limit })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// (Removed, #2080) POST /cardtype/:table/:id — dead code (its update tab was
// removed; Set Editor edits these fields via /research/:table/batch).

// ── Set Type Update ──────────────────────────────────────────────────────────
app.get('/api/:db/settype/:table', async (req, res) => {
  const { db, table } = req.params
  const { page = 1, perpage = 50, fsearch = '', fstatus = 'New', fsettype = '', fcategory = '' } = req.query
  const limit = Math.min(parseInt(perpage), 200)
  const offset = (parseInt(page) - 1) * limit
  const where = []
  const params = []
  if (fstatus && ['New','Completed'].includes(fstatus)) { where.push('SetTypeStatus = ?'); params.push(fstatus === 'Completed' ? 1 : 0) }
  if (fsearch) { where.push('SetName LIKE ?'); params.push(`%${fsearch}%`) }
  if (fsettype) { where.push('SetType = ?'); params.push(fsettype) }
  if (fcategory) { where.push('Category = ?'); params.push(fcategory) }
  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''
  try {
    const [[rows], [countResult], [setTypeCounts], [categoryCounts], [distinctSetTypes], [distinctCategories]] = await Promise.all([
      pools[db].query(`SELECT id, SetName, SetType, Category, SetTypeStatus, Link FROM \`${table}\` ${whereSql} ORDER BY SetName ASC LIMIT ? OFFSET ?`, [...params, limit, offset]),
      pools[db].query(`SELECT COUNT(*) AS total FROM \`${table}\` ${whereSql}`, params),
      pools[db].query(`SELECT SetType, COUNT(*) AS cnt FROM \`${table}\` ${whereSql} GROUP BY SetType ORDER BY cnt DESC`, params),
      pools[db].query(`SELECT Category, COUNT(*) AS cnt FROM \`${table}\` ${whereSql} GROUP BY Category ORDER BY cnt DESC`, params),
      pools[db].query(`SELECT DISTINCT SetType FROM \`${table}\` WHERE SetType IS NOT NULL AND SetType != '' ORDER BY SetType`),
      pools[db].query(`SELECT DISTINCT Category FROM \`${table}\` WHERE Category IS NOT NULL AND Category != '' ORDER BY Category`),
    ])
    res.json({ rows, total: countResult[0].total, setTypeCounts, categoryCounts, distinctSetTypes, distinctCategories, page: parseInt(page), perpage: limit })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// (Removed, #2080) POST /settype/:table/:id — dead code (edited via /research/:table/batch).

// ── MFG Brand Update ─────────────────────────────────────────────────────────
app.get('/api/:db/mfgbrand/:table', async (req, res) => {
  const { db, table } = req.params
  const { page = 1, perpage = 100, fsearch = '', fstatus = 'New', fmanufacturer = '', fbrand = '' } = req.query
  const limit = Math.min(parseInt(perpage), 200)
  const offset = (parseInt(page) - 1) * limit
  const where = []
  const params = []
  if (fstatus && ['New','Completed'].includes(fstatus)) { where.push('MFGBrandStatus = ?'); params.push(fstatus === 'Completed' ? 1 : 0) }
  if (fsearch) { where.push('SetName LIKE ?'); params.push(`%${fsearch}%`) }
  if (fmanufacturer) { where.push('Manufacturer = ?'); params.push(fmanufacturer) }
  if (fbrand) { where.push('Brand = ?'); params.push(fbrand) }
  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''
  try {
    const [[rows], [countResult], [mfgCounts], [brandCounts], [distinctMfg], [distinctBrands], [pairs]] = await Promise.all([
      pools[db].query(`SELECT id, SetName, Manufacturer, Brand, TotalCards, MFGBrandStatus, Link FROM \`${table}\` ${whereSql} ORDER BY SetName ASC LIMIT ? OFFSET ?`, [...params, limit, offset]),
      pools[db].query(`SELECT COUNT(*) AS total FROM \`${table}\` ${whereSql}`, params),
      pools[db].query(`SELECT Manufacturer, COUNT(*) AS cnt FROM \`${table}\` ${whereSql} GROUP BY Manufacturer ORDER BY cnt DESC`, params),
      pools[db].query(`SELECT Brand, COUNT(*) AS cnt FROM \`${table}\` ${whereSql} GROUP BY Brand ORDER BY cnt DESC`, params),
      pools[db].query(`SELECT DISTINCT Manufacturer FROM \`${table}\` WHERE Manufacturer IS NOT NULL AND Manufacturer != '' ORDER BY Manufacturer`),
      pools[db].query(`SELECT DISTINCT Brand FROM \`${table}\` WHERE Brand IS NOT NULL AND Brand != '' ORDER BY Brand`),
      pools[db].query(`SELECT Manufacturer, Brand, COUNT(*) AS cnt FROM \`${table}\` WHERE Manufacturer IS NOT NULL AND Manufacturer != '' AND Brand IS NOT NULL AND Brand != '' GROUP BY Manufacturer, Brand ORDER BY cnt DESC LIMIT 20`),
    ])
    res.json({ rows, total: countResult[0].total, mfgCounts, brandCounts, distinctMfg, distinctBrands, pairs, page: parseInt(page), perpage: limit })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// (Removed, #2080) POST /mfgbrand/:table/:id — dead code (edited via /research/:table/batch).

// ── Batch Bulk Update (Task 1808) ────────────────────────────────────────────
// Accepts array of updates and executes them in a single transaction
app.post('/api/:db/research/:table/batch', async (req, res) => {
  const { db, table } = req.params
  const { updates, endpoint } = req.body
  // updates: [{ id, column, value }, ...]
  if (!Array.isArray(updates) || updates.length === 0) {
    return res.status(400).json({ error: 'updates array required' })
  }
  if (updates.length > 500) {
    return res.status(400).json({ error: 'Maximum 500 updates per batch' })
  }

  // Determine allowed columns based on endpoint type
  const allowedCols = {
    numbers: ['PriceInfo','TotalValue','TotalCards','Memorabilia','Rookie','Autograph','Serial','PassFail'],
    cardtype: ['CardType','ParallelInsertVariation','InsertName','TotalCards','CardTypeStatus'],
    settype: ['SetType','Category','SetTypeStatus'],
    mfgbrand: ['Manufacturer','Brand','TotalCards','MFGBrandStatus'],
    cardlist: ['CardList','TotalCards'],
    // Set Finder's combined inline editor: Numbers Update + Card List Update +
    // Set Editor (Card Type / Set Type / Mfg Brand) fields in one save, so a
    // set can be fully curated from a single expand without tab-hopping.
    setfinder: [
      'Year','PriceInfo','TotalValue','TotalCards','Memorabilia','Rookie','Autograph','Serial','SerialTo','PassFail','CardList','TCDB','ReleaseDate',
      'CardType','ParallelInsertVariation','InsertName','CardTypeStatus',
      'SetType','Category','SetTypeStatus',
      'Manufacturer','Brand','MFGBrandStatus',
    ],
  }
  const allowed = allowedCols[endpoint] || [...new Set(Object.values(allowedCols).flat())]

  const connection = await pools[db].getConnection()
  try {
    await connection.beginTransaction()
    const results = []
    let deleted = 0

    for (const { id, column, value } of updates) {
      if (!allowed.includes(column)) continue

      // Handle delete via Duplicate status
      if (column === 'PassFail' && value === 'Duplicate') {
        await connection.query(`DELETE FROM \`${table}\` WHERE id = ? LIMIT 1`, [id])
        results.push({ id, deleted: true })
        deleted++
        continue
      }

      // Sanitize value based on column type
      let val = value
      if (['PriceInfo','TotalCards','Memorabilia','Rookie','Autograph','Serial','SerialTo'].includes(column)) {
        val = parseInt(value) || 0
      }
      if (column === 'PriceInfo') val = value == 1 ? 1 : 0
      if (column === 'CardList') val = value == 1 ? 1 : 0
      if (column === 'TCDB') val = value == 1 ? 1 : 0
      // Status columns are now tinyint 1/0 (#2088); accept legacy 'Completed'/'New' too.
      if (['CardTypeStatus', 'SetTypeStatus', 'MFGBrandStatus'].includes(column)) val = (value === 'Completed' || value == 1) ? 1 : 0
      if (column === 'ReleaseDate') val = value ? value : null

      await connection.query(`UPDATE \`${table}\` SET \`${column}\` = ? WHERE id = ? LIMIT 1`, [val, id])
      results.push({ id, ok: true })
    }

    await connection.commit()
    res.json({ ok: true, processed: results.length, deleted, results })
  } catch (err) {
    await connection.rollback()
    res.status(500).json({ error: err.message })
  } finally {
    connection.release()
  }
})

// ── Add a new set (Set Finder / TCDB "Add Set" button) ──────────────────────
// Inserts a minimal new set row. Provides all NOT-NULL columns that lack a
// default (UpdatedBy, PassFail, the three *Status flags) so the insert
// succeeds across every sport's Sets table (shared schema).
app.post('/api/:db/research/:table/add', async (req, res) => {
  const { db, table } = req.params
  const SetName = (req.body.SetName || '').trim()
  const Year = (req.body.Year || '').trim()
  if (!SetName) return res.status(400).json({ error: 'SetName is required' })
  try {
    const [result] = await pools[db].query(
      `INSERT INTO \`${table}\` (SetName, Year, UpdatedBy, PassFail, CardTypeStatus, MFGBrandStatus, SetTypeStatus)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [SetName, Year, 'SetFinder', '', 0, 0, 0]
    )
    res.json({ ok: true, id: result.insertId })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// (Removed, #2081) The legacy POST /api/:db/research/:table/bulk-add endpoint
// was orphaned: the frontend CSV importer only ever calls /upsert with { rows }.
// Its insert-only behavior is fully covered by /upsert (which inserts rows
// without an id and updates rows with one), so it was deleted as dead code.

// ── Upsert sets (Set Finder / TCDB full-template import) ────────────────────
// Body: { rows: [{ ...columns... }, ...] }. Each row with a numeric `id`
// UPDATEs that set (only the columns present in the row); rows without an id
// INSERT a new set. Column names + types are read from the table itself so it
// adapts to each sport's schema and never touches unknown columns.
app.post('/api/:db/research/:table/upsert', async (req, res) => {
  const { db, table } = req.params
  const { rows } = req.body
  if (!Array.isArray(rows) || rows.length === 0) return res.status(400).json({ error: 'rows array required' })
  if (rows.length > 2000) return res.status(400).json({ error: 'Maximum 2000 rows per request (the importer chunks larger files automatically)' })

  const connection = await pools[db].getConnection()
  try {
    const [colDefs] = await connection.query(`SHOW COLUMNS FROM \`${table}\``)
    const typeByCol = {}
    colDefs.forEach(c => { typeByCol[c.Field] = String(c.Type).toLowerCase() })
    const valid = new Set(Object.keys(typeByCol))
    const NEVER = new Set(['id', 'LastUpdated'])
    const enumCache = {}
    const enumVals = col => {
      if (col in enumCache) return enumCache[col]
      const m = (typeByCol[col] || '').match(/^enum\((.*)\)$/i)
      return (enumCache[col] = m ? m[1].split(',').map(s => s.trim().replace(/^'|'$/g, '').replace(/''/g, "'")) : null)
    }

    // Returns a value to write, or SKIP to leave the column untouched. A blank
    // cell means "leave unchanged" (so deleting-a-column and blanking-a-column
    // both no-op); the literal \N (or NULL) explicitly clears a field.
    const SKIP = Symbol('skip')
    const sanitize = (col, v) => {
      const t = typeByCol[col] || ''
      const s = v == null ? '' : String(v).trim()
      if (s === '') return SKIP
      const clearing = (s === '\\N' || s.toUpperCase() === 'NULL')
      if (t.startsWith('tinyint')) { if (clearing) return 0; const n = parseInt(s); return Number.isFinite(n) && n !== 0 ? 1 : 0 }
      if (t.startsWith('int') || t.startsWith('decimal') || t.startsWith('float') || t.startsWith('double')) return clearing ? 0 : (Number(s) || 0)
      if (t.startsWith('date')) { if (clearing) return null; const m = s.match(/^\d{4}-\d{2}-\d{2}/); return m ? m[0] : null }
      const en = enumVals(col)
      if (en) {
        if (clearing) return en[0] // clear an enum to its first/natural member (e.g. catalog_status 'none')
        const hit = en.find(x => x.toLowerCase() === s.toLowerCase())
        return hit ?? SKIP // unknown enum value → leave unchanged rather than writing an invalid ''
      }
      if (clearing) return ''
      // Drop characters that latin1 columns cannot store so one bad byte in a
      // mis-encoded file never aborts the whole chunk: the Unicode replacement
      // char (U+FFFD, from a bad decode) and astral-plane chars (e.g. emoji).
      const clean = s.replace(/\uFFFD/g, '').replace(/[\u{10000}-\u{10FFFF}]/gu, '')
      return clean.slice(0, 255)
    }
    const writablePairs = (row, cols) =>
      cols.map(c => [c, sanitize(c, row[c])]).filter(([, val]) => val !== SKIP)
    const applyUpdate = async (idVal, row, cols) => {
      const pairs = writablePairs(row, cols)
      if (!pairs.length) return 'skipped'
      const setSql = pairs.map(([c]) => `\`${c}\` = ?`).join(', ')
      const [r] = await connection.query(
        `UPDATE \`${table}\` SET ${setSql} WHERE id = ? LIMIT 1`, [...pairs.map(([, v]) => v), idVal])
      return r.affectedRows > 0 ? 'updated' : 'skipped'
    }

    await connection.beginTransaction()
    let inserted = 0, updated = 0, skipped = 0
    const bump = r => { if (r === 'updated') updated++; else skipped++ }
    for (const row of rows) {
      const idRaw = row.id ?? row.ID ?? row.Id
      const id = (idRaw != null && String(idRaw).trim() !== '') ? parseInt(idRaw) : null
      const writeCols = Object.keys(row).filter(k => valid.has(k) && !NEVER.has(k))

      if (id) {
        bump(await applyUpdate(id, row, writeCols))
        continue
      }
      const SetName = (row.SetName || '').trim()
      if (!SetName) { skipped++; continue }
      // Idempotent re-import: a no-id row matches an existing set by (SetName,
      // Year) and updates it rather than inserting a duplicate.
      const Year = row.Year != null ? String(row.Year).trim() : ''
      const [[existing]] = await connection.query(
        `SELECT id FROM \`${table}\` WHERE SetName = ? AND IFNULL(Year,'') = ? LIMIT 1`, [SetName, Year])
      if (existing) { bump(await applyUpdate(existing.id, row, writeCols)); continue }

      const obj = {}
      for (const c of writeCols) { const val = sanitize(c, row[c]); if (val !== SKIP) obj[c] = val }
      obj.SetName = SetName
      if (obj.UpdatedBy == null) obj.UpdatedBy = 'SetFinder'
      if (obj.PassFail == null) obj.PassFail = ''
      if (obj.CardTypeStatus == null) obj.CardTypeStatus = 0
      if (obj.MFGBrandStatus == null) obj.MFGBrandStatus = 0
      if (obj.SetTypeStatus == null) obj.SetTypeStatus = 0
      const icols = Object.keys(obj)
      await connection.query(
        `INSERT INTO \`${table}\` (${icols.map(c => `\`${c}\``).join(', ')}) VALUES (${icols.map(() => '?').join(', ')})`,
        icols.map(c => obj[c])
      )
      inserted++
    }
    await connection.commit()
    res.json({ ok: true, inserted, updated, skipped, total: rows.length })
  } catch (err) {
    await connection.rollback()
    res.status(500).json({ error: err.message })
  } finally {
    connection.release()
  }
})

// ── Export sets as CSV source rows (Bulk Update "Export CSV") ───────────────
// Admin-only (research guard). Returns the full Sets rows, optionally filtered
// by Year, so the client can emit a CSV in the exact import-template columns.
app.get('/api/:db/research/:table/export', async (req, res) => {
  const { db, table } = req.params
  const { year } = req.query
  if (!pools[db]) return res.status(400).json({ error: 'DB not configured' })
  if (!SPORT_SET_TABLES.includes(table)) return res.status(400).json({ error: 'Unknown table' })
  try {
    const where = year ? 'WHERE Year = ?' : ''
    const params = year ? [String(year)] : []
    const [rows] = await pools[db].query(
      `SELECT * FROM \`${table}\` ${where} ORDER BY Year DESC, SetName ASC`, params)
    // DATE columns come back as JS Date objects; res.json would UTC-shift them
    // (and lose the YYYY-MM-DD shape needed for a clean re-import). Format each
    // Date in local time so the exported value round-trips exactly.
    const pad = n => String(n).padStart(2, '0')
    for (const r of rows) {
      for (const k of Object.keys(r)) {
        if (r[k] instanceof Date) r[k] = `${r[k].getFullYear()}-${pad(r[k].getMonth() + 1)}-${pad(r[k].getDate())}`
      }
    }
    res.json({ rows, count: rows.length })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Delete sets by ID (Bulk Update "paste IDs to delete") ───────────────────
// Admin-only (covered by the research admin guard). Body: { ids: [...] }.
// IDs are sanitized to integers (injection-safe) and deleted in chunks inside
// one transaction. Returns how many rows were actually removed.
app.post('/api/:db/research/:table/delete', async (req, res) => {
  const { db, table } = req.params
  const raw = Array.isArray(req.body?.ids) ? req.body.ids : []
  const ids = [...new Set(raw.map(n => parseInt(n)).filter(Number.isInteger))]
  if (!ids.length) return res.status(400).json({ error: 'ids array required (numeric)' })
  if (ids.length > 10000) return res.status(400).json({ error: 'Maximum 10,000 IDs per request' })
  const connection = await pools[db].getConnection()
  try {
    await connection.beginTransaction()
    let deleted = 0
    const CHUNK = 1000
    for (let i = 0; i < ids.length; i += CHUNK) {
      const slice = ids.slice(i, i + CHUNK)
      const [r] = await connection.query(
        `DELETE FROM \`${table}\` WHERE id IN (${slice.map(() => '?').join(',')})`,
        slice
      )
      deleted += r.affectedRows || 0
    }
    await connection.commit()
    res.json({ ok: true, requested: ids.length, deleted })
  } catch (err) {
    await connection.rollback()
    res.status(500).json({ error: err.message })
  } finally {
    connection.release()
  }
})

// ── Research Panel (Task 1811) ───────────────────────────────────────────────
app.get('/api/:db/research-panel/:table', async (req, res) => {
  const { db, table } = req.params
  const { setname } = req.query
  if (!setname) return res.status(400).json({ error: 'setname query param required' })
  try {
    const [rows] = await pools[db].query(`SELECT * FROM \`${table}\` WHERE SetName = ? LIMIT 1`, [setname])
    if (rows.length === 0) return res.status(404).json({ error: 'Set not found' })
    res.json(rows[0])
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Unified Set Editor ───────────────────────────────────────────────────────
// One list combining Card Type + Set Type + Mfg Brand fields and their three
// statuses, so a set can be curated in a single pass. Writes go through the
// existing /research/:table/batch endpoint (union column allow-list).
app.get('/api/:db/seteditor/:table', async (req, res) => {
  const { db, table } = req.params
  const { page = 1, perpage = 50, fsearch = '', fstatus = 'new' } = req.query
  const limit = Math.min(parseInt(perpage), 200)
  const offset = (parseInt(page) - 1) * limit
  const where = []
  const params = []
  if (fsearch) { where.push('SetName LIKE ?'); params.push(`%${fsearch}%`) }
  if (fstatus === 'new') {
    where.push("(CardTypeStatus <> 1 OR SetTypeStatus <> 1 OR MFGBrandStatus <> 1)")
  } else if (fstatus === 'done') {
    where.push("(CardTypeStatus = 1 AND SetTypeStatus = 1 AND MFGBrandStatus = 1)")
  }
  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''
  try {
    const [[rows], [countResult], [kpi]] = await Promise.all([
      pools[db].query(`SELECT id, SetName, Year, CardType, ParallelInsertVariation, InsertName, TotalCards, SetType, Category, Manufacturer, Brand, CardTypeStatus, SetTypeStatus, MFGBrandStatus, Link FROM \`${table}\` ${whereSql} ORDER BY SetName ASC LIMIT ? OFFSET ?`, [...params, limit, offset]),
      pools[db].query(`SELECT COUNT(*) AS total FROM \`${table}\` ${whereSql}`, params),
      pools[db].query(`SELECT COUNT(*) AS totalSets,
        SUM(CASE WHEN CardTypeStatus=1 AND SetTypeStatus=1 AND MFGBrandStatus=1 THEN 1 ELSE 0 END) AS fullyDone,
        SUM(CardTypeStatus) AS cardTypeDone,
        SUM(SetTypeStatus) AS setTypeDone,
        SUM(MFGBrandStatus) AS mfgBrandDone
        FROM \`${table}\``),
    ])
    res.json({ rows, total: countResult[0].total, kpi: kpi[0], page: parseInt(page), perpage: limit })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Set Finder (browse/filter the raw *Sets table by Year/Brand/Mfg) ───────
// Read-only. Distinct filter-option lists come from the whole table; the
// `rows` list applies whichever filters are supplied.
app.get('/api/:db/setfinder/:table', async (req, res) => {
  const { db, table } = req.params
  const p = pools[db]
  const { fsearch = '', fyear = '', fbrand = '', fmfg = '', page = 1, perpage = 50, sort = '', dir = 'asc' } = req.query
  const limit = Math.min(parseInt(perpage) || 50, 200)
  const offset = (parseInt(page) - 1) * limit
  const where = []
  const params = []
  if (fsearch) { where.push('SetName LIKE ?'); params.push(`%${fsearch}%`) }
  if (fyear)   { where.push('Year = ?'); params.push(fyear) }
  if (fbrand)  { where.push('Brand = ?'); params.push(fbrand) }
  if (fmfg)    { where.push('Manufacturer = ?'); params.push(fmfg) }
  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''
  try {
    const [[rows], [countRes], [years], [brands], [mfgs]] = await Promise.all([
      // SELECT * so the query tolerates per-table schema differences (e.g. the
      // MultiSport / UFC tables lack the TCDB/ReleaseDate columns because the
      // DB user has no ALTER privilege on those two databases). Missing columns
      // simply come back undefined instead of erroring the whole page.
      p.query(
        `SELECT * FROM \`${table}\` ${whereSql} ORDER BY ${
          sort === 'SetName' ? `SetName ${dir === 'desc' ? 'DESC' : 'ASC'}, Year DESC`
          : sort === 'Year'  ? `Year ${dir === 'desc' ? 'DESC' : 'ASC'}, SetName ASC`
          : 'Year DESC, SetName ASC'
        } LIMIT ? OFFSET ?`,
        [...params, limit, offset]),
      p.query(`SELECT COUNT(*) AS total FROM \`${table}\` ${whereSql}`, params),
      p.query(`SELECT DISTINCT Year AS v FROM \`${table}\` WHERE Year IS NOT NULL AND Year <> '' ORDER BY Year DESC`),
      p.query(`SELECT DISTINCT Brand AS v FROM \`${table}\` WHERE Brand IS NOT NULL AND Brand <> '' ORDER BY Brand ASC`),
      p.query(`SELECT DISTINCT Manufacturer AS v FROM \`${table}\` WHERE Manufacturer IS NOT NULL AND Manufacturer <> '' ORDER BY Manufacturer ASC`),
    ])
    res.json({
      rows, total: countRes[0].total, page: parseInt(page), perpage: limit,
      years: years.map(r => r.v), brands: brands.map(r => r.v), manufacturers: mfgs.map(r => r.v),
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Cards in Set (cards-per-set catalog: read-only) ─────────────────────────
// Two modes:
//   • no set_id  -> `sets`: the sets that have catalog cards (pick-list)
//   • set_id=N   -> `set` header + `rows` (cards) + `kpi`
// Reads the per-sport `Cards` table (created by the cards-per-set migration).
// If that table doesn't exist yet for this db, returns catalogMissing:true so
// the UI can show a friendly "not populated yet" message instead of an error.
app.get('/api/:db/setcards/:table', async (req, res) => {
  const { db, table } = req.params
  const p = pools[db]
  const { set_id = '', search = '', page = 1, perpage = 50 } = req.query
  const limit = Math.min(parseInt(perpage) || 50, 200)
  const offset = (parseInt(page) - 1) * limit
  try {
    // Mode A: list sets that have catalog cards
    if (!set_id) {
      const [sets] = await p.query(
        `SELECT c.set_id AS id, s.SetName, s.Year,
                COUNT(*) AS cardCount,
                SUM(c.loose_price) AS totalLoose
         FROM Cards c LEFT JOIN \`${table}\` s ON s.id = c.set_id
         GROUP BY c.set_id, s.SetName, s.Year
         ORDER BY s.SetName ASC`)
      return res.json({ sets })
    }

    // Mode B: cards for one set
    const where = ['set_id = ?']
    const params = [set_id]
    if (search) { where.push('(Name LIKE ? OR Number LIKE ?)'); params.push(`%${search}%`, `%${search}%`) }
    const whereSql = 'WHERE ' + where.join(' AND ')

    const [[rows], [countRes], [kpi], [setHdr]] = await Promise.all([
      p.query(
        `SELECT id, set_id, Number, Name, Team, RookieCard, CardType, Variation, InsertName,
                loose_price, grade7_price, grade8_price, grade9_price, psa10_price,
                retail_loose_buy, retail_loose_sell, sales_volume, release_date,
                sportscardspro_id, pricecharting_id, price_updated_at, updated_at,
                ebay_avg_price, ebay_median_price, ebay_active_count, ebay_checked_at
         FROM Cards ${whereSql}
         ORDER BY CAST(NULLIF(Number,'') AS UNSIGNED), Number ASC
         LIMIT ? OFFSET ?`, [...params, limit, offset]),
      p.query(`SELECT COUNT(*) AS total FROM Cards ${whereSql}`, params),
      p.query(
        `SELECT COUNT(*) AS totalCards,
                SUM(loose_price IS NOT NULL) AS withPrice,
                SUM(RookieCard = 1) AS rookies,
                ROUND(SUM(loose_price),2) AS sumLoose,
                ROUND(AVG(loose_price),2) AS avgLoose,
                ROUND(MAX(loose_price),2) AS maxLoose
         FROM Cards WHERE set_id = ?`, [set_id]),
      p.query(`SELECT id, SetName, Year, Category, TotalCards FROM \`${table}\` WHERE id = ?`, [set_id]),
    ])
    res.json({
      set: setHdr[0] || null,
      rows,
      kpi: kpi[0],
      total: countRes[0].total,
      page: parseInt(page),
      perpage: limit,
    })
  } catch (err) {
    if (err.code === 'ER_NO_SUCH_TABLE') {
      return res.json({ catalogMissing: true, sets: [], rows: [], total: 0 })
    }
    res.status(500).json({ error: err.message })
  }
})

// ── Set Explorer (customer-facing, read-only, tier-gated columns) ──────────
// Same underlying Cards catalog as /setcards (admin), but:
//   • checklist (Number/Name/RookieCard) is free for everyone (Explorer tier)
//   • price columns require Collector+
//   • grade tiers + trend/history require Premier+
// Gating is enforced here, server-side, by resolving the caller's plan from
// `owner` (client-supplied; see requireTier/getAccountByOwner note above —
// not hardened against a spoofed owner, consistent with the rest of the app).
app.get('/api/:db/setexplorer/:table', async (req, res) => {
  const { db, table } = req.params
  const p = pools[db]
  const { set_id = '', search = '', year = '', brand = '', owner = '', page = 1, perpage = 50 } = req.query
  const limit = Math.min(parseInt(perpage) || 50, 200)
  const offset = (parseInt(page) - 1) * limit
  const account = await getAccountByOwner(owner)
  const canSeePrice = planMeetsTier(account, 'collector')
  const canSeeTrend  = planMeetsTier(account, 'premier')
  const viewerTier = account.role === 'admin' ? 'elite' : account.plan

  try {
    // Mode A: directory of sets with a populated catalog (checklist-only, always free)
    if (!set_id) {
      const where = []
      const params = []
      if (search) { where.push('s.SetName LIKE ?'); params.push(`%${search}%`) }
      if (year)   { where.push('s.Year = ?'); params.push(year) }
      if (brand)  { where.push('s.Brand = ?'); params.push(brand) }
      const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''

      const [[sets], [years], [brands]] = await Promise.all([
        p.query(
          `SELECT c.set_id AS id, s.SetName, s.Year, s.Category, s.Brand, COUNT(*) AS cardCount,
                  SUM(c.RookieCard = 1) AS rookies
           FROM Cards c LEFT JOIN \`${table}\` s ON s.id = c.set_id
           ${whereSql}
           GROUP BY c.set_id, s.SetName, s.Year, s.Category, s.Brand
           ORDER BY s.SetName ASC`,
          params
        ),
        // Distinct years/brands across all sets that HAVE a catalog (for the filter dropdowns)
        p.query(
          `SELECT DISTINCT s.Year AS year FROM Cards c LEFT JOIN \`${table}\` s ON s.id = c.set_id
           WHERE s.Year IS NOT NULL AND s.Year <> '' ORDER BY s.Year DESC`),
        p.query(
          `SELECT DISTINCT s.Brand AS brand FROM Cards c LEFT JOIN \`${table}\` s ON s.id = c.set_id
           WHERE s.Brand IS NOT NULL AND s.Brand <> '' ORDER BY s.Brand ASC`),
      ])
      return res.json({
        sets, viewerTier, canSeePrice, canSeeTrend,
        years: years.map(r => r.year), brands: brands.map(r => r.brand),
      })
    }

    // Mode B: cards in a set
    const where = ['set_id = ?']
    const params = [set_id]
    if (search) { where.push('(Name LIKE ? OR Number LIKE ?)'); params.push(`%${search}%`, `%${search}%`) }
    const whereSql = 'WHERE ' + where.join(' AND ')

    const priceCols = canSeePrice
      ? `loose_price, retail_loose_buy, retail_loose_sell,`
      : `NULL AS loose_price, NULL AS retail_loose_buy, NULL AS retail_loose_sell,`
    const gradeCols = canSeeTrend
      ? `grade7_price, grade8_price, grade9_price, psa10_price,`
      : `NULL AS grade7_price, NULL AS grade8_price, NULL AS grade9_price, NULL AS psa10_price,`

    const [[rows], [countRes], [setHdr], [kpi]] = await Promise.all([
      p.query(
        `SELECT id, set_id, Number, Name, Team, RookieCard, CardType, Variation,
                ${priceCols} ${gradeCols} sales_volume, price_updated_at
         FROM Cards ${whereSql}
         ORDER BY CAST(NULLIF(Number,'') AS UNSIGNED), Number ASC
         LIMIT ? OFFSET ?`, [...params, limit, offset]),
      p.query(`SELECT COUNT(*) AS total FROM Cards ${whereSql}`, params),
      p.query(`SELECT id, SetName, Year, Category, TotalCards FROM \`${table}\` WHERE id = ?`, [set_id]),
      // KPI values are always computed; the frontend blurs/locks the ones the
      // viewer's tier doesn't cover (canSeePrice / canSeeTrend flags below).
      p.query(
        `SELECT COUNT(*) AS totalCards, SUM(RookieCard = 1) AS rookies,
                SUM(loose_price IS NOT NULL) AS withPrice,
                ROUND(SUM(loose_price),2) AS sumLoose,
                ROUND(AVG(loose_price),2) AS avgLoose
         FROM Cards WHERE set_id = ?`, [set_id]),
    ])
    res.json({
      set: setHdr[0] || null,
      rows,
      kpi: kpi[0],
      total: countRes[0].total,
      page: parseInt(page),
      perpage: limit,
      viewerTier, canSeePrice, canSeeTrend,
    })
  } catch (err) {
    if (err.code === 'ER_NO_SUCH_TABLE') {
      return res.json({ catalogMissing: true, sets: [], rows: [], total: 0, viewerTier, canSeePrice, canSeeTrend })
    }
    res.status(500).json({ error: err.message })
  }
})

// ── Year Summary ─────────────────────────────────────────────────────────────
app.get('/api/:db/yearsummary/:table', async (req, res) => {
  const { db, table } = req.params
  const { page = 1, perpage = 50, fyear = '' } = req.query
  const limit = Math.min(parseInt(perpage), 200)
  const offset = (parseInt(page) - 1) * limit
  const where = []
  const params = []
  if (fyear) { where.push('Year = ?'); params.push(fyear) }
  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''
  try {
    const [[rows], [countResult], [totals]] = await Promise.all([
      pools[db].query(
        `SELECT Year, COUNT(*) AS SetTypeCount, SUM(TotalCards) AS TotalCards, SUM(TotalValue) AS TotalValue,
                SUM(CardTypeStatus)  AS cardTypeDone,
                SUM(SetTypeStatus)   AS setTypeDone,
                SUM(MFGBrandStatus)  AS mfgBrandDone,
                SUM(CardList = 1)                  AS cardListDone,
                SUM(PassFail IN ('Pass','PassPrice','Complete')) AS passDone
         FROM \`${table}\` ${whereSql} GROUP BY Year ORDER BY Year ASC LIMIT ? OFFSET ?`,
        [...params, limit, offset]),
      pools[db].query(`SELECT COUNT(DISTINCT Year) AS total FROM \`${table}\` ${whereSql}`, params),
      pools[db].query(`SELECT COUNT(*) AS SetTypeCount, SUM(TotalCards) AS TotalCards, SUM(TotalValue) AS TotalValue FROM \`${table}\``),
    ])
    res.json({ rows, total: countResult[0].total, totals: totals[0], page: parseInt(page), perpage: limit })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Card List Update ──────────────────────────────────────────────────────────
app.get('/api/:db/cardlist/:table', async (req, res) => {
  const { db, table } = req.params
  const { page = 1, perpage = 100, fsearch = '', fcards = '', fcardlist = '' } = req.query
  const limit = Math.min(parseInt(perpage), 200)
  const offset = (parseInt(page) - 1) * limit
  const where = []
  const params = []
  if (fsearch) { where.push('SetName LIKE ?'); params.push(`%${fsearch}%`) }
  if (fcards === '0')   { where.push('TotalCards = 0') }
  if (fcards === 'gt0') { where.push('TotalCards > 0') }
  if (fcardlist === '0') { where.push('CardList = 0') }
  if (fcardlist === '1') { where.push('CardList = 1') }
  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''
  try {
    const [[rows], [countResult], [summary]] = await Promise.all([
      pools[db].query(`SELECT id, SetName, CardList, TotalCards, Checklist FROM \`${table}\` ${whereSql} ORDER BY SetName ASC LIMIT ? OFFSET ?`, [...params, limit, offset]),
      pools[db].query(`SELECT COUNT(*) AS total FROM \`${table}\` ${whereSql}`, params),
      pools[db].query(`SELECT SUM(CardList) AS totalCardList, COUNT(*) AS totalSets, SUM(TotalCards) AS totalCards, SUM(CASE WHEN Checklist IS NOT NULL AND Checklist != '' THEN 1 ELSE 0 END) AS hasChecklist FROM \`${table}\``),
    ])
    res.json({ rows, total: countResult[0].total, summary: summary[0], page: parseInt(page), perpage: limit })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// (Removed, #2080) POST /cardlist/:table/:id — superseded by /research/:table/batch
// (endpoint:'cardlist'), which CardListUpdate.jsx now calls.

// ── Bulk Update — per-year progress tracking ────────────────────────────────
// Lets an admin bulk-import a CSV for a sport and track, per Year, how far
// along that year is so already-finished years aren't re-downloaded/re-worked.
// The manual status + notes are stored centrally in the IndCards DB (which the
// app can CREATE TABLE in) keyed by (sport_db, sport_table, year), so this
// works even for sport DBs where the DB user has no ALTER/CREATE privilege.
let _bulkProgressReady = false
async function ensureBulkProgressTable() {
  if (_bulkProgressReady || !pools['IndCards']) return
  try {
    await pools['IndCards'].query(`CREATE TABLE IF NOT EXISTS bulk_update_progress (
      sport_db     VARCHAR(191) NOT NULL,
      sport_table  VARCHAR(191) NOT NULL,
      year         VARCHAR(16)  NOT NULL,
      status       VARCHAR(20)  NOT NULL DEFAULT 'Not Started',
      notes        TEXT NULL,
      updated_by   VARCHAR(191) NULL,
      updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (sport_db, sport_table, year)
    )`)
    _bulkProgressReady = true
  } catch { /* ignore — endpoint degrades to live metrics only */ }
}
const BULK_STATUSES = new Set(['Not Started', 'In Progress', 'Done'])

// GET: per-year rollup for one sport = live completion metrics from the Sets
// table merged with the saved manual status/notes.
app.get('/api/:db/bulkprogress/:table', async (req, res) => {
  const { db, table } = req.params
  try {
    // Live per-year aggregates. Only columns present on every sport table are
    // referenced (Year/PriceInfo/CardList/PassFail/TotalCards) so this never
    // trips over the MultiSport/UFC tables that lack TCDB/ReleaseDate.
    const [years] = await pools[db].query(
      `SELECT Year AS year,
              COUNT(*)                                                   AS sets,
              SUM(CASE WHEN PriceInfo = 1 THEN 1 ELSE 0 END)             AS priced,
              SUM(CASE WHEN CardList  = 1 THEN 1 ELSE 0 END)             AS listed,
              SUM(CASE WHEN PassFail IN ('Pass','PassPrice','PassPrice0','Complete') THEN 1 ELSE 0 END) AS passed,
              SUM(TotalCards)                                            AS totalCards
         FROM \`${table}\`
        WHERE Year IS NOT NULL AND Year <> ''
        GROUP BY Year
        ORDER BY Year DESC`
    )

    // Saved manual status / notes for this sport (best-effort).
    let savedByYear = {}
    if (pools['IndCards']) {
      try {
        await ensureBulkProgressTable()
        const [saved] = await pools['IndCards'].query(
          'SELECT year, status, notes, updated_by, updated_at FROM bulk_update_progress WHERE sport_db = ? AND sport_table = ?',
          [db, table]
        )
        saved.forEach(r => { savedByYear[r.year] = r })
      } catch { /* ignore */ }
    }

    const rows = years.map(y => {
      const saved = savedByYear[String(y.year)] || {}
      const sets = Number(y.sets) || 0
      const priced = Number(y.priced) || 0
      // "complete" = fully priced; drives the auto-suggested status badge.
      const autoComplete = sets > 0 && priced === sets
      return {
        year: String(y.year),
        sets,
        priced,
        listed: Number(y.listed) || 0,
        passed: Number(y.passed) || 0,
        totalCards: Number(y.totalCards) || 0,
        pricedPct: sets ? Math.round((priced / sets) * 100) : 0,
        status: saved.status || (autoComplete ? 'Done' : 'Not Started'),
        statusSaved: !!saved.status,
        notes: saved.notes || '',
        updatedBy: saved.updated_by || null,
        updatedAt: saved.updated_at || null,
      }
    })

    const summary = {
      totalYears: rows.length,
      doneYears: rows.filter(r => r.status === 'Done').length,
      inProgressYears: rows.filter(r => r.status === 'In Progress').length,
      notStartedYears: rows.filter(r => r.status === 'Not Started').length,
      totalSets: rows.reduce((s, r) => s + r.sets, 0),
    }
    res.json({ rows, summary })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// POST: save the manual status/notes for one (sport, year).
app.post('/api/:db/bulkprogress/:table', async (req, res) => {
  const { db, table } = req.params
  if (!pools['IndCards']) return res.status(400).json({ error: 'Progress store (IndCards) not configured' })
  const year = String(req.body.year ?? '').trim()
  const status = String(req.body.status ?? '').trim()
  const notes = req.body.notes != null ? String(req.body.notes) : null
  // Audit field comes from the verified admin token, not the client body, so it
  // can't be spoofed. Fall back to the posted owner only if the token lacks one.
  const updatedBy = String(req.auth?.owner || req.body.owner || '').slice(0, 191) || null
  if (!year) return res.status(400).json({ error: 'year is required' })
  if (!BULK_STATUSES.has(status)) return res.status(400).json({ error: 'Invalid status' })
  try {
    await ensureBulkProgressTable()
    await pools['IndCards'].query(
      `INSERT INTO bulk_update_progress (sport_db, sport_table, year, status, notes, updated_by)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE status = VALUES(status), notes = VALUES(notes), updated_by = VALUES(updated_by)`,
      [db, table, year, status, notes, updatedBy]
    )
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Login History ─────────────────────────────────────────────────────────────
app.get('/api/auth/loginhistory', async (req, res) => {
  const { page = 1, perpage = 50, email = '', status = '' } = req.query
  const limit = Math.min(parseInt(perpage), 200)
  const offset = (parseInt(page) - 1) * limit
  const where = []
  const params = []
  if (email)  { where.push('l.email LIKE ?'); params.push(`%${email}%`) }
  if (status) { where.push('l.status = ?'); params.push(status) }
  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''
  try {
    const [[rows], [countResult]] = await Promise.all([
      pools['Auth'].query(`SELECT l.id, l.user_id, l.email, l.login_time, l.logout_time, l.ip_address, l.user_agent, l.status, l.duration, u.display_name FROM login_log l LEFT JOIN users u ON u.id = l.user_id ${whereSql} ORDER BY l.login_time DESC LIMIT ? OFFSET ?`, [...params, limit, offset]),
      pools['Auth'].query(`SELECT COUNT(*) AS total FROM login_log l ${whereSql}`, params),
    ])
    res.json({ rows, total: countResult[0].total })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Auth ──────────────────────────────────────────────────────────────────

// Ensure the subscription-tier column exists on users. Runs once. Existing
// users are grandfathered to 'elite' so nobody loses access on rollout; new
// signups default to 'explorer'.
const VALID_PLANS = ['explorer', 'collector', 'premier', 'elite']
let _userPlanReady = false
async function ensureUserPlanColumn() {
  if (_userPlanReady || !pools['Auth']) return
  try {
    await pools['Auth'].query("ALTER TABLE users ADD COLUMN plan VARCHAR(20) NOT NULL DEFAULT 'explorer'")
    // Column was just created — grandfather all existing accounts to elite.
    await pools['Auth'].query("UPDATE users SET plan = 'elite'")
  } catch (e) {
    // Column already exists — nothing to do.
  }
  _userPlanReady = true
}
const normalizePlan = (p) => VALID_PLANS.includes(p) ? p : 'explorer'

// ── Plan enforcement ─────────────────────────────────────────────────────────
// CardSparky sessions are client-stored (no token), so the server must resolve
// the caller's plan from the DB by their owner name rather than trusting the
// client. Admin is unlimited. Keep these limits in sync with the frontend
// TIER_LIMITS in src/context/AuthContext.jsx.
const PLAN_LIMITS = {
  explorer:  { lookupsPerDay: 50,   maxCards: 100 },
  collector: { lookupsPerDay: 500,  maxCards: 5000 },
  premier:   { lookupsPerDay: 2000, maxCards: 50000 },
  elite:     { lookupsPerDay: null, maxCards: null },
}
const PLAN_RANK = { explorer: 0, collector: 1, premier: 2, elite: 3 }

async function getAccountByOwner(owner) {
  if (!owner || !pools['Auth']) return { plan: 'explorer', role: 'user' }
  try {
    await ensureUserPlanColumn()
    const [rows] = await pools['Auth'].query(
      'SELECT role, plan FROM users WHERE display_name = ? OR full_name = ? LIMIT 1',
      [owner, owner]
    )
    const u = rows[0]
    if (!u) return { plan: 'explorer', role: 'user' }
    return { plan: normalizePlan(u.plan), role: u.role === 'Admin' ? 'admin' : 'user' }
  } catch { return { plan: 'explorer', role: 'user' } }
}
function limitsFor(account) {
  if (account.role === 'admin') return { lookupsPerDay: null, maxCards: null }
  return PLAN_LIMITS[account.plan] || PLAN_LIMITS.explorer
}
function planMeetsTier(account, minTier) {
  if (account.role === 'admin') return true
  return (PLAN_RANK[account.plan] ?? 0) >= (PLAN_RANK[minTier] ?? 0)
}

// Endpoint guard: resolves the caller's plan by owner and blocks with 403 if
// below the required tier. Returns true if allowed.
async function requireTier(owner, minTier, res) {
  const account = await getAccountByOwner(owner)
  if (!planMeetsTier(account, minTier)) {
    res.status(403).json({
      error: `This feature requires the ${minTier} plan or higher. Upgrade to unlock it.`,
      code: 'LIMIT_TIER', requiredTier: minTier, plan: account.plan,
    })
    return false
  }
  return true
}

// Express middleware form of requireTier (task #2479): gate a whole route group
// by minimum plan. Owner comes from the auth token (set by requireAuth), so it
// can't be spoofed. Admins always pass (planMeetsTier). Used to close the
// direct-API hole on tier-restricted features the frontend already hides.
function requireTierMw(minTier) {
  return async (req, res, next) => {
    const owner = req.auth?.owner || req.query?.owner || req.body?.owner
    if (!owner) return res.status(401).json({ error: 'Sign in required.', code: 'AUTH_REQUIRED' })
    const ok = await requireTier(owner, minTier, res) // writes the 403 itself when below tier
    if (ok) next()
  }
}

// Daily per-user usage counter (for lookups/day). Best-effort; never blocks the
// main flow if the table can't be created.
let _usageTableReady = false
async function ensureUsageTable() {
  if (_usageTableReady || !pools['IndCards']) return
  try {
    await pools['IndCards'].query(`CREATE TABLE IF NOT EXISTS mycards_usage (
      owner VARCHAR(191) NOT NULL,
      day DATE NOT NULL,
      kind VARCHAR(20) NOT NULL,
      count INT NOT NULL DEFAULT 0,
      PRIMARY KEY (owner, day, kind)
    )`)
    _usageTableReady = true
  } catch { /* ignore */ }
}
async function getUsageToday(owner, kind) {
  if (!owner || !pools['IndCards']) return 0
  try {
    await ensureUsageTable()
    const [rows] = await pools['IndCards'].query(
      'SELECT count FROM mycards_usage WHERE owner = ? AND day = CURDATE() AND kind = ?', [owner, kind]
    )
    return rows[0]?.count || 0
  } catch { return 0 }
}
async function incrementUsage(owner, kind) {
  if (!owner || !pools['IndCards']) return
  try {
    await ensureUsageTable()
    await pools['IndCards'].query(
      `INSERT INTO mycards_usage (owner, day, kind, count) VALUES (?, CURDATE(), ?, 1)
       ON DUPLICATE KEY UPDATE count = count + 1`, [owner, kind]
    )
  } catch { /* ignore */ }
}

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' })
  try {
    await ensureUserPlanColumn()
    const [[users]] = await Promise.all([
      pools['Auth'].query('SELECT * FROM users WHERE email = ? LIMIT 1', [email])
    ])
    const user = users[0]
    if (!user) return res.status(401).json({ error: 'Invalid email or password' })
    const match = await bcrypt.compare(password, user.password_hash)
    if (!match) return res.status(401).json({ error: 'Invalid email or password' })
    const role = user.role === 'Admin' ? 'admin' : 'user'
    const owner = user.display_name || user.full_name || ''
    const plan = normalizePlan(user.plan)
    // Signed session token — the frontend attaches it as `Authorization:
    // Bearer <token>` on every API call (see src/config/httpAuth.js).
    const token = signToken({ uid: user.id, owner, role, plan })
    res.json({
      id: user.id,
      name: user.display_name || user.full_name || user.email,
      email: user.email,
      role,
      plan,
      owner,
      token,
      mustResetPassword: !!user.must_reset_password
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/auth/users', requireAdmin, async (req, res) => {
  try {
    await ensureUserPlanColumn()
    const [users] = await pools['Auth'].query('SELECT id, email, display_name, full_name, role, plan, must_reset_password, created_at FROM users ORDER BY created_at DESC')
    res.json(users.map(u => ({
      id: u.id,
      name: u.display_name || u.full_name || u.email,
      email: u.email,
      role: u.role === 'Admin' ? 'admin' : 'user',
      plan: normalizePlan(u.plan),
      owner: u.display_name || u.full_name || '',
      mustResetPassword: !!u.must_reset_password
    })))
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/auth/users', requireAdmin, async (req, res) => {
  const { name, email, password, role, owner, plan } = req.body
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' })
  try {
    await ensureUserPlanColumn()
    const hash = await bcrypt.hash(password, 10)
    const dbRole = role === 'admin' ? 'Admin' : 'Standard'
    await pools['Auth'].query('INSERT INTO users (email, password_hash, display_name, full_name, role, plan) VALUES (?, ?, ?, ?, ?, ?)', [email, hash, name || owner || '', owner || name || '', dbRole, normalizePlan(plan)])
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.put('/api/auth/users/:id', requireAdmin, async (req, res) => {
  const { id } = req.params
  const { name, email, password, role, owner, plan } = req.body
  try {
    await ensureUserPlanColumn()
    const dbRole = role === 'admin' ? 'Admin' : 'Standard'
    const p = normalizePlan(plan)
    if (password) {
      const hash = await bcrypt.hash(password, 10)
      await pools['Auth'].query('UPDATE users SET email=?, display_name=?, full_name=?, role=?, plan=?, password_hash=? WHERE id=?', [email, name || owner || '', owner || name || '', dbRole, p, hash, id])
    } else {
      await pools['Auth'].query('UPDATE users SET email=?, display_name=?, full_name=?, role=?, plan=? WHERE id=?', [email, name || owner || '', owner || name || '', dbRole, p, id])
    }
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.delete('/api/auth/users/:id', requireAdmin, async (req, res) => {
  const { id } = req.params
  try {
    await pools['Auth'].query('DELETE FROM users WHERE id = ?', [id])
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Plan change requests ─────────────────────────────────────────────────────
// No payment processor is wired yet, so an upgrade/downgrade records a request
// that an admin actions from Denick (by setting the user's plan). Honest and
// functional until billing is integrated.
let _planReqTableReady = false
async function ensurePlanRequestTable() {
  if (_planReqTableReady || !pools['Auth']) return
  try {
    await pools['Auth'].query(`CREATE TABLE IF NOT EXISTS plan_requests (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT DEFAULT NULL,
      email VARCHAR(191) DEFAULT '',
      owner VARCHAR(191) DEFAULT '',
      current_plan VARCHAR(20) DEFAULT '',
      requested_plan VARCHAR(20) NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`)
    _planReqTableReady = true
  } catch { /* ignore */ }
}

app.post('/api/auth/plan-request', async (req, res) => {
  const { userId, email, owner, requestedPlan } = req.body
  if (!VALID_PLANS.includes(requestedPlan)) return res.status(400).json({ error: 'Invalid plan' })
  try {
    await ensurePlanRequestTable()
    const account = await getAccountByOwner(owner || email)
    await pools['Auth'].query(
      'INSERT INTO plan_requests (user_id, email, owner, current_plan, requested_plan) VALUES (?, ?, ?, ?, ?)',
      [userId || null, email || '', owner || '', account.plan, requestedPlan]
    )
    res.json({ ok: true, message: 'Request received — an admin will review it shortly.' })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Admin-only (task #2477): previously unauthenticated, so anyone could read
// every requester's email. requireAdmin enforces a signed-in admin token.
app.get('/api/auth/plan-requests', requireAdmin, async (req, res) => {
  try {
    await ensurePlanRequestTable()
    const [rows] = await pools['Auth'].query('SELECT * FROM plan_requests ORDER BY created_at DESC LIMIT 200')
    res.json(rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Coerce a form value into a tinyint(1) bit. NOTE: the string "0" is TRUTHY in
// JS, so `value ? 1 : 0` incorrectly stored "No" (value "0") as 1. Normalize
// against known truthy representations instead.
function toBit(v) {
  if (v === 1 || v === true) return 1
  const s = String(v).trim().toLowerCase()
  return (s === '1' || s === 'true' || s === 'yes' || s === 'y') ? 1 : 0
}

// PriceCharting/SportsCardsPro return all prices as integer pennies. Convert the
// full set of price tiers (raw + all graded tiers + retail buy/sell) to dollar
// strings so the frontend can display graded values, not just loose/new/cib.
const PRICE_TIER_KEYS = [
  'loose-price', 'new-price', 'cib-price', 'graded-price', 'box-only-price',
  'manual-only-price', 'bgs-10-price', 'condition-17-price', 'condition-18-price',
  'retail-loose-buy', 'retail-loose-sell', 'retail-new-buy', 'retail-new-sell',
  'retail-cib-buy', 'retail-cib-sell',
]
function centsToDollars(data) {
  const out = { ...data }
  for (const k of PRICE_TIER_KEYS) {
    if (!(k in out)) continue
    const v = out[k]
    out[k] = (v === null || v === '' || v === undefined || isNaN(Number(v)))
      ? null
      : (Number(v) / 100).toFixed(2)
  }
  return out
}

// #2746 — dual-mode value resolution. Pick the catalog price column that matches
// an owned card's grade + grading company; ungraded/low grades fall back to the
// loose (ungraded) price. Returns the dollar value from a catalog Cards row, or
// null if that tier has no price.
function catalogValueForGrade(grade, company, cat) {
  if (!cat) return null
  const g = String(grade ?? '').trim()
  const num = parseFloat(g)
  const co = String(company ?? '').toUpperCase()
  let col = 'loose_price'
  if (!g || isNaN(num)) col = 'loose_price'
  else if (num >= 10) col = co.includes('BGS') ? 'bgs10_price' : co.includes('CGC') ? 'cgc10_price' : co.includes('SGC') ? 'sgc10_price' : 'psa10_price'
  else if (num >= 9.5) col = 'grade95_price'
  else if (num >= 9) col = 'grade9_price'
  else if (num >= 8) col = 'grade8_price'
  else if (num >= 7) col = 'grade7_price'
  else col = 'loose_price'
  const v = cat[col] != null ? Number(cat[col]) : (cat.loose_price != null ? Number(cat.loose_price) : null)
  return (v == null || isNaN(v)) ? null : v
}
// Attach a catalog-derived `catalog_value` to any linked rows (#2746). Groups by
// sport DB, reads the linked Cards row's grade-matched tier. Best-effort: a
// sport without a Cards table is simply skipped (rows keep local UngradedPrice).
async function attachCatalogValues(rows) {
  const linked = rows.filter(r => r.catalog_card_id)
  if (!linked.length) return
  const SPORT_DB = buildSportDb()
  const byDb = {}
  for (const r of linked) {
    const db = SPORT_DB[String(r.Sport || '').toLowerCase()]?.db
    if (db && pools[db]) (byDb[db] ||= new Set()).add(r.catalog_card_id)
  }
  const priceById = {}
  for (const [db, idSet] of Object.entries(byDb)) {
    const ids = [...idSet]
    try {
      const [crows] = await pools[db].query(
        `SELECT id, loose_price, grade7_price, grade8_price, grade9_price, grade95_price, psa10_price, bgs10_price, cgc10_price, sgc10_price FROM Cards WHERE id IN (${ids.map(() => '?').join(',')})`,
        ids
      )
      for (const c of crows) priceById[`${db}:${c.id}`] = c
    } catch { /* no Cards table in this sport DB yet — skip */ }
  }
  for (const r of linked) {
    const db = SPORT_DB[String(r.Sport || '').toLowerCase()]?.db
    const cat = db && priceById[`${db}:${r.catalog_card_id}`]
    r.catalog_value = cat ? catalogValueForGrade(r.Grade, r.GradingCompany, cat) : null
  }
}

// #2743 — when a card is added/mapped into an as-yet-uncatalogued set, queue
// that set for the Set-card Importer. Best-effort and non-blocking: matches the
// manual Card+Year to the sport's Sets row and, if it's uncovered, upserts a
// queue entry (bumping owned_count). Never throws into the add path.
async function enqueueSetForImport(sportLabel, card, year) {
  try {
    if (!card || !pools['IndCards']) return
    const sp = SPORT_MAP.find(s => s.label.toLowerCase() === String(sportLabel || '').toLowerCase())
    if (!sp || !pools[sp.db]) return
    const [[s]] = await pools[sp.db].query(`SELECT id, SetName, catalog_status FROM \`${sp.table}\` WHERE SetName = ? AND Year = ? LIMIT 1`, [card, year])
    if (!s || s.catalog_status !== 'none') return
    await pools['IndCards'].query(`CREATE TABLE IF NOT EXISTS catalog_import_queue (
      id BIGINT NOT NULL AUTO_INCREMENT, sport VARCHAR(32) NOT NULL, set_id INT NOT NULL,
      set_name VARCHAR(255) DEFAULT '', owned_count INT DEFAULT 0, status VARCHAR(16) NOT NULL DEFAULT 'queued',
      source VARCHAR(16) DEFAULT 'backfill', created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id), UNIQUE KEY uq_sport_set (sport, set_id), KEY idx_status (status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`)
    await pools['IndCards'].query(
      `INSERT INTO catalog_import_queue (sport, set_id, set_name, owned_count, status, source)
       VALUES (?, ?, ?, 1, 'queued', 'auto')
       ON DUPLICATE KEY UPDATE owned_count = owned_count + 1, status = IF(status='done','done','queued')`,
      [sp.key, s.id, s.SetName]
    )
  } catch { /* enqueue is best-effort */ }
}

// ── My Cards - Add Card ─────────────────────────────────────────────────────
app.post('/api/mycards/add', async (req, res) => {
  const { owner, Sport, Year, Card, Name, Number, Type, RookieCard, SerielNumbered, Qty, UngradedPrice, Cost, SerialNumber, ProductType, PurchaseName, ImageUrl, GradingCompany, Grade, sportscardspro_id, pricecharting_id, catalog_card_id, set_id } = req.body
  console.log('Add Card Request:', { owner, Sport, Year, Card, Name, sportscardspro_id, pricecharting_id, catalog_card_id })
  if (!owner || !Sport || !Year || !Card || !Name) return res.status(400).json({ error: 'Sport, Year, Card, and Name are required' })
  try {
    // Enforce per-plan card storage cap
    const account = await getAccountByOwner(owner)
    const { maxCards } = limitsFor(account)
    if (maxCards != null) {
      const [[cnt]] = await pools['IndCards'].query('SELECT COUNT(*) AS c FROM CardValue WHERE LOWER(Owner) = LOWER(?)', [owner])
      if ((cnt?.c || 0) >= maxCards) {
        return res.status(403).json({
          error: `You've reached your ${account.plan} plan limit of ${maxCards.toLocaleString()} cards. Upgrade to store more.`,
          code: 'LIMIT_CARDS', limit: maxCards, plan: account.plan
        })
      }
    }
    const [result] = await pools['IndCards'].query(
      'INSERT INTO CardValue (Sport, Year, Card, Name, Number, Type, RookieCard, SerielNumbered, Qty, UngradedPrice, Cost, SerialNumber, ProductType, PurchaseName, ImageUrl, GradingCompany, Grade, Grade1, Grade2, Grade3, Grade4, Grade5, Grade6, Grade7, Grade8, Grade9, Grade9_5, Graded, SGC10, PSA10, BGS10, BGS10Black, CGC10Pristine, UpdatedBy, PotentialProfit, Sold, Profit, Owner, sportscardspro_id, pricecharting_id, catalog_card_id, set_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [Sport, Year, Card, Name, Number || '', Type || '', toBit(RookieCard), parseInt(SerielNumbered) || 0, parseInt(Qty) || 1, parseFloat(UngradedPrice) || 0, parseFloat(Cost) || 0, parseInt(SerialNumber) || 0, ProductType || '', PurchaseName || '', ImageUrl || '', GradingCompany || '', Grade || '', 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, '', 0.00, 0.00, 0.00, 0.00, 0.00, owner, 0.00, 0, 0.00, owner, sportscardspro_id || '', pricecharting_id || '', catalog_card_id ? parseInt(catalog_card_id) : null, set_id ? parseInt(set_id) : null]
    )
    console.log('Card added with ID:', result.insertId, { sportscardspro_id, pricecharting_id })
    // If this wasn't linked to a catalog card, queue its set for import (#2743).
    if (!catalog_card_id) enqueueSetForImport(Sport, Card, Year)
    res.json({ ok: true, id: result.insertId })
  } catch (err) {
    console.error('Add card error:', err.message)
    console.error('Error details:', err)
    res.status(500).json({ error: err.message })
  }
})

// #2747 — search a sport's Cards catalog so Add Cards can link to the exact
// card (incl. parallel) instead of typing it. Returns [] (not an error) when
// the sport has no Cards table yet, so the UI cleanly falls back to manual.
app.get('/api/mycards/catalog-search', async (req, res) => {
  const sport = String(req.query.sport || '').trim()
  const q = String(req.query.q || '').trim()
  if (!sport) return res.status(400).json({ error: 'sport required' })
  if (q.length < 2) return res.json([])
  const entry = buildSportDb()[sport.toLowerCase()]
  if (!entry || !pools[entry.db]) return res.json([])
  try {
    // The card's own SetName/Year are often blank (they live on the set row),
    // so fall back to the linked Sets row so Add Cards gets a real set + year.
    const [rows] = await pools[entry.db].query(
      `SELECT c.id AS catalog_card_id, c.set_id,
              COALESCE(NULLIF(c.SetName,''), s.SetName, '') AS SetName,
              COALESCE(NULLIF(c.Year,''), s.Year, '') AS Year,
              c.Number, c.Name, c.Variation, c.CardType, c.loose_price
         FROM Cards c LEFT JOIN \`${entry.table}\` s ON s.id = c.set_id
        WHERE c.Name LIKE ? OR c.Number = ? OR CONCAT_WS(' ', c.Name, c.Number) LIKE ?
        ORDER BY (c.Name = ?) DESC, CAST(c.Number AS SIGNED), c.Number LIMIT 40`,
      [`%${q}%`, q, `%${q}%`, q]
    )
    res.json(rows)
  } catch (err) {
    // Most likely no Cards table for this sport yet — fall back to manual.
    res.json([])
  }
})

// ── My Cards - Update full card (edit) ──────────────────────────────────────
app.put('/api/mycards/card/:id', async (req, res) => {
  const { id } = req.params
  const { owner } = req.body
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  try {
    const b = req.body
    const fields = {
      Sport: b.Sport ?? '',
      Year: b.Year ?? '',
      Card: b.Card ?? '',
      Name: b.Name ?? '',
      Number: b.Number ?? '',
      Type: b.Type ?? '',
      RookieCard: toBit(b.RookieCard),
      SerielNumbered: parseInt(b.SerielNumbered) || 0,
      Qty: parseInt(b.Qty) || 1,
      UngradedPrice: parseFloat(b.UngradedPrice) || 0,
      Cost: parseFloat(b.Cost) || 0,
      SerialNumber: parseInt(b.SerialNumber) || 0,
      ProductType: b.ProductType ?? '',
      PurchaseName: b.PurchaseName ?? '',
      ImageUrl: b.ImageUrl ?? '',
      GradingCompany: b.GradingCompany ?? '',
      Grade: b.Grade ?? '',
      sportscardspro_id: b.sportscardspro_id ?? '',
      pricecharting_id: b.pricecharting_id ?? '',
    }
    const cols = Object.keys(fields)
    const setSql = cols.map(c => `\`${c}\` = ?`).join(', ')
    const params = [...cols.map(c => fields[c]), id, owner]
    const [result] = await pools['IndCards'].query(
      `UPDATE CardValue SET ${setSql} WHERE ID = ? AND LOWER(Owner) = LOWER(?) LIMIT 1`,
      params
    )
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Card not found for this owner' })
    res.json({ ok: true, id: parseInt(id) })
  } catch (err) {
    console.error('Update card error:', err.message)
    res.status(500).json({ error: err.message })
  }
})

app.delete('/api/mycards/card/:id', async (req, res) => {
  const { id } = req.params
  const { owner } = req.query
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  try {
    await pools['IndCards'].query('DELETE FROM CardValue WHERE ID = ? AND LOWER(Owner) = LOWER(?) LIMIT 1', [id, owner])
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/mycards/numbersuggest', async (req, res) => {
  const { owner, sport, card } = req.query
  if (!owner || !sport || !card) return res.json([])
  try {
    const [rows] = await pools['IndCards'].query(
      'SELECT DISTINCT Number FROM CardValue WHERE LOWER(Owner) = LOWER(?) AND LOWER(Sport) = LOWER(?) AND LOWER(Card) = LOWER(?) AND Number IS NOT NULL ORDER BY Number LIMIT 20',
      [owner, sport, card]
    )
    res.json(rows.map(r => r.Number))
  } catch (err) {
    res.json([])
  }
})

app.get('/api/mycards/recent', async (req, res) => {
  const { owner, limit = 10 } = req.query
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  try {
    const [rows] = await pools['IndCards'].query(
      'SELECT ID, Sport, Year, Card, Name, Number, Type, RookieCard, SerielNumbered, SerialNumber, Qty, UngradedPrice, Cost, ProductType, PurchaseName, ImageUrl, GradingCompany, Grade, sportscardspro_id, pricecharting_id FROM CardValue WHERE LOWER(Owner) = LOWER(?) ORDER BY ID DESC LIMIT ?',
      [owner, parseInt(limit)]
    )
    res.json(rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/mycards/suggest', async (req, res) => {
  const { owner, q = '', sport = '' } = req.query
  if (!owner || !q) return res.json([])
  try {
    const where = ['LOWER(Owner) = LOWER(?)', 'LOWER(Name) LIKE CONCAT(\'%\', LOWER(?), \'%\')']
    const params = [owner, q]
    if (sport) { where.push('LOWER(Sport) = LOWER(?)'); params.push(sport) }
    const [rows] = await pools['IndCards'].query(
      `SELECT DISTINCT Name FROM CardValue WHERE ${where.join(' AND ')} ORDER BY Name LIMIT 8`,
      params
    )
    res.json(rows.map(r => r.Name))
  } catch (err) {
    res.json([])
  }
})

// Catalog set-name autocomplete for the Add-Card wizard (#2070). Non-admin:
// lives under /api/mycards so any signed-in user can use it (the research
// catalog endpoints are admin-only). Maps a My Cards sport label to its
// research db/table via the shared config and suggests matching set names.
app.get('/api/mycards/set-suggest', async (req, res) => {
  const { sport = '', q = '' } = req.query
  const entry = SPORT_MAP.find(s => s.label.toLowerCase() === String(sport).toLowerCase())
  if (!entry || !pools[entry.db]) return res.json([]) // sport has no catalog table
  try {
    const [rows] = await pools[entry.db].query(
      `SELECT DISTINCT SetName, Year, Brand, Category FROM \`${entry.table}\`
       WHERE SetName LIKE ? ORDER BY Year DESC, SetName ASC LIMIT 20`,
      [`%${q}%`]
    )
    res.json(rows)
  } catch { res.json([]) }
})

// ── My Cards - Individual Cards ───────────────────────────────────────────
// ── My Cards KPI history (daily snapshots powering the dashboard sparklines) ──
let _kpiSnapTableReady = false
async function ensureKpiSnapTable() {
  if (_kpiSnapTableReady || !pools['IndCards']) return
  await pools['IndCards'].query(`CREATE TABLE IF NOT EXISTS mycards_kpi_snapshots (
    id INT AUTO_INCREMENT PRIMARY KEY,
    owner VARCHAR(191) NOT NULL,
    sport VARCHAR(64) NOT NULL DEFAULT '',
    snap_date DATE NOT NULL,
    total INT DEFAULT 0,
    value_sum DECIMAL(14,2) DEFAULT 0,
    cost_sum DECIMAL(14,2) DEFAULT 0,
    UNIQUE KEY uniq_owner_sport_date (owner, sport, snap_date)
  )`)
  _kpiSnapTableReady = true
}

// Tracks the last time we wrote a snapshot for each owner+sport so the upsert
// runs at most once an hour per key instead of on every list fetch. The
// snapshot row is keyed by (owner, sport, date), so repeat writes are
// idempotent; this just collapses the write amplification of one INSERT per
// page/sort/filter change (a single sort/page burst is dozens of fetches in a
// few seconds) into one write. We throttle on elapsed time (not a date string)
// so the write always lands in MySQL's own CURDATE() row, with no missed-day
// gap at a UTC-vs-DB midnight boundary; a 1h window still guarantees any day
// with activity gets a snapshot. In-memory and per-process: a restart costs at
// most one extra write.
const _kpiSnapWriteAt = new Map()
const KPI_SNAP_THROTTLE_MS = 60 * 60 * 1000 // once per hour per key

// Upserts today's snapshot for owner+sport (throttled) and returns the last 14
// days of history as parallel arrays for the frontend sparklines. Best-effort:
// any failure returns null so the main KPI response is never blocked.
async function recordKpiSnapshot(owner, sport, stats) {
  if (!pools['IndCards'] || !stats) return null
  const s = (sport && sport !== 'All') ? sport : ''
  try {
    await ensureKpiSnapTable()
    const key = `${owner}\u0000${s}`
    const now = Date.now()
    const last = _kpiSnapWriteAt.get(key) || 0
    if (now - last >= KPI_SNAP_THROTTLE_MS) {
      await pools['IndCards'].query(
        `INSERT INTO mycards_kpi_snapshots (owner, sport, snap_date, total, value_sum, cost_sum)
         VALUES (?, ?, CURDATE(), ?, ?, ?)
         ON DUPLICATE KEY UPDATE total=VALUES(total), value_sum=VALUES(value_sum), cost_sum=VALUES(cost_sum)`,
        [owner, s, Number(stats.total || 0), Number(stats.value_sum || 0), Number(stats.cost_sum || 0)]
      )
      _kpiSnapWriteAt.set(key, now)
    }
    const [hist] = await pools['IndCards'].query(
      `SELECT total, value_sum, cost_sum FROM mycards_kpi_snapshots
       WHERE owner = ? AND sport = ? ORDER BY snap_date DESC LIMIT 14`,
      [owner, s]
    )
    const ordered = hist.reverse()
    return {
      total:  ordered.map(r => Number(r.total)),
      value:  ordered.map(r => Number(r.value_sum)),
      cost:   ordered.map(r => Number(r.cost_sum)),
      profit: ordered.map(r => Number(r.value_sum) - Number(r.cost_sum)),
    }
  } catch (e) {
    return null
  }
}

app.get('/api/mycards/individual', async (req, res) => {
  const { owner, sport = '', name = '', page = 1, perpage = 50, sort = 'Card', dir = 'desc', mapped } = req.query
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  const allowedSorts = { Year: 'Year', Card: 'Card', Name: 'Name', Number: 'Number', Qty: 'Qty', Value: 'UngradedPrice', Cost: 'Cost', Graded: 'Graded', EbayAvg: 'ebay_avg_price', EbayMed: 'ebay_median_price', EbayCount: 'ebay_active_count' }
  const sortColRaw = allowedSorts[sort] ?? 'Card'
  // Year/Number are stored as strings; sort them numerically to avoid "10" < "2"
  const sortCol = (sortColRaw === 'Year' || sortColRaw === 'Number') ? `CAST(${sortColRaw} AS SIGNED)` : sortColRaw
  const sortDir = dir === 'asc' ? 'ASC' : 'DESC'
  const limit = Math.min(parseInt(perpage), 200)
  const offset = (parseInt(page) - 1) * limit

  // Base filters (for KPIs/stats - always show full picture).
  // `Owner` uses a case-insensitive collation, so a plain `Owner = ?` is
  // equivalent to the old LOWER(Owner)=LOWER(?) but remains sargable (can use
  // the idx_owner index instead of scanning + evaluating LOWER() per row).
  const baseWhere = ['Owner = ?']
  const baseParams = [owner]
  if (sport && sport !== 'All') { baseWhere.push('LOWER(Sport) = LOWER(?)'); baseParams.push(sport) }
  if (name) { baseWhere.push(`LOWER(Name) LIKE CONCAT('%', LOWER(?), '%')`); baseParams.push(name) }
  const baseWhereSql = 'WHERE ' + baseWhere.join(' AND ')

  // Table filters (includes mapped filter for row results)
  const tableWhere = [...baseWhere]
  const tableParams = [...baseParams]
  if (mapped === 'true') { tableWhere.push("(sportscardspro_id IS NOT NULL AND sportscardspro_id != '' OR pricecharting_id IS NOT NULL AND pricecharting_id != '')") }
  if (mapped === 'false') { tableWhere.push("(sportscardspro_id IS NULL OR sportscardspro_id = '') AND (pricecharting_id IS NULL OR pricecharting_id = '')") }
  if (req.query.rookie === 'true') { tableWhere.push('RookieCard = 1') }
  if (req.query.serial === 'true') { tableWhere.push('SerielNumbered > 0') }
  const tableWhereSql = 'WHERE ' + tableWhere.join(' AND ')

  try {
    const [[rows], [countResult], [stats], [mappingStats]] = await Promise.all([
      pools['IndCards'].query(`SELECT ID, Year, Card, Name, Number, Type, Graded, RookieCard, SerielNumbered, SerialNumber, Qty, UngradedPrice, Cost, Sport, ImageUrl, GradingCompany, Grade, pricecharting_id, sportscardspro_id, catalog_card_id, set_id, price_checked_at, ebay_avg_price, ebay_median_price, ebay_active_count, ebay_checked_at FROM CardValue ${tableWhereSql} ORDER BY ${sortCol} ${sortDir}, CAST(Number AS SIGNED), Number LIMIT ? OFFSET ?`, [...tableParams, limit, offset]),
      pools['IndCards'].query(`SELECT COUNT(*) AS total FROM CardValue ${tableWhereSql}`, tableParams),
      pools['IndCards'].query(`SELECT COUNT(*) AS total, SUM(CASE WHEN RookieCard=1 THEN 1 ELSE 0 END) AS rookies, SUM(CASE WHEN SerielNumbered>0 THEN 1 ELSE 0 END) AS serial, SUM(UngradedPrice) AS value_sum, SUM(Cost) AS cost_sum FROM CardValue ${baseWhereSql}`, baseParams),
      pools['IndCards'].query(`SELECT COUNT(*) AS total_cards, SUM(CASE WHEN (sportscardspro_id IS NOT NULL AND sportscardspro_id != '') OR (pricecharting_id IS NOT NULL AND pricecharting_id != '') THEN 1 ELSE 0 END) AS mapped_cards FROM CardValue ${baseWhereSql}`, baseParams),
    ])
    const mappedCount = mappingStats[0]?.mapped_cards || 0
    const totalCount = mappingStats[0]?.total_cards || 0
    const mappingPercentage = totalCount > 0 ? Math.round((mappedCount / totalCount) * 100) : 0
    // #2746 — attach catalog-derived values to linked rows (local price stays the fallback).
    await attachCatalogValues(rows)
    // Record a daily KPI snapshot and pull recent history for sparklines (best-effort)
    const history = await recordKpiSnapshot(owner, sport, stats[0])
    // Never cache the card list - it changes as prices/stats are edited, and a
    // stale cached response is exactly what caused "row didn't refresh" bugs.
    res.set('Cache-Control', 'no-store')
    res.json({ 
      rows, 
      total: countResult[0].total, 
      stats: stats[0], 
      mapping: { mapped_cards: mappedCount, total_cards: totalCount, percentage: mappingPercentage },
      history,
      page: parseInt(page), 
      perpage: limit 
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/mycards/individual/:id', async (req, res) => {
  const { id } = req.params
  const { column, value, owner } = req.body
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  const allowed = { Year: 'int', Card: 'string', Name: 'string', Number: 'string', Type: 'string', Graded: 'string', Sport: 'string', RookieCard: 'int', SerielNumbered: 'int', SerialNumber: 'int', Qty: 'int', UngradedPrice: 'float', Cost: 'float', ImageUrl: 'string', GradingCompany: 'string', Grade: 'string', PurchaseName: 'string', ProductType: 'string', sportscardspro_id: 'string', pricecharting_id: 'string' }
  if (!allowed[column]) return res.status(400).json({ error: 'Invalid column' })
  try {
    let val = value
    if (allowed[column] === 'int') val = parseInt(value) || 0
    else if (allowed[column] === 'float') val = parseFloat(value) || 0
    else val = String(value).trim().slice(0, 255)
    // When a market value is applied, stamp when it was last refreshed so the
    // UI can show value freshness (mirrors ebay_checked_at for eBay stats).
    // Capture the prior value so the edit is auditable + revertable (#2077).
    let oldVal = null
    try {
      const [[cur]] = await pools['IndCards'].query(`SELECT \`${column}\` AS v FROM CardValue WHERE ID = ? AND LOWER(Owner) = LOWER(?) LIMIT 1`, [id, owner])
      oldVal = cur ? cur.v : null
    } catch { /* best-effort */ }
    const stampPrice = column === 'UngradedPrice' ? ', price_checked_at = NOW()' : ''
    const [result] = await pools['IndCards'].query(`UPDATE CardValue SET \`${column}\` = ?${stampPrice} WHERE ID = ? AND LOWER(Owner) = LOWER(?) LIMIT 1`, [val, id, owner])
    if (column === 'UngradedPrice' && result.affectedRows > 0) recordPriceHistory(parseInt(id), owner, val) // price-history point (#2064)
    if (result.affectedRows > 0) recordCardAudit(parseInt(id), owner, column, oldVal, val) // edit audit (#2077)
    // affectedRows is 0 when the WHERE clause (ID + Owner) didn't match any
    // row — e.g. an owner casing/whitespace mismatch or a stale card id.
    // Without this check, the query silently no-ops but still reports
    // success, so the UI shows "saved" for a change that never hit the DB
    // (surfaces on the next refresh, which re-reads the untouched row).
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Card not found for this owner — nothing was saved' })
    }
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── My Cards - CSV import / upsert (#2075) ──────────────────────────────────
// Owner-scoped bulk upsert for a user's own collection, mirroring the research
// /upsert flow. A row with a numeric `id` UPDATEs that card (only if it belongs
// to the caller); a row without an id INSERTs a new card. Column names/types are
// read from CardValue at runtime so it adapts to the schema and never writes
// unknown columns. `owner` is taken from the (middleware-forced) body owner, so
// a user can only ever write to their own cards.
app.post('/api/mycards/upsert', async (req, res) => {
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  const owner = req.body.owner
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  const { rows } = req.body
  if (!Array.isArray(rows) || rows.length === 0) return res.status(400).json({ error: 'rows array required' })
  if (rows.length > 2000) return res.status(400).json({ error: 'Maximum 2000 rows per request (the importer chunks larger files automatically)' })

  const connection = await pools['IndCards'].getConnection()
  try {
    const [colDefs] = await connection.query('SHOW COLUMNS FROM CardValue')
    const typeByCol = {}
    colDefs.forEach(c => { typeByCol[c.Field] = String(c.Type).toLowerCase() })
    const valid = new Set(Object.keys(typeByCol))
    // Columns the importer must never set from a row: identity, owner (forced),
    // and server-managed timestamps/derived stats.
    const NEVER = new Set(['ID', 'Owner', 'price_checked_at', 'ebay_checked_at', 'ebay_avg_price', 'ebay_median_price', 'ebay_active_count'])

    const sanitize = (col, v) => {
      const t = typeByCol[col] || ''
      if (v == null) return null
      const s = String(v).trim()
      if (t.startsWith('tinyint')) return s === '' ? 0 : (parseInt(s) || 0)
      if (t.startsWith('int') || t.startsWith('decimal') || t.startsWith('float') || t.startsWith('double')) return s === '' ? 0 : (Number(s) || 0)
      if (t.startsWith('date')) { const m = s.match(/^\d{4}-\d{2}-\d{2}/); return m ? m[0] : null }
      return s.slice(0, 255)
    }

    await connection.beginTransaction()
    let inserted = 0, updated = 0, skipped = 0
    for (const row of rows) {
      const idRaw = row.id ?? row.ID ?? row.Id
      const id = (idRaw != null && String(idRaw).trim() !== '') ? parseInt(idRaw) : null
      const writeCols = Object.keys(row).filter(k => valid.has(k) && !NEVER.has(k))

      if (id) {
        if (!writeCols.length) { skipped++; continue }
        const setSql = writeCols.map(c => `\`${c}\` = ?`).join(', ')
        const vals = writeCols.map(c => sanitize(c, row[c]))
        // Owner-scoped: only updates a card the caller actually owns.
        const [r] = await connection.query(
          `UPDATE CardValue SET ${setSql} WHERE ID = ? AND LOWER(Owner) = LOWER(?) LIMIT 1`,
          [...vals, id, owner]
        )
        if (r.affectedRows > 0) updated++; else skipped++
      } else {
        const obj = {}
        for (const c of writeCols) obj[c] = sanitize(c, row[c])
        // A new card needs at least a Name or Card (set) to be meaningful.
        if (!(obj.Name || obj.Card)) { skipped++; continue }
        obj.Owner = owner
        const icols = Object.keys(obj)
        await connection.query(
          `INSERT INTO CardValue (${icols.map(c => `\`${c}\``).join(', ')}) VALUES (${icols.map(() => '?').join(', ')})`,
          icols.map(c => obj[c])
        )
        inserted++
      }
    }
    await connection.commit()
    res.json({ ok: true, inserted, updated, skipped, total: rows.length })
  } catch (err) {
    await connection.rollback()
    res.status(500).json({ error: err.message })
  } finally {
    connection.release()
  }
})

// ── My Cards - eBay Search (Task 1601) ──────────────────────────────────────
app.post('/api/mycards/ebay-search', async (req, res) => {
  const { cardId, cardName, cardNumber, year, sport, owner } = req.body
  if (!(await requireTier(owner, 'elite', res))) return

  if (!cardId || !owner) {
    return res.status(400).json({ error: 'cardId and owner are required' })
  }

  try {
    // Search REAL active eBay listings via the Browse API using the app-level
    // (client-credentials) token - this is public marketplace data, not tied
    // to the user's own eBay account, so it works whether or not they've
    // connected. NOTE: Browse returns ACTIVE listings (asking prices) only,
    // not sold prices. True sold-comp history requires the Marketplace
    // Insights API (separate eBay approval); swap the data source here once
    // that access is granted.
    const query = [year, cardName, cardNumber ? `#${cardNumber}` : '', sport, 'card']
      .filter(Boolean).join(' ').trim()

    const { default: EbayBrowseService } = await import('./src/services/ebayBrowse.js')
    const oauth = await getEbayOAuth()
    const browse = new EbayBrowseService(oauth) // no userId -> app-level token
    const result = await browse.searchItems(query, { limit: 50 })

    // Map Browse API item summaries to the shape the frontend expects.
    const listings = (result.items || []).map(it => ({
      id: it.itemId,
      title: it.title,
      price: parseFloat(it.price?.value || 0),
      currency: it.price?.currency || 'USD',
      condition: it.condition || 'Unspecified',
      seller: it.seller?.username || 'eBay seller',
      sellerRating: it.seller?.feedbackPercentage != null ? Number(it.seller.feedbackPercentage) : null,
      imageUrl: it.image?.imageUrl || it.thumbnailImages?.[0]?.imageUrl || null,
      itemWebUrl: it.itemWebUrl || null,
      listingType: 'ACTIVE',
    })).filter(l => l.price > 0)

    const prices = listings.map(l => l.price).sort((a, b) => a - b)
    const averagePrice = prices.length ? prices.reduce((a, b) => a + b, 0) / prices.length : 0
    const medianPrice = prices.length ? prices[Math.floor(prices.length / 2)] : 0

    res.json({
      ok: true,
      cardId,
      query,
      listings,
      averagePrice,
      medianPrice,
      minPrice: prices[0] || 0,
      maxPrice: prices[prices.length - 1] || 0,
      count: listings.length,
      dataType: 'ACTIVE_LISTINGS',
      note: 'Active eBay listings (current asking prices), not sold prices. Sold-comp history requires eBay Marketplace Insights API access.',
    })
  } catch (err) {
    console.error('[eBay Search Error]', err.message)
    res.status(500).json({ error: err.message })
  }
})

// ── My Cards - Save eBay active-listing stats onto the card ─────────────────
// Persists the current eBay market snapshot (avg/median asking price + active
// listing count) to the card record, timestamped. Powered by the "Save to
// card" action in the eBay Listings tab.
app.post('/api/mycards/save-ebay-stats/:cardId', async (req, res) => {
  const { cardId } = req.params
  const { owner, avg, median, count } = req.body
  if (!owner) return res.status(400).json({ error: 'owner is required' })
  if (!(await requireTier(owner, 'elite', res))) return
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  // Guard: never persist an empty eBay snapshot (no listings found). Writing
  // 0/0/0 would populate the card's eBay pills with misleading zeros.
  if (count == null || parseInt(count) <= 0) {
    return res.status(400).json({ error: 'No eBay listings to save for this card' })
  }

  try {
    const [result] = await pools['IndCards'].query(
      `UPDATE CardValue
       SET ebay_avg_price = ?, ebay_median_price = ?, ebay_active_count = ?, ebay_checked_at = NOW()
       WHERE ID = ? AND LOWER(Owner) = LOWER(?) LIMIT 1`,
      [
        avg != null ? parseFloat(avg) : null,
        median != null ? parseFloat(median) : null,
        count != null ? parseInt(count) : null,
        cardId, owner,
      ]
    )
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Card not found for this owner — nothing was saved' })
    }
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── My Cards - eBay SOLD Search (Marketplace Insights) ──────────────────────
// Returns recent SOLD/completed listings (real sold comps) via the
// Marketplace Insights API. This requires eBay to have approved the
// application's Marketplace Insights access; until then it returns a clean
// "pending approval" response (409 / EBAY_INSIGHTS_NOT_APPROVED) so the UI
// can show an informative message instead of an error.
app.post('/api/mycards/ebay-sold-search', async (req, res) => {
  const { cardId, cardName, cardNumber, year, sport, owner } = req.body
  if (!(await requireTier(owner, 'elite', res))) return
  if (!cardId || !owner) {
    return res.status(400).json({ error: 'cardId and owner are required' })
  }

  try {
    const query = [year, cardName, cardNumber ? `#${cardNumber}` : '', sport, 'card']
      .filter(Boolean).join(' ').trim()

    const { default: EbayInsightsService } = await import('./src/services/ebayInsights.js')
    const oauth = await getEbayOAuth()
    const insights = new EbayInsightsService(oauth)
    const result = await insights.searchSoldItems(query, { limit: 50 })

    res.json({
      ok: true,
      cardId,
      query,
      listings: result.listings,
      averagePrice: result.averagePrice,
      medianPrice: result.medianPrice,
      minPrice: result.minPrice,
      maxPrice: result.maxPrice,
      count: result.count,
      dataType: 'SOLD_LISTINGS',
      note: 'Recent sold prices from eBay Marketplace Insights (approx. last 90 days).',
    })
  } catch (err) {
    if (err.code === 'EBAY_INSIGHTS_NOT_APPROVED') {
      return res.status(409).json({ error: err.message, code: err.code })
    }
    console.error('[eBay Sold Search Error]', err.message)
    res.status(500).json({ error: err.message })
  }
})

// ── My Cards - Market Value (PriceCharting / SportsCardsPro graded values) ──
// Returns a card's linked product's full grade-tier market values. Powers the
// "Market value" tab of the card eBay panel - real sales-derived card pricing
// (loose through PSA/BGS/CGC/SGC 10) that we already subscribe to, used in
// place of eBay Marketplace Insights (which eBay declined). Provider is chosen
// by which id column is populated (both providers share one API contract).
app.get('/api/mycards/market-value/:cardId', async (req, res) => {
  const { cardId } = req.params
  const { owner } = req.query
  if (!owner) return res.status(400).json({ error: 'owner is required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })

  try {
    const [[card]] = await pools['IndCards'].query(
      'SELECT sportscardspro_id, pricecharting_id FROM CardValue WHERE ID = ? AND LOWER(Owner) = LOWER(?) LIMIT 1',
      [cardId, owner]
    )
    if (!card) return res.status(404).json({ error: 'Card not found' })

    const useScp = !!card.sportscardspro_id
    const productId = card.sportscardspro_id || card.pricecharting_id
    if (!productId) {
      return res.json({ linked: false })
    }

    const apiKey = useScp ? process.env.SPORTSCARDSPRO_API_KEY : process.env.PRICECHARTING_API_KEY
    const apiUrl = (useScp ? process.env.SPORTSCARDSPRO_API_URL : process.env.PRICECHARTING_API_URL)
      || (useScp ? 'https://www.sportscardspro.com' : 'https://www.pricecharting.com')
    if (!apiKey) return res.status(500).json({ error: 'Price API key not configured' })

    const response = await fetch(`${apiUrl}/api/product?t=${apiKey}&id=${encodeURIComponent(productId)}`)
    const data = await response.json()
    if (!response.ok || data.status === 'error') {
      return res.status(response.status || 400).json({ error: data['error-message'] || 'Price API error' })
    }

    const priced = centsToDollars(data)
    res.json({
      linked: true,
      source: useScp ? 'sportscardspro' : 'pricecharting',
      productId,
      productName: data['product-name'] || null,
      consoleName: data['console-name'] || null,
      releaseDate: data['release-date'] || null,
      salesVolume: data['sales-volume'] ?? null,
      // Grade-tier mapping per src/constants/cardFields.js CARD_PRICE_TIERS.
      tiers: {
        ungraded: priced['loose-price'],
        grade7: priced['cib-price'],
        grade8: priced['new-price'],
        grade9: priced['graded-price'],
        grade95: priced['box-only-price'],
        psa10: priced['manual-only-price'],
        bgs10: priced['bgs-10-price'],
        cgc10: priced['condition-17-price'],
        sgc10: priced['condition-18-price'],
      },
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── My Cards - All Summary ──────────────────────────────────────────────────
app.get('/api/mycards/summary', async (req, res) => {
  const { owner } = req.query
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards database not configured' })
  try {
    const [[rows], [totals], [overallMapping], [freshness]] = await Promise.all([
      pools['IndCards'].query(`SELECT Sport, COUNT(*) AS TotalCards, SUM(UngradedPrice) AS TotalValue, SUM(Cost) AS TotalCost, SUM(CASE WHEN (sportscardspro_id IS NOT NULL AND sportscardspro_id != '') OR (pricecharting_id IS NOT NULL AND pricecharting_id != '') THEN 1 ELSE 0 END) AS MappedCards FROM CardValue WHERE Owner = ? GROUP BY Sport ORDER BY Sport`, [owner]),
      pools['IndCards'].query(`SELECT COUNT(*) AS TotalCards, SUM(UngradedPrice) AS TotalValue, SUM(Cost) AS TotalCost FROM CardValue WHERE Owner = ?`, [owner]),
      pools['IndCards'].query(`SELECT COUNT(*) AS total_cards, SUM(CASE WHEN (sportscardspro_id IS NOT NULL AND sportscardspro_id != '') OR (pricecharting_id IS NOT NULL AND pricecharting_id != '') THEN 1 ELSE 0 END) AS mapped_cards FROM CardValue WHERE Owner = ?`, [owner]),
      // Price freshness for trust signals (#2717): when values were last/first
      // refreshed and how many cards carry a checked price. Source is always
      // SportsCardsPro (sports) / PriceCharting (non-sports).
      pools['IndCards'].query(`SELECT MAX(price_checked_at) AS last_checked, MIN(price_checked_at) AS oldest_checked, COUNT(price_checked_at) AS priced_cards FROM CardValue WHERE Owner = ?`, [owner]),
    ])
    
    // Calculate completion percentage for each sport
    const enrichedRows = rows.map(row => ({
      ...row,
      CompletionPercentage: row.TotalCards > 0 ? Math.round((row.MappedCards / row.TotalCards) * 100) : 0
    }))
    
    const overallMappedCount = overallMapping[0]?.mapped_cards || 0
    const overallTotalCount = overallMapping[0]?.total_cards || 0
    const overallMappingPercentage = overallTotalCount > 0 ? Math.round((overallMappedCount / overallTotalCount) * 100) : 0
    
    res.json({ 
      rows: enrichedRows, 
      totals: totals[0],
      mapping: { mapped_cards: overallMappedCount, total_cards: overallTotalCount, percentage: overallMappingPercentage },
      freshness: {
        last_checked: freshness[0]?.last_checked || null,
        oldest_checked: freshness[0]?.oldest_checked || null,
        priced_cards: Number(freshness[0]?.priced_cards || 0),
        source: 'SportsCardsPro / PriceCharting',
      }
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── My Cards - Weekly digest content (task 2715) ───────────────────────────
// Computes the "your collection moved +$X; N wishlist cards hit target" summary
// that powers the in-app weekly digest preview (and, once an email provider is
// configured, the opt-in weekly email). Reads the KPI snapshot series for the
// value delta and the wishlist notifications for recent target hits. Fail-soft:
// missing history just yields nulls, never an error.
app.get('/api/mycards/digest', async (req, res) => {
  const { owner } = req.query
  const days = Math.min(Math.max(parseInt(req.query.days) || 7, 1), 31)
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  const P = pools['IndCards']
  try {
    // Latest snapshot and the one closest to `days` ago (all-sports row: sport='').
    const [latestRows] = await P.query(
      `SELECT value_sum, cost_sum, total, snap_date FROM mycards_kpi_snapshots
        WHERE owner = ? AND sport = '' ORDER BY snap_date DESC LIMIT 1`, [owner]
    ).catch(() => [[]])
    const [priorRows] = await P.query(
      `SELECT value_sum, snap_date FROM mycards_kpi_snapshots
        WHERE owner = ? AND sport = '' AND snap_date <= (CURDATE() - INTERVAL ? DAY)
        ORDER BY snap_date DESC LIMIT 1`, [owner, days]
    ).catch(() => [[]])
    // Fallback: if no snapshot old enough, use the earliest we have.
    let prior = priorRows[0]
    if (!prior) {
      const [earliest] = await P.query(
        `SELECT value_sum, snap_date FROM mycards_kpi_snapshots
          WHERE owner = ? AND sport = '' ORDER BY snap_date ASC LIMIT 1`, [owner]
      ).catch(() => [[]])
      prior = earliest[0]
    }
    // Wishlist target hits in the window.
    const [hits] = await P.query(
      `SELECT Name, new_price, target_price, created_at FROM wishlist_notifications
        WHERE LOWER(Owner) = LOWER(?) AND created_at >= (NOW() - INTERVAL ? DAY)
        ORDER BY created_at DESC LIMIT 20`, [owner, days]
    ).catch(() => [[]])

    const valueNow = latestRows[0] ? Number(latestRows[0].value_sum) : null
    const valueThen = prior ? Number(prior.value_sum) : null
    const valueChange = (valueNow != null && valueThen != null) ? valueNow - valueThen : null
    const valueChangePct = (valueChange != null && valueThen) ? (valueChange / valueThen) * 100 : null

    res.json({
      periodDays: days,
      generatedAt: new Date().toISOString(),
      value: {
        now: valueNow,
        then: valueThen,
        change: valueChange,
        changePct: valueChangePct,
        since: prior?.snap_date || null,
        totalCards: latestRows[0] ? Number(latestRows[0].total) : null,
      },
      wishlistHits: (hits || []).map(h => ({
        name: h.Name, price: h.new_price == null ? null : Number(h.new_price),
        target: h.target_price == null ? null : Number(h.target_price), at: h.created_at,
      })),
      // Email delivery is not wired yet (no email provider configured); this
      // content powers the in-app preview and is the ready seam for sending.
      emailDelivery: 'not_configured',
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── My Cards - Collection Insights (health score, coverage, top movers) ─────
app.get('/api/mycards/insights', async (req, res) => {
  const { owner } = req.query
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards database not configured' })
  try {
    const ownerWhere = `LOWER(Owner) = LOWER(?)`
    await ensureCardPriceHistory()
    // Genuine "movers" from the price-history series: biggest change between a
    // card's two most recent recorded prices (#2064). Empty until history
    // accrues (it starts filling on price edits/refreshes), degrades cleanly.
    const moversQuery = pools['IndCards'].query(
      `WITH ranked AS (
         SELECT card_id, ungraded_price,
                ROW_NUMBER() OVER (PARTITION BY card_id ORDER BY recorded_at DESC) rn
         FROM card_price_history
       )
       SELECT cv.ID, cv.Name, cv.Card, cv.Sport,
              l.ungraded_price AS current, p.ungraded_price AS previous,
              (l.ungraded_price - p.ungraded_price) AS delta
       FROM ranked l
       JOIN ranked p ON p.card_id = l.card_id AND p.rn = 2
       JOIN CardValue cv ON cv.ID = l.card_id AND ${ownerWhere}
       WHERE l.rn = 1 AND l.ungraded_price <> p.ungraded_price
       ORDER BY ABS(l.ungraded_price - p.ungraded_price) DESC
       LIMIT 5`,
      [owner]
    ).catch(() => [[]]) // window fn / empty table tolerant
    const [[agg], [topMovers], [movers]] = await Promise.all([
      pools['IndCards'].query(
        `SELECT
           COUNT(*) AS total,
           SUM(UngradedPrice) AS value_sum,
           SUM(Cost) AS cost_sum,
           SUM(CASE WHEN (sportscardspro_id IS NOT NULL AND sportscardspro_id != '') OR (pricecharting_id IS NOT NULL AND pricecharting_id != '') THEN 1 ELSE 0 END) AS mapped,
           SUM(CASE WHEN UngradedPrice > 0 THEN 1 ELSE 0 END) AS priced,
           SUM(CASE WHEN Cost > 0 THEN 1 ELSE 0 END) AS costed,
           SUM(CASE WHEN UngradedPrice IS NULL OR UngradedPrice = 0 THEN 1 ELSE 0 END) AS needs_price
         FROM CardValue WHERE ${ownerWhere}`,
        [owner]
      ),
      pools['IndCards'].query(
        `SELECT ID, Sport, Year, Card, Name, Number, UngradedPrice, Cost
         FROM CardValue WHERE ${ownerWhere} ORDER BY UngradedPrice DESC LIMIT 10`,
        [owner]
      ),
      moversQuery,
    ])
    const a = agg[0] || {}
    const total = Number(a.total || 0)
    const mappedPct = total ? Math.round((a.mapped / total) * 100) : 0
    const pricedPct = total ? Math.round((a.priced / total) * 100) : 0
    const costedPct = total ? Math.round((a.costed / total) * 100) : 0
    // Health score: weighted blend of mapping, price coverage, and cost coverage
    const healthScore = Math.round(mappedPct * 0.4 + pricedPct * 0.4 + costedPct * 0.2)
    res.json({
      totals: {
        total,
        value: Number(a.value_sum || 0),
        cost: Number(a.cost_sum || 0),
        profitLoss: Number(a.value_sum || 0) - Number(a.cost_sum || 0),
      },
      coverage: { mappedPct, pricedPct, costedPct, needsPrice: Number(a.needs_price || 0) },
      healthScore,
      // Renamed from the misleading "topMovers" (#2048): this is simply the
      // highest-value cards (ORDER BY UngradedPrice), not price-movement data.
      topValue: topMovers,
      // Genuine price movers from the history series (#2064).
      topMovers: movers || [],
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Learn Hub - content analytics ────────────────────────────────────────
async function ensureLearnEvents() {
  await pools['IndCards'].query(
    `CREATE TABLE IF NOT EXISTS learn_events (
      id INT AUTO_INCREMENT PRIMARY KEY,
      section VARCHAR(64),
      event VARCHAR(32),
      owner VARCHAR(64),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`
  ).catch(() => {})
}

app.post('/api/learn/track', async (req, res) => {
  const { section, event = 'view', owner = '' } = req.body || {}
  if (!section) return res.status(400).json({ error: 'section required' })
  if (!pools['IndCards']) return res.json({ ok: false })
  try {
    await ensureLearnEvents()
    await pools['IndCards'].query(
      'INSERT INTO learn_events (section, event, owner) VALUES (?, ?, ?)',
      [String(section).slice(0, 64), String(event).slice(0, 32), String(owner).slice(0, 64)]
    )
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/learn/popular', async (req, res) => {
  if (!pools['IndCards']) return res.json({ rows: [] })
  try {
    await ensureLearnEvents()
    const [rows] = await pools['IndCards'].query(
      `SELECT section, COUNT(*) AS views FROM learn_events WHERE event = 'view' GROUP BY section ORDER BY views DESC LIMIT 8`
    )
    res.json({ rows })
  } catch (err) {
    res.json({ rows: [] })
  }
})

// ── My Cards - Purchase Name Summary ────────────────────────────────────────
app.get('/api/mycards/purchase-summary', async (req, res) => {
  const { owner, search = '' } = req.query
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards database not configured' })
  // Optional server-side filter on purchase name (#2062) — only narrows the
  // per-purchase rows; the overall totals/mapping stay whole-collection.
  const nameLike = search ? " AND IFNULL(PurchaseName, '') LIKE ?" : ''
  const rowsParams = search ? [owner, `%${search}%`] : [owner]
  try {
    const [[rows], [totals], [overallMapping]] = await Promise.all([
      pools['IndCards'].query(
        `SELECT IFNULL(PurchaseName, '') AS PurchaseName, COUNT(*) AS TotalCards, SUM(UngradedPrice) AS TotalValue, SUM(Cost) AS TotalCost, SUM(CASE WHEN (sportscardspro_id IS NOT NULL AND sportscardspro_id != '') OR (pricecharting_id IS NOT NULL AND pricecharting_id != '') THEN 1 ELSE 0 END) AS MappedCards FROM CardValue WHERE LOWER(Owner) = LOWER(?)${nameLike} GROUP BY IFNULL(PurchaseName, '') ORDER BY PurchaseName`,
        rowsParams
      ),
      pools['IndCards'].query(
        `SELECT COUNT(*) AS TotalCards, SUM(UngradedPrice) AS TotalValue, SUM(Cost) AS TotalCost FROM CardValue WHERE LOWER(Owner) = LOWER(?)`,
        [owner]
      ),
      pools['IndCards'].query(
        `SELECT COUNT(*) AS total_cards, SUM(CASE WHEN (sportscardspro_id IS NOT NULL AND sportscardspro_id != '') OR (pricecharting_id IS NOT NULL AND pricecharting_id != '') THEN 1 ELSE 0 END) AS mapped_cards FROM CardValue WHERE LOWER(Owner) = LOWER(?)`,
        [owner]
      ),
    ])
    const enrichedRows = rows.map(row => ({
      ...row,
      CompletionPercentage: row.TotalCards > 0 ? Math.round((row.MappedCards / row.TotalCards) * 100) : 0
    }))
    const overallMappedCount = overallMapping[0]?.mapped_cards || 0
    const overallTotalCount = overallMapping[0]?.total_cards || 0
    const overallMappingPercentage = overallTotalCount > 0 ? Math.round((overallMappedCount / overallTotalCount) * 100) : 0
    res.json({ rows: enrichedRows, totals: totals[0], mapping: { mapped_cards: overallMappedCount, total_cards: overallTotalCount, percentage: overallMappingPercentage } })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// My Cards - Product Type summary (#2692) — the Purchase Name tab's second
// view, re-grouping the collection by ProductType instead of purchase name.
app.get('/api/mycards/producttype-summary', async (req, res) => {
  const { owner, search = '' } = req.query
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards database not configured' })
  const nameLike = search ? " AND IFNULL(ProductType, '') LIKE ?" : ''
  const rowsParams = search ? [owner, `%${search}%`] : [owner]
  try {
    const [[rows], [totals], [overallMapping]] = await Promise.all([
      pools['IndCards'].query(
        `SELECT IFNULL(ProductType, '') AS ProductType, COUNT(*) AS TotalCards, SUM(UngradedPrice) AS TotalValue, SUM(Cost) AS TotalCost, SUM(CASE WHEN (sportscardspro_id IS NOT NULL AND sportscardspro_id != '') OR (pricecharting_id IS NOT NULL AND pricecharting_id != '') THEN 1 ELSE 0 END) AS MappedCards FROM CardValue WHERE LOWER(Owner) = LOWER(?)${nameLike} GROUP BY IFNULL(ProductType, '') ORDER BY TotalValue DESC`,
        rowsParams
      ),
      pools['IndCards'].query(
        `SELECT COUNT(*) AS TotalCards, SUM(UngradedPrice) AS TotalValue, SUM(Cost) AS TotalCost FROM CardValue WHERE LOWER(Owner) = LOWER(?)`,
        [owner]
      ),
      pools['IndCards'].query(
        `SELECT COUNT(*) AS total_cards, SUM(CASE WHEN (sportscardspro_id IS NOT NULL AND sportscardspro_id != '') OR (pricecharting_id IS NOT NULL AND pricecharting_id != '') THEN 1 ELSE 0 END) AS mapped_cards FROM CardValue WHERE LOWER(Owner) = LOWER(?)`,
        [owner]
      ),
    ])
    const enrichedRows = rows.map(row => ({ ...row, CompletionPercentage: row.TotalCards > 0 ? Math.round((row.MappedCards / row.TotalCards) * 100) : 0 }))
    const m = overallMapping[0] || {}
    const pct = m.total_cards > 0 ? Math.round((m.mapped_cards / m.total_cards) * 100) : 0
    res.json({ rows: enrichedRows, totals: totals[0], mapping: { mapped_cards: m.mapped_cards || 0, total_cards: m.total_cards || 0, percentage: pct } })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Cards in one purchase group (#2691) — drives the expandable carrot in the
// Purchase Name tab. Owner-scoped; `name` is the exact PurchaseName ('' = none).
app.get('/api/mycards/by-purchase', async (req, res) => {
  const { owner, name = '' } = req.query
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards database not configured' })
  try {
    const [rows] = await pools['IndCards'].query(
      `SELECT ID, Sport, Year, Card, Name, Number, Type, ProductType, Qty, UngradedPrice, Cost,
              GradingCompany, Grade, sportscardspro_id, pricecharting_id
         FROM CardValue
        WHERE LOWER(Owner) = LOWER(?) AND IFNULL(PurchaseName, '') = ?
        ORDER BY Card, CAST(Number AS SIGNED), Number`,
      [owner, name]
    )
    res.json({ rows })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── My Cards - Player Summary ───────────────────────────────────────────────
app.get('/api/mycards/player-summary', async (req, res) => {
  const { owner, sport, name } = req.query
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards database not configured' })
  try {
    const where = [`LOWER(Owner) = LOWER(?)`]
    const params = [owner]
    // sport is optional: omitted or "All" aggregates players across all sports
    if (sport && sport !== 'All') { where.push(`LOWER(Sport) = LOWER(?)`); params.push(sport) }
    if (name) { where.push(`LOWER(Name) LIKE CONCAT('%', LOWER(?), '%')`); params.push(name) }
    const whereSql = 'WHERE ' + where.join(' AND ')

    const [[rows], [totals], [overallMapping]] = await Promise.all([
      pools['IndCards'].query(
        `SELECT IFNULL(Name, '') AS Name, COUNT(*) AS TotalCards, SUM(UngradedPrice) AS TotalValue, SUM(Cost) AS TotalCost, SUM(CASE WHEN (sportscardspro_id IS NOT NULL AND sportscardspro_id != '') OR (pricecharting_id IS NOT NULL AND pricecharting_id != '') THEN 1 ELSE 0 END) AS MappedCards FROM CardValue ${whereSql} GROUP BY IFNULL(Name, '') ORDER BY Name`,
        params
      ),
      pools['IndCards'].query(
        `SELECT COUNT(*) AS TotalCards, SUM(UngradedPrice) AS TotalValue, SUM(Cost) AS TotalCost FROM CardValue ${whereSql}`,
        params
      ),
      pools['IndCards'].query(
        `SELECT COUNT(*) AS total_cards, SUM(CASE WHEN (sportscardspro_id IS NOT NULL AND sportscardspro_id != '') OR (pricecharting_id IS NOT NULL AND pricecharting_id != '') THEN 1 ELSE 0 END) AS mapped_cards FROM CardValue ${whereSql}`,
        params
      ),
    ])
    const enrichedRows = rows.map(row => ({
      ...row,
      CompletionPercentage: row.TotalCards > 0 ? Math.round((row.MappedCards / row.TotalCards) * 100) : 0
    }))
    const overallMappedCount = overallMapping[0]?.mapped_cards || 0
    const overallTotalCount = overallMapping[0]?.total_cards || 0
    const overallMappingPercentage = overallTotalCount > 0 ? Math.round((overallMappedCount / overallTotalCount) * 100) : 0
    res.json({ rows: enrichedRows, totals: totals[0], mapping: { mapped_cards: overallMappedCount, total_cards: overallTotalCount, percentage: overallMappingPercentage } })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── My Cards - Mass eBay Update (Task 1603) ─────────────────────────────────
app.post('/api/mycards/mass-ebay-update', async (req, res) => {
  const { owner } = req.body
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  if (!(await requireTier(owner, 'elite', res))) return
  
  try {
    // Import the job
    const EbayUpdateJob = (await import('./src/jobs/updateEbayPrices.js')).default
    const { createPriceHistoryTable, addEbayValueColumn } = await import('./src/jobs/updateEbayPrices.js')
    
    // Ensure tables exist
    await createPriceHistoryTable(pools['IndCards'])
    await addEbayValueColumn(pools['IndCards'])
    
    // Run the job
    const job = new EbayUpdateJob(pools['IndCards'])
    const summary = await job.run()
    
    res.json({
      ok: true,
      message: 'Mass eBay update completed',
      ...summary
    })
  } catch (err) {
    console.error('[Mass eBay Update Error]', err.message)
    res.status(500).json({ error: err.message })
  }
})

// ── My Cards - Get Alerts (Task 1604) ───────────────────────────────────────
app.get('/api/mycards/alerts', async (req, res) => {
  const { owner } = req.query
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  
  try {
    const { getCardAlerts, getAlertStats, createAlertsTable } = await import('./src/services/alertService.js')
    
    // Ensure alerts table exists
    await createAlertsTable(pools['IndCards'])
    
    // Get alerts and stats
    const [alerts, stats] = await Promise.all([
      getCardAlerts(pools['IndCards'], owner, 50),
      getAlertStats(pools['IndCards'], owner)
    ])
    
    res.json({
      ok: true,
      alerts,
      stats
    })
  } catch (err) {
    console.error('[Get Alerts Error]', err.message)
    res.status(500).json({ error: err.message })
  }
})

// ── My Cards - Dismiss Alert (Task 1604) ────────────────────────────────────
app.post('/api/mycards/alerts/:id/dismiss', async (req, res) => {
  const { id } = req.params
  const { owner } = req.body
  
  if (!id || !owner) return res.status(400).json({ error: 'Alert ID and owner required' })
  
  try {
    const { dismissAlert } = await import('./src/services/alertService.js')
    
    const success = await dismissAlert(pools['IndCards'], id)
    
    res.json({
      ok: success,
      message: success ? 'Alert dismissed' : 'Failed to dismiss alert'
    })
  } catch (err) {
    console.error('[Dismiss Alert Error]', err.message)
    res.status(500).json({ error: err.message })
  }
})

// ── Analysis ─────────────────────────────────────────────────────────────────
// Cross-Sport aggregation hits ~23 sport DBs, so cache the result briefly
// (task #2455) to avoid re-scanning every set table on each page load/refresh.
let crosssportCache = { ts: 0, data: null }
const CROSSSPORT_TTL = 2 * 60 * 1000
app.get('/api/analysis/crosssport', async (req, res) => {
  const now = Date.now()
  if (crosssportCache.data && now - crosssportCache.ts < CROSSSPORT_TTL && req.query.refresh !== '1') {
    return res.json(crosssportCache.data)
  }
  const sportMap = SPORT_MAP
  try {
    const results = await Promise.all(
      sportMap.map(async s => {
        if (!pools[s.db]) return { key: s.key, label: s.label, icon: s.icon, totalSets: 0, totalCards: 0, totalValue: 0, cardListCount: 0, error: 'Not configured' }
        try {
          const [[row]] = await pools[s.db].query(`SELECT COUNT(*) AS totalSets, SUM(TotalCards) AS totalCards, SUM(TotalValue) AS totalValue, SUM(CardList) AS cardListCount FROM \`${s.table}\``)
          return { key: s.key, label: s.label, icon: s.icon, totalSets: Number(row.totalSets ?? 0), totalCards: Number(row.totalCards ?? 0), totalValue: Number(row.totalValue ?? 0), cardListCount: Number(row.cardListCount ?? 0) }
        } catch {
          return { key: s.key, label: s.label, icon: s.icon, totalSets: 0, totalCards: 0, totalValue: 0, cardListCount: 0, error: true }
        }
      })
    )
    crosssportCache = { ts: now, data: results }
    res.json(results)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── PriceInfo Analysis ───────────────────────────────────────────────────────
app.get('/api/analysis/priceinfo', async (req, res) => {
  const sportMap = SPORT_MAP
  try {
    const results = await Promise.all(
      sportMap.map(async s => {
        if (!pools[s.db]) return { key: s.key, label: s.label, icon: s.icon, total: 0, priced: 0, unpriced: 0, pct: 0, error: 'Not configured' }
        try {
          const [rows] = await pools[s.db].query(
            `SELECT PriceInfo, COUNT(*) AS cnt FROM \`${s.table}\` GROUP BY PriceInfo`
          )
          const priced   = rows.find(r => r.PriceInfo == 1)?.cnt ?? 0
          const unpriced = rows.find(r => r.PriceInfo == 0)?.cnt ?? 0
          const total    = Number(priced) + Number(unpriced)
          return { key: s.key, label: s.label, icon: s.icon, total, priced: Number(priced), unpriced: Number(unpriced), pct: total > 0 ? Math.round((priced / total) * 100) : 0 }
        } catch {
          return { key: s.key, label: s.label, icon: s.icon, total: 0, priced: 0, unpriced: 0, pct: 0, error: true }
        }
      })
    )
    res.json(results)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── CardList Analysis ───────────────────────────────────────────────────────
app.get('/api/analysis/cardlist', async (req, res) => {
  const sportMap = SPORT_MAP
  try {
    const results = await Promise.all(
      sportMap.map(async s => {
        if (!pools[s.db]) return { key: s.key, label: s.label, icon: s.icon, total: 0, listed: 0, unlisted: 0, pct: 0, error: 'Not configured' }
        try {
          const [rows] = await pools[s.db].query(
            `SELECT CardList, COUNT(*) AS cnt FROM \`${s.table}\` GROUP BY CardList`
          )
          const listed   = rows.find(r => r.CardList == 1)?.cnt ?? 0
          const unlisted = rows.find(r => r.CardList == 0)?.cnt ?? 0
          const total    = Number(listed) + Number(unlisted)
          return { key: s.key, label: s.label, icon: s.icon, total, listed: Number(listed), unlisted: Number(unlisted), pct: total > 0 ? Math.round((listed / total) * 100) : 0 }
        } catch {
          return { key: s.key, label: s.label, icon: s.icon, total: 0, listed: 0, unlisted: 0, pct: 0, error: true }
        }
      })
    )
    res.json(results)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Advanced Search: cross-sport set search (task #2449) ──────────────────────
// Backs the Discover > Advanced Search page. Searches the <Sport>Sets catalog
// across all sports (or one chosen sport) by keyword/year/brand/category.
// Internal DB/table names are never returned (public page).
app.get('/api/analysis/search-sets', async (req, res) => {
  const q = String(req.query.q || '').trim()
  const sport = String(req.query.sport || '').trim()
  const year = String(req.query.year || '').trim()
  const brand = String(req.query.brand || '').trim()
  const category = String(req.query.category || '').trim()
  if (!q && !sport && !year && !brand && !category) {
    return res.json({ results: [], count: 0, hint: 'Enter at least one search criterion.' })
  }
  const targets = sport
    ? SPORT_MAP.filter(s => s.key === sport || s.label.toLowerCase() === sport.toLowerCase())
    : SPORT_MAP
  const perSportLimit = sport ? 300 : 25 // cap per sport when scanning all sports
  try {
    const nested = await Promise.all(targets.map(async s => {
      if (!pools[s.db]) return []
      const where = []
      const params = []
      if (q) { where.push('SetName LIKE ?'); params.push(`%${q}%`) }
      if (year) { where.push('Year = ?'); params.push(year) }
      if (brand) { where.push('Brand = ?'); params.push(brand) }
      if (category) { where.push('Category = ?'); params.push(category) }
      const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''
      try {
        const [rows] = await pools[s.db].query(
          `SELECT id, SetName, Year, Brand, Category, TotalCards FROM \`${s.table}\` ${whereSql} ORDER BY TotalCards DESC LIMIT ?`,
          [...params, perSportLimit]
        )
        return rows.map(r => ({
          id: r.id, sport: s.label, sportKey: s.key, icon: s.icon,
          setName: r.SetName, year: r.Year, brand: r.Brand, category: r.Category,
          totalCards: Number(r.TotalCards ?? 0),
        }))
      } catch { return [] }
    }))
    const results = nested.flat().sort((a, b) => b.totalCards - a.totalCards).slice(0, 500)
    res.json({ results, count: results.length })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Custom Reports: guided report builder (task #2457) ────────────────────────
// Replaces the old raw-SQL path (client-supplied SQL to /api/:db/query). The
// client now picks a sport + a whitelisted report id; the query is a fixed,
// safe template built server-side. The table name comes from SPORT_MAP, never
// from the client, so there is no SQL injection or DB-name exposure.
const REPORT_DEFS = {
  no_price:         { label: 'Sets missing price info', sql: t => `SELECT SetName, Category, Year FROM \`${t}\` WHERE PriceInfo = 0 ORDER BY SetName LIMIT 200` },
  no_cardlist:      { label: 'Sets missing a card list', sql: t => `SELECT SetName, Category, Year FROM \`${t}\` WHERE CardList = 0 ORDER BY SetName LIMIT 200` },
  top_value:        { label: 'Top 20 sets by total value', sql: t => `SELECT SetName, Year, TotalValue, TotalCards FROM \`${t}\` ORDER BY TotalValue DESC LIMIT 20` },
  by_year:          { label: 'Set counts by year', sql: t => `SELECT Year, COUNT(*) AS Sets, SUM(TotalCards) AS Cards FROM \`${t}\` GROUP BY Year ORDER BY Year DESC LIMIT 200` },
  category_summary: { label: 'Summary by category', sql: t => `SELECT Category, COUNT(*) AS Sets, SUM(TotalCards) AS Cards, SUM(TotalValue) AS Value FROM \`${t}\` GROUP BY Category ORDER BY Sets DESC LIMIT 200` },
}
app.get('/api/analysis/report-types', (req, res) => {
  res.json({ reports: Object.entries(REPORT_DEFS).map(([id, d]) => ({ id, label: d.label })) })
})
app.get('/api/analysis/report', async (req, res) => {
  const sport = String(req.query.sport || '').trim()
  const report = String(req.query.report || '').trim()
  const s = SPORT_MAP.find(x => x.key === sport || x.label.toLowerCase() === sport.toLowerCase())
  if (!s || !pools[s.db]) return res.status(400).json({ error: 'Unknown or unconfigured sport' })
  const def = REPORT_DEFS[report]
  if (!def) return res.status(400).json({ error: 'Unknown report type' })
  try {
    const [rows] = await pools[s.db].query(def.sql(s.table))
    res.json({ rows, report: def.label })
  } catch (err) {
    res.status(500).json({ error: 'Report failed' })
  }
})

// ── Affiliate Cards ──────────────────────────────────────────────────────────
app.get('/api/affiliate/cards', async (req, res) => {
  try {
    await pools['Auth'].query(`CREATE TABLE IF NOT EXISTS affiliate_cards (
      id INT AUTO_INCREMENT PRIMARY KEY,
      page VARCHAR(50) NOT NULL,
      icon VARCHAR(20) DEFAULT '',
      title VARCHAR(255) NOT NULL,
      description TEXT,
      cta VARCHAR(100) DEFAULT '',
      href TEXT NOT NULL,
      tag VARCHAR(50) DEFAULT '',
      sort_order INT DEFAULT 0
    )`)
    const [rows] = await pools['Auth'].query('SELECT * FROM affiliate_cards ORDER BY sort_order ASC, id ASC')
    res.json(rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Writes are admin-only. Affiliate content is managed centrally in Denick now;
// these legacy write endpoints are locked to prevent unauthenticated href
// injection / revenue hijack. GET stays open (public content).
app.post('/api/affiliate/cards', requireAdmin, async (req, res) => {
  const { page, icon, title, description, cta, href, tag } = req.body
  if (!title || !href) return res.status(400).json({ error: 'Title and href required' })
  try {
    const [result] = await pools['Auth'].query(
      'INSERT INTO affiliate_cards (page, icon, title, description, cta, href, tag) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [page, icon || '', title, description || '', cta || '', href, tag || '']
    )
    res.json({ ok: true, id: result.insertId })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.put('/api/affiliate/cards/:id', requireAdmin, async (req, res) => {
  const { id } = req.params
  const { page, icon, title, description, cta, href, tag } = req.body
  if (!title || !href) return res.status(400).json({ error: 'Title and href required' })
  try {
    await pools['Auth'].query(
      'UPDATE affiliate_cards SET page=?, icon=?, title=?, description=?, cta=?, href=?, tag=? WHERE id=?',
      [page, icon || '', title, description || '', cta || '', href, tag || '', id]
    )
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.delete('/api/affiliate/cards/:id', requireAdmin, async (req, res) => {
  const { id } = req.params
  try {
    await pools['Auth'].query('DELETE FROM affiliate_cards WHERE id = ?', [id])
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Central Affiliate Config ───────────────────────────────────────────────────
// GET /api/affiliate/config — this site's affiliate tracking IDs, sourced from
// the Denick Admin Portal (single source of truth) for CardSparky (site 1) and
// cached server-side so the browser stays same-origin and we don't hammer
// Denick. Falls back to the last good cache, then to env defaults, if Denick is
// briefly unreachable. The global /api middleware already sends no-store, so
// clients never pin a stale config. All public tracking tags, not secrets.
let affiliateCfgCache = { data: null, exp: 0 }
const AFFILIATE_CFG_TTL_MS = 10 * 60 * 1000
app.get('/api/affiliate/config', async (req, res) => {
  const now = Date.now()
  if (affiliateCfgCache.data && affiliateCfgCache.exp > now) return res.json(affiliateCfgCache.data)
  const envFallback = {
    amazon: process.env.VITE_AMAZON_TAG || '',
    ebay: process.env.VITE_EBAY_CAMPID || '',
    tcgplayer: process.env.VITE_TCGPLAYER_IMPACT_URL || '',
  }
  try {
    const base = process.env.DENICK_CONTENT_URL || 'https://denick.com/api/content/public'
    const siteId = process.env.AFFILIATE_SITE_ID || '1'
    const r = await fetch(`${base}/${siteId}`, { signal: AbortSignal.timeout(5000) })
    if (!r.ok) throw new Error(`denick content ${r.status}`)
    const j = await r.json()
    const s = j.affiliate_settings || {}
    const data = { amazon: s.amazon || '', ebay: s.ebay || '', tcgplayer: s.tcgplayer || '' }
    affiliateCfgCache = { data, exp: now + AFFILIATE_CFG_TTL_MS }
    res.json(data)
  } catch (err) {
    console.warn('Affiliate config fetch from Denick failed; using fallback:', err.message)
    res.json(affiliateCfgCache.data || envFallback)
  }
})

// ── Price History (Task 80) ──────────────────────────────────────────────────
app.post('/api/analysis/record-price-snapshot/:sport', async (req, res) => {
  const { sport } = req.params
  const sportMap = {
    'baseball': { db: 'Baseball', table: 'BaseballSets' },
    'basketball': { db: 'Basketball', table: 'BKSets' },
    'football': { db: 'Football', table: 'FootballSets' },
    'soccer': { db: 'Soccer', table: 'Sets' },
    'hockey': { db: 'Hockey', table: 'HockeySets' },
    'mma': { db: 'MMA', table: 'MMASets' },
    'wrestling': { db: 'Wrestling', table: 'WrestlingSets' },
    'racing': { db: 'Racing', table: 'RCSets' },
    'miscSports': { db: 'MiscSports', table: 'MiscSportsSets' },
    'multiSport': { db: 'MultiSport', table: 'MultiSportSets' },
    'boxing': { db: 'Boxing', table: 'BXSets' },
    'cricket': { db: 'Cricket', table: 'CricketSets' },
    'formula1': { db: 'Formula1', table: 'F1Sets' },
    'golf': { db: 'Golf', table: 'GolfSets' },
    'rugby': { db: 'Rugby', table: 'RugbySets' },
    'softball': { db: 'Softball', table: 'SoftballSets' },
    'tennis': { db: 'Tennis', table: 'TennisSets' },
    'gaming': { db: 'Gaming', table: 'GamingSets' },
    'magic': { db: 'Magic', table: 'MagicSets' },
    'pokemon': { db: 'Pokemon', table: 'PokemonSets' },
    'nonsports': { db: 'NonSports', table: 'NonSportsSets' },
    'yugioh': { db: 'Yugioh', table: 'YugiohSets' },
    'funko': { db: 'Funko', table: 'FunkoSets' }
  }
  
  const mapping = sportMap[sport]
  if (!mapping || !pools[mapping.db]) {
    return res.status(400).json({ error: `Sport '${sport}' not configured` })
  }
  
  try {
    const pool = pools[mapping.db]
    // Get all sets with their current TotalValue
    const [sets] = await pool.query(`SELECT id, TotalValue FROM \`${mapping.table}\``)
    
    // Record snapshots for each set
    let recorded = 0
    for (const set of sets) {
      await pool.query(
        'INSERT INTO price_history (set_id, total_value) VALUES (?, ?)',
        [set.id, set.TotalValue]
      )
      recorded++
    }
    
    res.json({ ok: true, recorded, sport })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/analysis/price-history/:sport/:setId', async (req, res) => {
  const { sport, setId } = req.params
  const sportMap = {
    'baseball': { db: 'Baseball', table: 'BaseballSets' },
    'basketball': { db: 'Basketball', table: 'BKSets' },
    'football': { db: 'Football', table: 'FootballSets' },
    'soccer': { db: 'Soccer', table: 'Sets' },
    'hockey': { db: 'Hockey', table: 'HockeySets' },
    'mma': { db: 'MMA', table: 'MMASets' },
    'wrestling': { db: 'Wrestling', table: 'WrestlingSets' },
    'racing': { db: 'Racing', table: 'RCSets' },
    'miscSports': { db: 'MiscSports', table: 'MiscSportsSets' },
    'multiSport': { db: 'MultiSport', table: 'MultiSportSets' },
    'boxing': { db: 'Boxing', table: 'BXSets' },
    'cricket': { db: 'Cricket', table: 'CricketSets' },
    'formula1': { db: 'Formula1', table: 'F1Sets' },
    'golf': { db: 'Golf', table: 'GolfSets' },
    'rugby': { db: 'Rugby', table: 'RugbySets' },
    'softball': { db: 'Softball', table: 'SoftballSets' },
    'tennis': { db: 'Tennis', table: 'TennisSets' },
    'gaming': { db: 'Gaming', table: 'GamingSets' },
    'magic': { db: 'Magic', table: 'MagicSets' },
    'pokemon': { db: 'Pokemon', table: 'PokemonSets' },
    'nonsports': { db: 'NonSports', table: 'NonSportsSets' },
    'yugioh': { db: 'Yugioh', table: 'YugiohSets' },
    'funko': { db: 'Funko', table: 'FunkoSets' }
  }
  
  const mapping = sportMap[sport]
  if (!mapping || !pools[mapping.db]) {
    return res.status(400).json({ error: `Sport '${sport}' not configured` })
  }
  
  try {
    const pool = pools[mapping.db]
    const [history] = await pool.query(
      'SELECT id, set_id, total_value, recorded_at FROM price_history WHERE set_id = ? ORDER BY recorded_at ASC LIMIT 100',
      [setId]
    )
    res.json(history)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Card price history (#2046/#2064) ────────────────────────────────────────
// A single lightweight series table in IndCards (where CardValue lives). The
// old per-sport card_price_history tables were never populated and the
// endpoints disagreed on column names (ungraded_price/recorded_at vs
// loose_price/snap_date), so the sparkline always errored. We standardize on
// IndCards.card_price_history(card_id, owner, ungraded_price, recorded_at) and
// append a point whenever a card's value changes (inline edit or bulk refresh).
let _cardPriceHistoryReady = false
async function ensureCardPriceHistory() {
  if (_cardPriceHistoryReady || !pools['IndCards']) return
  try {
    await pools['IndCards'].query(`CREATE TABLE IF NOT EXISTS card_price_history (
      id INT AUTO_INCREMENT PRIMARY KEY,
      card_id INT NOT NULL,
      owner VARCHAR(191) NULL,
      ungraded_price DECIMAL(12,2) NULL,
      recorded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      KEY idx_card_recorded (card_id, recorded_at)
    )`)
    _cardPriceHistoryReady = true
  } catch { /* ignore - history is best-effort */ }
}
// Best-effort: never let a history write break the price save it follows.
async function recordPriceHistory(cardId, owner, price) {
  if (!pools['IndCards'] || cardId == null) return
  const val = Number(price)
  if (!Number.isFinite(val) || val <= 0) return
  try {
    await ensureCardPriceHistory()
    await pools['IndCards'].query(
      'INSERT INTO card_price_history (card_id, owner, ungraded_price) VALUES (?, ?, ?)',
      [cardId, owner || null, val]
    )
  } catch { /* ignore */ }
}

// ── Card edit audit log (#2077) ─────────────────────────────────────────────
// Records who changed what and when on a card (lightweight: new value only).
let _cardAuditReady = false
async function ensureCardAudit() {
  if (_cardAuditReady || !pools['IndCards']) return
  try {
    await pools['IndCards'].query(`CREATE TABLE IF NOT EXISTS card_audit_log (
      id INT AUTO_INCREMENT PRIMARY KEY,
      card_id INT NOT NULL,
      owner VARCHAR(191) NULL,
      column_name VARCHAR(64) NOT NULL,
      old_value VARCHAR(255) NULL,
      new_value VARCHAR(255) NULL,
      changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      KEY idx_card_changed (card_id, changed_at)
    )`)
    // Add old_value for tables created before revert support (#2077).
    await pools['IndCards'].query('ALTER TABLE card_audit_log ADD COLUMN old_value VARCHAR(255) NULL AFTER column_name').catch(() => {})
    _cardAuditReady = true
  } catch { /* ignore - audit is best-effort */ }
}
async function recordCardAudit(cardId, owner, column, oldValue, newValue) {
  if (!pools['IndCards'] || cardId == null || !column) return
  try {
    await ensureCardAudit()
    await pools['IndCards'].query(
      'INSERT INTO card_audit_log (card_id, owner, column_name, old_value, new_value) VALUES (?, ?, ?, ?, ?)',
      [cardId, owner || null, String(column).slice(0, 64),
       oldValue == null ? null : String(oldValue).slice(0, 255),
       newValue == null ? null : String(newValue).slice(0, 255)]
    )
  } catch { /* ignore */ }
}

// Recent edit history for one card (owner-scoped).
app.get('/api/mycards/card-audit/:cardId', async (req, res) => {
  const { cardId } = req.params
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  try {
    await ensureCardAudit()
    const [rows] = await pools['IndCards'].query(
      'SELECT id, card_id, owner, column_name, old_value, new_value, changed_at FROM card_audit_log WHERE card_id = ? AND (owner = ? OR ? = "") ORDER BY changed_at DESC LIMIT 50',
      [cardId, req.query.owner || '', req.query.owner || '']
    )
    res.json(rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Revert one audited change: set the column back to that entry's old_value
// (owner-scoped), and log the revert itself (#2077).
const AUDIT_REVERTABLE = new Set(['Year','Card','Name','Number','Type','Graded','Sport','RookieCard','SerielNumbered','SerialNumber','Qty','UngradedPrice','Cost','ImageUrl','GradingCompany','Grade','PurchaseName','ProductType','sportscardspro_id','pricecharting_id'])
app.post('/api/mycards/card-audit/:auditId/revert', async (req, res) => {
  const { auditId } = req.params
  const owner = req.body.owner
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  try {
    await ensureCardAudit()
    const [[entry]] = await pools['IndCards'].query(
      'SELECT card_id, column_name, old_value FROM card_audit_log WHERE id = ? LIMIT 1', [auditId]
    )
    if (!entry) return res.status(404).json({ error: 'Audit entry not found' })
    const col = entry.column_name
    if (!AUDIT_REVERTABLE.has(col)) return res.status(400).json({ error: 'Column is not revertable' })
    // Capture the current value so the revert is itself auditable/undoable.
    const [[cur]] = await pools['IndCards'].query(
      `SELECT \`${col}\` AS v FROM CardValue WHERE ID = ? AND LOWER(Owner) = LOWER(?) LIMIT 1`, [entry.card_id, owner]
    )
    if (!cur) return res.status(404).json({ error: 'Card not found for this owner' })
    const [r] = await pools['IndCards'].query(
      `UPDATE CardValue SET \`${col}\` = ? WHERE ID = ? AND LOWER(Owner) = LOWER(?) LIMIT 1`,
      [entry.old_value, entry.card_id, owner]
    )
    if (r.affectedRows === 0) return res.status(404).json({ error: 'Nothing reverted' })
    recordCardAudit(entry.card_id, owner, col, cur.v, entry.old_value)
    res.json({ ok: true, cardId: entry.card_id, column: col, value: entry.old_value })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Card Price History (Task 87) ──────────────────────────────────────────────
app.post('/api/mycards/record-card-price/:cardId', async (req, res) => {
  const { cardId } = req.params
  const { sport, price } = req.body
  
  if (!sport || price === undefined) {
    return res.status(400).json({ error: 'Sport and price required' })
  }
  
  const sportMap = {
    'baseball': 'Baseball',
    'basketball': 'Basketball',
    'football': 'Football',
    'soccer': 'Soccer',
    'hockey': 'Hockey',
    'mma': 'MMA',
    'wrestling': 'Wrestling',
    'racing': 'Racing',
    'miscSports': 'MiscSports',
    'multiSport': 'MultiSport',
    'boxing': 'Boxing',
    'cricket': 'Cricket',
    'formula1': 'Formula1',
    'golf': 'Golf',
    'rugby': 'Rugby',
    'softball': 'Softball',
    'tennis': 'Tennis',
    'gaming': 'Gaming',
    'magic': 'Magic',
    'pokemon': 'Pokemon',
    'nonsports': 'NonSports',
    'yugioh': 'Yugioh',
    'funko': 'Funko'
  }
  
  const db = sportMap[sport]
  if (!db || !pools[db]) {
    return res.status(400).json({ error: `Sport '${sport}' not configured` })
  }
  
  try {
    await ensureCardPriceHistory()
    await pools['IndCards'].query(
      'INSERT INTO card_price_history (card_id, owner, ungraded_price) VALUES (?, ?, ?)',
      [cardId, req.body.owner || null, price]
    )
    res.json({ ok: true, recorded: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Price Tracking (task #2454) ───────────────────────────────────────────────
// card_price_history lives in IndCards and is owner-scoped, so Price Tracking
// needs no per-sport DB lookup (unlike the older sport-keyed endpoints). First
// endpoint: the caller's cards that have accrued >=2 price points, with change.
// Second: a single card's clean time series.
app.get('/api/mycards/price-tracked', async (req, res) => {
  const owner = req.query.owner
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  try {
    await ensureCardPriceHistory()
    const [rows] = await pools['IndCards'].query(
      `SELECT h.card_id,
              COUNT(*) AS points,
              SUBSTRING_INDEX(MIN(CONCAT(h.recorded_at, '|', h.ungraded_price)), '|', -1) AS firstPrice,
              SUBSTRING_INDEX(MAX(CONCAT(h.recorded_at, '|', h.ungraded_price)), '|', -1) AS lastPrice,
              MAX(h.recorded_at) AS lastAt,
              c.Name, c.Card, c.Year, c.Number, c.Sport
         FROM card_price_history h
         JOIN CardValue c ON c.ID = h.card_id
        WHERE LOWER(h.owner) = LOWER(?)
        GROUP BY h.card_id, c.Name, c.Card, c.Year, c.Number, c.Sport
       HAVING points >= 2
        ORDER BY lastAt DESC
        LIMIT 200`,
      [owner]
    )
    const cards = rows.map(r => {
      const first = Number(r.firstPrice) || 0
      const last = Number(r.lastPrice) || 0
      const changePct = first > 0 ? Math.round(((last - first) / first) * 1000) / 10 : 0
      return {
        cardId: r.card_id, name: r.Name, set: r.Card, year: r.Year, number: r.Number, sport: r.Sport,
        points: Number(r.points), firstPrice: first, lastPrice: last, changePct, lastAt: r.lastAt,
      }
    })
    res.json({ cards })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/mycards/price-tracking/:cardId', async (req, res) => {
  const owner = req.query.owner
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  try {
    await ensureCardPriceHistory()
    const [points] = await pools['IndCards'].query(
      `SELECT ungraded_price AS price, recorded_at FROM card_price_history
        WHERE card_id = ? AND LOWER(owner) = LOWER(?) ORDER BY recorded_at ASC LIMIT 500`,
      [req.params.cardId, owner]
    )
    res.json({ points: points.map(p => ({ price: Number(p.price), recorded_at: p.recorded_at })) })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/mycards/card-price-history/:cardId', async (req, res) => {
  const { cardId } = req.params
  const { sport } = req.query
  
  if (!sport) {
    return res.status(400).json({ error: 'Sport query parameter required' })
  }
  
  const sportMap = {
    'baseball': 'Baseball',
    'basketball': 'Basketball',
    'football': 'Football',
    'soccer': 'Soccer',
    'hockey': 'Hockey',
    'mma': 'MMA',
    'wrestling': 'Wrestling',
    'racing': 'Racing',
    'miscSports': 'MiscSports',
    'multiSport': 'MultiSport',
    'boxing': 'Boxing',
    'cricket': 'Cricket',
    'formula1': 'Formula1',
    'golf': 'Golf',
    'rugby': 'Rugby',
    'softball': 'Softball',
    'tennis': 'Tennis',
    'gaming': 'Gaming',
    'magic': 'Magic',
    'pokemon': 'Pokemon',
    'nonsports': 'NonSports',
    'yugioh': 'Yugioh',
    'funko': 'Funko'
  }
  
  const db = sportMap[sport]
  if (!db || !pools[db]) {
    return res.status(400).json({ error: `Sport '${sport}' not configured` })
  }
  
  try {
    await ensureCardPriceHistory()
    const [history] = await pools['IndCards'].query(
      'SELECT id, card_id, ungraded_price, recorded_at FROM card_price_history WHERE card_id = ? ORDER BY recorded_at ASC LIMIT 100',
      [cardId]
    )
    res.json(history)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/mycards/price-sparkline/:cardId', async (req, res) => {
  const { cardId } = req.params
  const { sport } = req.query
  
  if (!sport) {
    return res.status(400).json({ error: 'Sport query parameter required' })
  }
  
  const sportMap = {
    'baseball': 'Baseball',
    'basketball': 'Basketball',
    'football': 'Football',
    'soccer': 'Soccer',
    'hockey': 'Hockey',
    'mma': 'MMA',
    'wrestling': 'Wrestling',
    'racing': 'Racing',
    'miscSports': 'MiscSports',
    'multiSport': 'MultiSport',
    'boxing': 'Boxing',
    'cricket': 'Cricket',
    'formula1': 'Formula1',
    'golf': 'Golf',
    'rugby': 'Rugby',
    'softball': 'Softball',
    'tennis': 'Tennis',
    'gaming': 'Gaming',
    'magic': 'Magic',
    'pokemon': 'Pokemon',
    'nonsports': 'NonSports',
    'yugioh': 'Yugioh',
    'funko': 'Funko'
  }
  
  const db = sportMap[sport]
  if (!db || !pools[db]) {
    return res.status(400).json({ error: `Sport '${sport}' not configured` })
  }
  
  try {
    await ensureCardPriceHistory()
    const [history] = await pools['IndCards'].query(
      'SELECT ungraded_price FROM card_price_history WHERE card_id = ? ORDER BY recorded_at ASC LIMIT 30',
      [cardId]
    )
    
    if (history.length === 0) {
      return res.json({ data: [], min: 0, max: 0, current: 0, trend: 'flat' })
    }
    
    const prices = history.map(h => Number(h.ungraded_price))
    const min = Math.min(...prices)
    const max = Math.max(...prices)
    const current = prices[prices.length - 1]
    const previous = prices.length > 1 ? prices[prices.length - 2] : current
    const trend = current > previous ? 'up' : current < previous ? 'down' : 'flat'
    
    res.json({ data: prices, min, max, current, trend })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Project Tracker ──────────────────────────────────────────────────────────
const PT_SHIRT_WEIGHTS = { XS: 1, S: 3, M: 8, L: 20, XL: 40 }
const PT_SHIRT_LABEL = score =>
  score <= 10 ? 'XS' : score <= 25 ? 'S' : score <= 50 ? 'M' : score <= 100 ? 'L' : 'XL'

async function ensureProjectTracker(pool) {
  await pool.query(`ALTER TABLE tasks MODIFY COLUMN status ENUM('Idea','Backlog','In Progress','In Review','Done') DEFAULT 'Idea'`).catch(() => {})
  await pool.query(`CREATE TABLE IF NOT EXISTS projects (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(255) NOT NULL, description TEXT, status ENUM('Active','On Hold','Completed','Cancelled') DEFAULT 'Active', shirt_size ENUM('XS','S','M','L','XL') DEFAULT 'XS', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`)
  await pool.query(`CREATE TABLE IF NOT EXISTS releases (
    id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NOT NULL,
    version VARCHAR(50) NOT NULL,
    name VARCHAR(255),
    description TEXT,
    release_date DATE,
    status ENUM('Planning','In Progress','Released') DEFAULT 'Planning',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`)
  await pool.query(`CREATE TABLE IF NOT EXISTS tasks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NOT NULL,
    release_id INT,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    type ENUM('Enhancement','Bug','Change Request') DEFAULT 'Enhancement',
    status ENUM('Backlog','In Progress','In Review','Done') DEFAULT 'Backlog',
    priority ENUM('Low','Medium','High','Critical') DEFAULT 'Medium',
    shirt_size ENUM('XS','S','M','L','XL') DEFAULT 'S',
    assignee VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`)
}

async function recalcProjectShirt(pool, projectId) {
  const [tasks] = await pool.query('SELECT shirt_size FROM tasks WHERE project_id = ?', [projectId])
  const score = tasks.reduce((sum, t) => sum + (PT_SHIRT_WEIGHTS[t.shirt_size] ?? 3), 0)
  await pool.query('UPDATE projects SET shirt_size = ? WHERE id = ?', [PT_SHIRT_LABEL(score), projectId])
}

app.get('/api/pt/projects', async (req, res) => {
  try {
    await ensureProjectTracker(pools['ProjectTracker'])
    const [rows] = await pools['ProjectTracker'].query(`
      SELECT p.*, COUNT(DISTINCT t.id) AS task_count,
        SUM(t.status = 'Done') AS done_count, COUNT(DISTINCT r.id) AS release_count
      FROM projects p
      LEFT JOIN tasks t ON t.project_id = p.id
      LEFT JOIN releases r ON r.project_id = p.id
      GROUP BY p.id ORDER BY p.created_at DESC`)
    res.json(rows)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

app.post('/api/pt/projects', async (req, res) => {
  const { name, description, status } = req.body
  if (!name) return res.status(400).json({ error: 'Name required' })
  try {
    const [r] = await pools['ProjectTracker'].query(
      'INSERT INTO projects (name, description, status) VALUES (?, ?, ?)',
      [name, description || '', status || 'Active']
    )
    res.json({ ok: true, id: r.insertId })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

app.put('/api/pt/projects/:id', async (req, res) => {
  const { name, description, status } = req.body
  try {
    await pools['ProjectTracker'].query(
      'UPDATE projects SET name=?, description=?, status=? WHERE id=?',
      [name, description || '', status, req.params.id]
    )
    res.json({ ok: true })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

app.delete('/api/pt/projects/:id', async (req, res) => {
  try {
    await pools['ProjectTracker'].query('DELETE FROM projects WHERE id=?', [req.params.id])
    res.json({ ok: true })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

app.get('/api/pt/releases', async (req, res) => {
  const { project_id } = req.query
  try {
    const where = project_id ? 'WHERE r.project_id = ?' : ''
    const params = project_id ? [project_id] : []
    const [rows] = await pools['ProjectTracker'].query(`
      SELECT r.*, COUNT(t.id) AS task_count, SUM(t.status='Done') AS done_count
      FROM releases r LEFT JOIN tasks t ON t.release_id = r.id
      ${where} GROUP BY r.id ORDER BY r.created_at DESC`, params)
    res.json(rows)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

app.post('/api/pt/releases', async (req, res) => {
  const { project_id, version, name, description, release_date, status } = req.body
  if (!project_id || !version) return res.status(400).json({ error: 'project_id and version required' })
  try {
    const [r] = await pools['ProjectTracker'].query(
      'INSERT INTO releases (project_id, version, name, description, release_date, status) VALUES (?,?,?,?,?,?)',
      [project_id, version, name || '', description || '', release_date || null, status || 'Planning']
    )
    res.json({ ok: true, id: r.insertId })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

app.put('/api/pt/releases/:id', async (req, res) => {
  const { version, name, description, release_date, status } = req.body
  try {
    await pools['ProjectTracker'].query(
      'UPDATE releases SET version=?, name=?, description=?, release_date=?, status=? WHERE id=?',
      [version, name || '', description || '', release_date || null, status, req.params.id]
    )
    res.json({ ok: true })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

app.delete('/api/pt/releases/:id', async (req, res) => {
  try {
    await pools['ProjectTracker'].query('DELETE FROM releases WHERE id=?', [req.params.id])
    res.json({ ok: true })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

app.post('/api/pt/tasks/bulk', async (req, res) => {
  const { ideas, project_id } = req.body
  if (!ideas?.length) return res.status(400).json({ error: 'No ideas provided' })
  try {
    for (const title of ideas) {
      if (!title.trim()) continue
      await pools['ProjectTracker'].query(
        'INSERT INTO tasks (project_id, title, type, status, priority, shirt_size) VALUES (?,?,?,?,?,?)',
        [project_id || null, title.trim(), 'Enhancement', 'Idea', 'Medium', 'S']
      )
    }
    if (project_id) await recalcProjectShirt(pools['ProjectTracker'], project_id)
    res.json({ ok: true })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

app.get('/api/pt/tasks', async (req, res) => {
  const { project_id, release_id, status, type } = req.query
  const where = []; const params = []
  if (project_id) { where.push('project_id = ?'); params.push(project_id) }
  if (release_id)  { where.push('release_id = ?');  params.push(release_id) }
  if (status)      { where.push('status = ?');       params.push(status) }
  if (type)        { where.push('type = ?');         params.push(type) }
  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''
  try {
    const [rows] = await pools['ProjectTracker'].query(`SELECT * FROM tasks ${whereSql} ORDER BY created_at DESC`, params)
    res.json(rows)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

app.post('/api/pt/tasks', async (req, res) => {
  const { project_id, release_id, title, description, type, status, priority, shirt_size, assignee, est_hours, actual_hours } = req.body
  if (!project_id || !title) return res.status(400).json({ error: 'project_id and title required' })
  try {
    const [r] = await pools['ProjectTracker'].query(
      'INSERT INTO tasks (project_id, release_id, title, description, type, status, priority, shirt_size, assignee, est_hours, actual_hours) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
      [project_id, release_id || null, title, description || '', type || 'Enhancement', status || 'Idea', priority || 'Medium', shirt_size || 'S', assignee || 'Eric', est_hours || null, actual_hours || null]
    )
    await recalcProjectShirt(pools['ProjectTracker'], project_id)
    res.json({ ok: true, id: r.insertId })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

app.put('/api/pt/tasks/:id', async (req, res) => {
  const { project_id, release_id, title, description, type, status, priority, shirt_size, assignee, est_hours, actual_hours } = req.body
  try {
    await pools['ProjectTracker'].query(
      'UPDATE tasks SET project_id=?, release_id=?, title=?, description=?, type=?, status=?, priority=?, shirt_size=?, assignee=?, est_hours=?, actual_hours=? WHERE id=?',
      [project_id, release_id || null, title, description || '', type, status, priority, shirt_size, assignee || 'Eric', est_hours || null, actual_hours || null, req.params.id]
    )
    await recalcProjectShirt(pools['ProjectTracker'], project_id)
    res.json({ ok: true })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

app.delete('/api/pt/tasks/:id', async (req, res) => {
  try {
    const [[task]] = await pools['ProjectTracker'].query('SELECT project_id FROM tasks WHERE id=?', [req.params.id])
    await pools['ProjectTracker'].query('DELETE FROM tasks WHERE id=?', [req.params.id])
    if (task) await recalcProjectShirt(pools['ProjectTracker'], task.project_id)
    res.json({ ok: true })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

app.get('/api/pt/analysis', async (req, res) => {
  try {
    const [[projectStats], [tasksByType], [tasksByStatus], [tasksByPriority], [tasksByShirt], [releaseStats], [projectsWithShirt]] = await Promise.all([
      pools['ProjectTracker'].query(`SELECT status, COUNT(*) AS cnt FROM projects GROUP BY status`),
      pools['ProjectTracker'].query(`SELECT type, COUNT(*) AS cnt FROM tasks GROUP BY type`),
      pools['ProjectTracker'].query(`SELECT status, COUNT(*) AS cnt FROM tasks GROUP BY status`),
      pools['ProjectTracker'].query(`SELECT priority, COUNT(*) AS cnt FROM tasks GROUP BY priority`),
      pools['ProjectTracker'].query(`SELECT shirt_size, COUNT(*) AS cnt FROM tasks GROUP BY shirt_size`),
      pools['ProjectTracker'].query(`SELECT r.status, COUNT(DISTINCT r.id) AS releases, COUNT(t.id) AS tasks FROM releases r LEFT JOIN tasks t ON t.release_id = r.id GROUP BY r.status`),
      pools['ProjectTracker'].query(`SELECT p.id, p.name, p.status, p.shirt_size, COUNT(DISTINCT t.id) AS task_count, SUM(t.status='Done') AS done_count FROM projects p LEFT JOIN tasks t ON t.project_id = p.id GROUP BY p.id ORDER BY p.name`),
    ])
    res.json({ projectStats, tasksByType, tasksByStatus, tasksByPriority, tasksByShirt, releaseStats, projectsWithShirt })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// ── PriceCharting API ────────────────────────────────────────────────────────
// Proxy to PriceCharting API to keep token secure on server

app.get('/api/pricecharting/price/:id', async (req, res) => {
  const { id } = req.params
  const { owner } = req.query
  const apiKey = process.env.PRICECHARTING_API_KEY
  const apiUrl = process.env.PRICECHARTING_API_URL || 'https://www.pricecharting.com'
  
  if (!apiKey) return res.status(500).json({ error: 'PriceCharting API key not configured' })
  if (!id) return res.status(400).json({ error: 'Product ID required' })
  
  try {
    // Enforce per-plan daily lookup limit
    const account = await getAccountByOwner(owner)
    const { lookupsPerDay } = limitsFor(account)
    if (lookupsPerDay != null && owner) {
      const used = await getUsageToday(owner, 'lookup')
      if (used >= lookupsPerDay) {
        return res.status(429).json({ error: `Daily lookup limit reached (${lookupsPerDay}/day on ${account.plan}). Upgrade for more.`, code: 'LIMIT_LOOKUPS', limit: lookupsPerDay, plan: account.plan })
      }
    }

    const response = await fetch(`${apiUrl}/api/product?t=${apiKey}&id=${encodeURIComponent(id)}`)
    const data = await response.json()
    
    if (!response.ok || data.status === 'error') {
      return res.status(response.status || 400).json({ error: data['error-message'] || 'PriceCharting API error' })
    }
    
    if (owner) incrementUsage(owner, 'lookup')
    // Convert all price tiers from pennies to dollars for the frontend
    res.json(centsToDollars(data))
  } catch (err) {
    res.status(500).json({ error: `Failed to fetch from PriceCharting: ${err.message}` })
  }
})

app.get('/api/pricecharting/search', async (req, res) => {
  const { q } = req.query
  const apiKey = process.env.PRICECHARTING_API_KEY
  const apiUrl = process.env.PRICECHARTING_API_URL || 'https://www.pricecharting.com'
  
  if (!apiKey) return res.status(500).json({ error: 'PriceCharting API key not configured' })
  if (!q) return res.status(400).json({ error: 'Search query required' })
  
  try {
    const response = await fetch(`${apiUrl}/api/products?t=${apiKey}&q=${encodeURIComponent(q)}`)
    const data = await response.json()
    
    if (!response.ok || data.status === 'error') {
      return res.status(response.status || 400).json({ error: data['error-message'] || 'PriceCharting API error' })
    }
    
    res.json(data.products || [])
  } catch (err) {
    res.status(500).json({ error: `Failed to fetch from PriceCharting: ${err.message}` })
  }
})

// Link a card to a PriceCharting product
app.post('/api/mycards/link-pricecharting', async (req, res) => {
  const { cardId, pricechartingId, owner } = req.body
  if (!cardId || !pricechartingId || !owner) {
    return res.status(400).json({ error: 'cardId, pricechartingId, and owner required' })
  }
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  
  try {
    const [result] = await pools['IndCards'].query(
      'UPDATE CardValue SET pricecharting_id = ? WHERE ID = ? AND LOWER(Owner) = LOWER(?) LIMIT 1',
      [pricechartingId, cardId, owner]
    )
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Card not found for this owner — link not saved' })
    }
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Get price for a card using its linked PriceCharting ID
app.get('/api/mycards/card-price/:cardId', async (req, res) => {
  const { cardId } = req.params
  const { owner } = req.query
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  
  try {
    const [[card]] = await pools['IndCards'].query(
      'SELECT pricecharting_id FROM CardValue WHERE ID = ? AND LOWER(Owner) = LOWER(?) LIMIT 1',
      [cardId, owner]
    )
    
    if (!card || !card.pricecharting_id) {
      return res.status(404).json({ error: 'Card not found or not linked to PriceCharting' })
    }
    
    // Fetch price from PriceCharting
    const apiKey = process.env.PRICECHARTING_API_KEY
    const apiUrl = process.env.PRICECHARTING_API_URL || 'https://www.pricecharting.com'
    
    if (!apiKey) return res.status(500).json({ error: 'PriceCharting API key not configured' })
    
    const response = await fetch(`${apiUrl}/api/product?t=${apiKey}&id=${encodeURIComponent(card.pricecharting_id)}`)
    const data = await response.json()
    
    if (!response.ok || data.status === 'error') {
      return res.status(response.status || 400).json({ error: data['error-message'] || 'PriceCharting API error' })
    }
    
    // Transform prices from pennies to dollars
    const transformed = {
      ...data,
      'loose-price': data['loose-price'] ? (data['loose-price'] / 100).toFixed(2) : null,
      'new-price': data['new-price'] ? (data['new-price'] / 100).toFixed(2) : null,
      'cib-price': data['cib-price'] ? (data['cib-price'] / 100).toFixed(2) : null,
    }
    
    res.json(transformed)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Bulk refresh prices for all mapped cards
// In-memory bulk-refresh jobs (single pm2 fork process). jobId -> progress.
// Bulk refresh runs in the background so a large collection (sequential calls
// with a rate-limit delay) can't hit a proxy/gateway timeout on one request.
const bulkRefreshJobs = new Map()
setInterval(() => {
  const cutoff = Date.now() - 10 * 60 * 1000
  for (const [id, j] of bulkRefreshJobs) {
    if (j.done && j.finishedAt && j.finishedAt < cutoff) bulkRefreshJobs.delete(id)
  }
}, 60 * 1000).unref?.()

app.post('/api/mycards/bulk-refresh-prices', async (req, res) => {
  const { owner, cardIds } = req.body
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  if (!(await requireTier(owner, 'elite', res))) return
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })

  const pcKey = process.env.PRICECHARTING_API_KEY
  const pcUrl = process.env.PRICECHARTING_API_URL || 'https://www.pricecharting.com'
  const scpKey = process.env.SPORTSCARDSPRO_API_KEY
  const scpUrl = process.env.SPORTSCARDSPRO_API_URL || 'https://www.sportscardspro.com'
  if (!pcKey && !scpKey) return res.status(500).json({ error: 'Price API key not configured' })

  try {
    // Optionally restrict to a specific set of card ids ("refresh selected").
    // Sanitize to integers to keep the IN (...) list injection-safe.
    let idFilterSql = ''
    let idParams = []
    if (Array.isArray(cardIds) && cardIds.length) {
      const ints = cardIds.map(n => parseInt(n)).filter(Number.isFinite).slice(0, 500)
      if (ints.length) { idFilterSql = ` AND ID IN (${ints.map(() => '?').join(',')})`; idParams = ints }
    }
    // Include cards linked to EITHER provider. Previously this only selected
    // pricecharting_id cards, silently skipping every SportsCardsPro-linked
    // sports card (which is most of them).
    const [mappedCards] = await pools['IndCards'].query(
      `SELECT ID, pricecharting_id, sportscardspro_id FROM CardValue
       WHERE ((pricecharting_id IS NOT NULL AND pricecharting_id != '')
              OR (sportscardspro_id IS NOT NULL AND sportscardspro_id != ''))
         AND LOWER(Owner) = LOWER(?)${idFilterSql} LIMIT 500`,
      [owner, ...idParams]
    )
    if (!mappedCards || mappedCards.length === 0) {
      return res.json({ jobId: null, total: 0, updated: 0, done: true, message: 'No mapped cards found' })
    }

    const jobId = crypto.randomBytes(8).toString('hex')
    const job = { owner, total: mappedCards.length, updated: 0, processed: 0, errors: [], done: false, startedAt: Date.now(), finishedAt: null }
    bulkRefreshJobs.set(jobId, job)

    // Process in the background; the request returns immediately with a jobId
    // the client polls via /bulk-refresh-status/:jobId.
    ;(async () => {
      for (const card of mappedCards) {
        try {
          await new Promise(r => setTimeout(r, 1100)) // respect API rate limits
          const useScp = !!card.sportscardspro_id
          const pid = card.sportscardspro_id || card.pricecharting_id
          const key = useScp ? scpKey : pcKey
          const url = useScp ? scpUrl : pcUrl
          if (!key) { job.errors.push({ cardId: card.ID, error: 'Provider API key missing' }); continue }
          const response = await fetch(`${url}/api/product?t=${key}&id=${encodeURIComponent(pid)}`)
          const data = await response.json()
          if (response.ok && data.status === 'success') {
            const loosePrice = data['loose-price'] ? (data['loose-price'] / 100).toFixed(2) : 0
            await pools['IndCards'].query('UPDATE CardValue SET UngradedPrice = ?, price_checked_at = NOW() WHERE ID = ? LIMIT 1', [loosePrice, card.ID])
            recordPriceHistory(card.ID, card.Owner, loosePrice) // price-history point (#2064)
            job.updated++
          } else {
            job.errors.push({ cardId: card.ID, error: data['error-message'] || 'Failed to fetch price' })
          }
        } catch (err) {
          job.errors.push({ cardId: card.ID, error: err.message })
        } finally {
          job.processed++
        }
      }
      job.done = true
      job.finishedAt = Date.now()
    })()

    res.json({ jobId, total: job.total, updated: 0, done: false })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Poll bulk-refresh progress.
app.get('/api/mycards/bulk-refresh-status/:jobId', (req, res) => {
  const job = bulkRefreshJobs.get(req.params.jobId)
  if (!job) return res.status(404).json({ error: 'Job not found (it may have expired)' })
  res.json({ total: job.total, updated: job.updated, processed: job.processed, done: job.done, errorCount: job.errors.length })
})

// ── Automatic price refresh scheduler (#2072) ────────────────────────────────
// Opt-in and OFF by default: set AUTO_REFRESH_OWNERS=owner1,owner2 (comma-sep)
// and optionally AUTO_REFRESH_HOURS (default 24) in the server env to enable.
// Runs server-side (no HTTP/auth needed), so collection values stay current
// without a manual refresh. One pm2 fork instance => a single in-process timer
// is safe. The external scripts/scheduled-price-refresh.mjs remains available
// for host-cron setups that prefer that.
async function autoRefreshOwner(owner) {
  if (!pools['IndCards']) return { total: 0, updated: 0 }
  const pcKey = process.env.PRICECHARTING_API_KEY
  const pcUrl = process.env.PRICECHARTING_API_URL || 'https://www.pricecharting.com'
  const scpKey = process.env.SPORTSCARDSPRO_API_KEY
  const scpUrl = process.env.SPORTSCARDSPRO_API_URL || 'https://www.sportscardspro.com'
  const [cards] = await pools['IndCards'].query(
    `SELECT ID, Owner, pricecharting_id, sportscardspro_id FROM CardValue
     WHERE ((pricecharting_id IS NOT NULL AND pricecharting_id != '')
            OR (sportscardspro_id IS NOT NULL AND sportscardspro_id != ''))
       AND LOWER(Owner) = LOWER(?) LIMIT 5000`, [owner])
  let updated = 0
  for (const card of cards) {
    try {
      await new Promise(r => setTimeout(r, 1100)) // respect API rate limits
      const useScp = !!card.sportscardspro_id
      const pid = card.sportscardspro_id || card.pricecharting_id
      const key = useScp ? scpKey : pcKey
      const url = useScp ? scpUrl : pcUrl
      if (!key) continue
      const response = await fetch(`${url}/api/product?t=${key}&id=${encodeURIComponent(pid)}`)
      const data = await response.json()
      if (response.ok && data.status === 'success') {
        const loosePrice = data['loose-price'] ? (data['loose-price'] / 100).toFixed(2) : 0
        await pools['IndCards'].query('UPDATE CardValue SET UngradedPrice = ?, price_checked_at = NOW() WHERE ID = ? LIMIT 1', [loosePrice, card.ID])
        recordPriceHistory(card.ID, card.Owner, loosePrice)
        updated++
      }
    } catch { /* skip this card, keep going */ }
  }
  return { total: cards.length, updated }
}
const AUTO_REFRESH_OWNERS = (process.env.AUTO_REFRESH_OWNERS || '').split(',').map(s => s.trim()).filter(Boolean)
if (AUTO_REFRESH_OWNERS.length) {
  const hrs = Math.max(1, parseInt(process.env.AUTO_REFRESH_HOURS) || 24)
  let autoRunning = false
  const runAll = async () => {
    if (autoRunning) return
    autoRunning = true
    for (const owner of AUTO_REFRESH_OWNERS) {
      try { const r = await autoRefreshOwner(owner); console.log(`[auto-refresh] ${owner}: updated ${r.updated}/${r.total}`) }
      catch (e) { console.error(`[auto-refresh] ${owner}:`, e.message) }
    }
    autoRunning = false
  }
  setInterval(runAll, hrs * 3600 * 1000).unref?.()
  console.log(`[auto-refresh] enabled for ${AUTO_REFRESH_OWNERS.length} owner(s), every ${hrs}h`)
}

// ── SportsCardsPro API Endpoints ──────────────────────────────────────────────
app.get('/api/sportscardspro/search', async (req, res) => {
  const { q } = req.query
  const apiKey = process.env.SPORTSCARDSPRO_API_KEY
  const apiUrl = process.env.SPORTSCARDSPRO_API_URL || 'https://www.sportscardspro.com'
  
  if (!apiKey) return res.status(500).json({ error: 'SportsCardsPro API key not configured' })
  if (!q) return res.status(400).json({ error: 'Search query required' })
  
  try {
    const response = await fetch(`${apiUrl}/api/products?t=${apiKey}&q=${encodeURIComponent(q)}`)
    const data = await response.json()
    
    if (!response.ok || data.status === 'error') {
      return res.status(response.status || 400).json({ error: data['error-message'] || 'SportsCardsPro API error' })
    }
    
    res.json(data.products || [])
  } catch (err) {
    res.status(500).json({ error: `Failed to fetch from SportsCardsPro: ${err.message}` })
  }
})

app.get('/api/sportscardspro/price/:id', async (req, res) => {
  const { id } = req.params
  const { owner } = req.query
  const apiKey = process.env.SPORTSCARDSPRO_API_KEY
  const apiUrl = process.env.SPORTSCARDSPRO_API_URL || 'https://www.sportscardspro.com'
  
  if (!apiKey) return res.status(500).json({ error: 'SportsCardsPro API key not configured' })
  if (!id) return res.status(400).json({ error: 'Product ID required' })
  
  try {
    // Enforce per-plan daily lookup limit
    const account = await getAccountByOwner(owner)
    const { lookupsPerDay } = limitsFor(account)
    if (lookupsPerDay != null && owner) {
      const used = await getUsageToday(owner, 'lookup')
      if (used >= lookupsPerDay) {
        return res.status(429).json({ error: `Daily lookup limit reached (${lookupsPerDay}/day on ${account.plan}). Upgrade for more.`, code: 'LIMIT_LOOKUPS', limit: lookupsPerDay, plan: account.plan })
      }
    }

    const response = await fetch(`${apiUrl}/api/product?t=${apiKey}&id=${encodeURIComponent(id)}`)
    const data = await response.json()
    
    if (!response.ok || data.status === 'error') {
      return res.status(response.status || 400).json({ error: data['error-message'] || 'SportsCardsPro API error' })
    }
    
    if (owner) incrementUsage(owner, 'lookup')
    // Convert all price tiers from pennies to dollars for the frontend
    res.json(centsToDollars(data))
  } catch (err) {
    res.status(500).json({ error: `Failed to fetch from SportsCardsPro: ${err.message}` })
  }
})

// Link a card to a SportsCardsPro product
app.post('/api/mycards/link-sportscardspro', async (req, res) => {
  const { cardId, sportscardsproProdId, owner } = req.body
  if (!cardId || !sportscardsproProdId || !owner) {
    return res.status(400).json({ error: 'cardId, sportscardsproProdId, and owner required' })
  }
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  
  try {
    const [result] = await pools['IndCards'].query(
      'UPDATE CardValue SET sportscardspro_id = ? WHERE ID = ? AND LOWER(Owner) = LOWER(?) LIMIT 1',
      [sportscardsproProdId, cardId, owner]
    )
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Card not found for this owner — link not saved' })
    }
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── eBay Integration ──────────────────────────────────────────────────────────
// Each CardSparky user connects their OWN eBay seller account (3-legged
// OAuth) to push their own cards under their own eBay identity. Tokens are
// encrypted and persisted per-user (ebay_user_tokens), keyed by the stable
// Auth.users.id - NOT the spoofable `owner` display-name string used
// elsewhere in this file - to limit the blast radius of a spoofed owner.
//
// NOTE ON AUTH: like the rest of this app, there is no session/JWT
// verification here - the caller's identity is resolved by looking up
// `owner` (display name) in Auth.users, consistent with getAccountByOwner()
// above. This is a known gap (see comment on getAccountByOwner) that matters
// more here than elsewhere, since it's now guarding access to a live,
// encrypted eBay OAuth connection rather than just a card collection.
async function getUserIdByOwner(owner) {
  if (!owner || !pools['Auth']) return null
  const [rows] = await pools['Auth'].query(
    'SELECT id FROM users WHERE display_name = ? OR full_name = ? LIMIT 1',
    [owner, owner]
  )
  return rows[0]?.id || null
}

let _ebayOAuthService = null
async function getEbayOAuth() {
  if (_ebayOAuthService) return _ebayOAuthService
  const { default: EbayOAuthService } = await import('./src/services/ebayOAuth.js')
  _ebayOAuthService = new EbayOAuthService(pools['Auth'])
  return _ebayOAuthService
}

// Start the "Connect eBay account" flow. Redirects the browser to eBay's own
// login/consent page - CardSparky never sees the user's eBay password.
app.get('/api/ebay/oauth/login', async (req, res) => {
  const { owner } = req.query
  if (!owner) return res.status(400).json({ error: 'owner is required' })
  if (!(await requireTier(owner, 'elite', res))) return

  try {
    const userId = await getUserIdByOwner(owner)
    if (!userId) return res.status(404).json({ error: 'User not found' })

    const oauth = await getEbayOAuth()
    const url = await oauth.getAuthorizationUrl(userId)
    res.redirect(url)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// eBay redirects back here after the user grants (or denies) consent.
app.get('/api/ebay/oauth/callback', async (req, res) => {
  const { code, state, error, error_description } = req.query
  const frontendBase = process.env.VITE_API_URL || ''

  if (error) {
    return res.redirect(`${frontendBase}/?ebayConnect=denied&reason=${encodeURIComponent(error_description || error)}`)
  }
  if (!code || !state) {
    return res.status(400).json({ error: 'Missing code or state from eBay callback' })
  }

  try {
    const oauth = await getEbayOAuth()
    const userId = await oauth.consumeState(state)
    await oauth.exchangeCodeForToken(code, userId)
    res.redirect(`${frontendBase}/?ebayConnect=success`)
  } catch (err) {
    console.error('[eBay OAuth] Callback error:', err.message)
    res.redirect(`${frontendBase}/?ebayConnect=error&reason=${encodeURIComponent(err.message)}`)
  }
})

// Check whether the caller's account has an active eBay connection.
app.get('/api/ebay/oauth/status', async (req, res) => {
  const { owner } = req.query
  if (!owner) return res.status(400).json({ error: 'owner is required' })

  try {
    const userId = await getUserIdByOwner(owner)
    if (!userId) return res.json({ connected: false })

    const oauth = await getEbayOAuth()
    const connection = await oauth.isConnected(userId)
    res.json({
      connected: !!connection,
      ebayUsername: connection?.ebayUsername || null,
      connectedAt: connection?.connectedAt || null,
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Disconnect the caller's eBay account (revokes the token with eBay too).
app.post('/api/ebay/oauth/disconnect', async (req, res) => {
  const { owner } = req.body
  if (!owner) return res.status(400).json({ error: 'owner is required' })

  try {
    const userId = await getUserIdByOwner(owner)
    if (!userId) return res.status(404).json({ error: 'User not found' })

    const oauth = await getEbayOAuth()
    await oauth.disconnect(userId)
    res.json({
      ok: true,
      note: 'CardSparky will no longer use your eBay connection. To fully revoke access on eBay\'s side, visit eBay Account Settings > Third party access.',
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Persist which CardValue rows have been listed on eBay and under what SKU/offer
// (task #2361), so the collection can show listed status and avoid duplicates.
let _ebayCardSkuMapReady = false
async function ensureEbayCardSkuMap() {
  if (_ebayCardSkuMapReady || !pools['IndCards']) return
  await pools['IndCards'].query(`CREATE TABLE IF NOT EXISTS ebay_card_sku_map (
    card_id INT NOT NULL,
    owner VARCHAR(25) NOT NULL,
    sku VARCHAR(64) NOT NULL,
    offer_id VARCHAR(64) NULL,
    listing_id VARCHAR(64) NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'listed',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (card_id, owner),
    UNIQUE KEY uniq_sku (sku),
    KEY idx_owner (owner)
  )`).catch(() => {})
  _ebayCardSkuMapReady = true
}
async function recordEbayCardSku({ cardId, owner, sku, offerId = null, listingId = null, status = 'listed' }) {
  if (!pools['IndCards']) return
  await ensureEbayCardSkuMap()
  await pools['IndCards'].query(
    `INSERT INTO ebay_card_sku_map (card_id, owner, sku, offer_id, listing_id, status)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE sku = VALUES(sku), offer_id = VALUES(offer_id),
       listing_id = VALUES(listing_id), status = VALUES(status)`,
    [cardId, owner, sku, offerId, listingId, status]
  )
}

// Push a card to eBay: creates a real inventory item + offer + publishes it
// under the caller's own connected eBay seller account.
app.post('/api/mycards/push-to-ebay', async (req, res) => {
  const { cardId, listingPrice, condition, quantity, description, owner } = req.body

  if (!cardId || !owner) {
    return res.status(400).json({ error: 'cardId and owner required' })
  }
  if (!listingPrice || isNaN(parseFloat(listingPrice))) {
    return res.status(400).json({ error: 'listingPrice is required' })
  }
  if (!(await requireTier(owner, 'elite', res))) return
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })

  try {
    const userId = await getUserIdByOwner(owner)
    if (!userId) return res.status(404).json({ error: 'User not found' })

    // Widen the SELECT beyond the old stub's ID/Name/Number - we need the
    // full record to build a listing (image, sport/year/set for the title
    // and category resolution, grade for condition/description).
    const [[card]] = await pools['IndCards'].query(
      `SELECT ID, Sport, Year, Card, Name, Number, Type, GradingCompany, Grade,
              RookieCard, SerielNumbered, ImageUrl, UngradedPrice
       FROM CardValue WHERE ID = ? AND LOWER(Owner) = LOWER(?) LIMIT 1`,
      [cardId, owner]
    )
    if (!card) return res.status(404).json({ error: 'Card not found' })

    // eBay's Inventory API requires a publicly fetchable HTTPS image URL.
    // ImageUrl here is free-text entered by the user (no upload pipeline
    // exists in this app), so we can't assume it's valid or reachable.
    const imageUrls = []
    if (card.ImageUrl && /^https?:\/\//i.test(card.ImageUrl)) {
      imageUrls.push(card.ImageUrl)
    }
    if (imageUrls.length === 0) {
      return res.status(400).json({
        error: 'This card has no valid image URL. eBay requires at least one publicly accessible image to list an item. Add an image URL to the card first.',
        code: 'EBAY_IMAGE_REQUIRED',
      })
    }

    // Build SKU, title, description, condition, and enriched item aspects from
    // the card via the shared mapper (task #2361) so every list-on-eBay entry
    // point produces consistent, aspect-rich listings.
    const { buildCardListingFields } = await import('./src/services/cardToEbay.js')
    const fields = buildCardListingFields(card, { condition, description })

    const { default: EbayListingService } = await import('./src/services/ebayListing.js')
    const oauth = await getEbayOAuth()
    const listingService = new EbayListingService(oauth, userId)

    const result = await listingService.publishCardListing({
      sku: fields.sku,
      title: fields.title,
      description: fields.description,
      imageUrls,
      condition: fields.condition,
      aspects: fields.aspects,
      price: parseFloat(listingPrice),
      quantity: parseInt(quantity) || 1,
      categoryQuery: fields.categoryQuery,
    })

    // Record the card -> SKU/listing link so the collection knows what's listed.
    await recordEbayCardSku({
      cardId: card.ID,
      owner,
      sku: fields.sku,
      offerId: result?.offerId || null,
      listingId: result?.listingId || null,
    }).catch(() => {})

    res.json({
      ok: true,
      message: 'Listing published to eBay',
      card: { id: card.ID, name: card.Name, number: card.Number },
      ebay: result,
    })
  } catch (err) {
    if (err.code === 'EBAY_NOT_CONNECTED') {
      return res.status(409).json({ error: err.message, code: err.code, connectUrl: '/api/ebay/oauth/login' })
    }
    if (err.code === 'EBAY_SELLER_NOT_READY') {
      return res.status(409).json({ error: err.message, code: err.code, missing: err.missing })
    }
    if (err.code === 'EBAY_CATEGORY_NOT_FOUND') {
      return res.status(422).json({ error: err.message, code: err.code })
    }
    console.error('[Push to eBay] Error:', err)
    res.status(500).json({ error: err.message })
  }
})

// ── Generic Query (read-only, sport catalogs only) ─────────────────────────────
// Powers Custom Reports. Hardened: SELECT-only, single statement, no dangerous
// keywords, and blocked from sensitive databases (auth/collection/etc.). This
// endpoint previously ran ARBITRARY SQL from the query string.
const QUERY_DENIED_DBS = new Set([
  'Auth', 'IndCards', 'tex7275_Auth', 'tex7275_IndCards', 'tex7275_Affiliates',
  'tex7275_ProjectTracker', 'tex7275_true_crime_db', 'tex7275_PitchPassport',
])
// SECURITY (task #2450): this ad-hoc SELECT endpoint was previously
// unauthenticated and reachable by anyone on the public site. It is now gated
// behind requireAuth, and an implicit row cap is enforced so a single query
// can't scan/return unbounded rows. The raw-SQL client path (Custom Reports) is
// being replaced by a parameterized guided-report API (task #2457); after that
// this endpoint can be locked down further or removed.
const QUERY_ROW_CAP = 1000
app.get('/api/:db/query', requireAuth, async (req, res) => {
  const { db } = req.params
  const { sql } = req.query
  if (!pools[db]) return res.status(400).json({ error: 'Unknown database' })
  if (QUERY_DENIED_DBS.has(db)) return res.status(403).json({ error: 'Queries not allowed on this database' })
  let q = String(sql || '').trim()
  const lc = q.toLowerCase()
  if (!lc.startsWith('select')) return res.status(400).json({ error: 'Only SELECT queries are allowed' })
  // Reject stacked statements and any write/DDL/file keywords (defense in depth)
  if (/;\s*\S/.test(q) || /\b(insert|update|delete|drop|alter|truncate|create|grant|revoke|replace|call|set)\b/i.test(lc) || /into\s+(outfile|dumpfile)/i.test(lc)) {
    return res.status(400).json({ error: 'Query not allowed' })
  }
  // Enforce a row cap: if the author didn't bound the result, append a LIMIT.
  if (!/\blimit\b/i.test(lc)) q = `${q.replace(/;+\s*$/, '')} LIMIT ${QUERY_ROW_CAP}`
  try {
    const [rows] = await pools[db].query(q)
    res.json(Array.isArray(rows) ? rows.slice(0, QUERY_ROW_CAP) : rows)
  } catch (err) {
    res.status(500).json({ error: 'Query failed' })
  }
})

// ── Affiliate Cards (from tex7275_Affiliates database) ──────────────────────────
// ── Public Market Movers (anonymized, cached) ──────────────────────────────────
// Aggregate, non-personal trending data for the Home widget (guests included):
// most-collected sets across all owners, and biggest price movers from the
// price-history series. No owner identifiers are ever selected or returned.
let moversCache = { ts: 0, data: null }
const MOVERS_TTL = 60 * 1000

app.get('/api/public/movers', async (req, res) => {
  res.set('Cache-Control', 'public, max-age=60')
  if (!pools['IndCards']) return res.json({ mostAdded: [], gainers: [], losers: [], asOf: null })
  const now = Date.now()
  if (moversCache.data && now - moversCache.ts < MOVERS_TTL) return res.json(moversCache.data)
  try {
    // Most-collected sets (counts only — no owner data).
    const mostAddedQ = pools['IndCards'].query(
      `SELECT Card AS setName, Sport AS sport, COUNT(*) AS count
         FROM CardValue
        WHERE Card IS NOT NULL AND Card <> '' AND (Sold = 0 OR Sold IS NULL)
        GROUP BY Card, Sport
        ORDER BY count DESC
        LIMIT 10`
    ).catch(() => [[]])

    // Biggest movers from the price-history series (catalog-level, anonymized).
    // Empty until history accrues; window-fn / empty-table tolerant.
    const moversQ = pools['IndCards'].query(
      `WITH ranked AS (
         SELECT card_id, ungraded_price,
                ROW_NUMBER() OVER (PARTITION BY card_id ORDER BY recorded_at DESC) rn
         FROM card_price_history
       )
       SELECT cv.Name AS name, cv.Card AS setName, cv.Sport AS sport,
              l.ungraded_price AS current, p.ungraded_price AS previous,
              ROUND(l.ungraded_price - p.ungraded_price, 2) AS delta,
              ROUND((l.ungraded_price - p.ungraded_price) / NULLIF(p.ungraded_price, 0) * 100, 1) AS pct
         FROM ranked l
         JOIN ranked p ON p.card_id = l.card_id AND p.rn = 2
         JOIN CardValue cv ON cv.ID = l.card_id
        WHERE l.rn = 1 AND p.ungraded_price > 0 AND l.ungraded_price <> p.ungraded_price
        ORDER BY ABS(l.ungraded_price - p.ungraded_price) DESC
        LIMIT 20`
    ).catch(() => [[]])

    const [[mostAdded], [moverRows]] = await Promise.all([mostAddedQ, moversQ])
    const movers = (moverRows || []).map(m => ({ ...m, count: undefined }))
    const gainers = movers.filter(m => Number(m.delta) > 0).sort((a, b) => b.pct - a.pct).slice(0, 5)
    const losers = movers.filter(m => Number(m.delta) < 0).sort((a, b) => a.pct - b.pct).slice(0, 5)

    const data = {
      mostAdded: (mostAdded || []).map(r => ({ setName: r.setName, sport: r.sport, count: Number(r.count) })),
      gainers,
      losers,
      asOf: new Date().toISOString(),
    }
    moversCache = { ts: now, data }
    res.json(data)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Public Community Activity (anonymized, cached) ─────────────────────────────
// Signs-of-life stats for the Home widget: totals, collectors, weekly activity,
// and trending players. Aggregate counts + catalog names only — no owner data.
let communityCache = { ts: 0, data: null }
const COMMUNITY_TTL = 2 * 60 * 1000

app.get('/api/public/community', async (req, res) => {
  res.set('Cache-Control', 'public, max-age=120')
  if (!pools['IndCards']) return res.json({ totalCards: 0, collectors: 0, addedThisWeek: 0, trendingPlayers: [] })
  const now = Date.now()
  if (communityCache.data && now - communityCache.ts < COMMUNITY_TTL) return res.json(communityCache.data)
  try {
    const [[totals], [week], [players]] = await Promise.all([
      pools['IndCards'].query('SELECT COUNT(*) AS totalCards, COUNT(DISTINCT Owner) AS collectors FROM CardValue'),
      pools['IndCards'].query('SELECT COUNT(*) AS addedThisWeek FROM CardValue WHERE LastUpdated >= (NOW() - INTERVAL 7 DAY)').catch(() => [[{ addedThisWeek: 0 }]]),
      pools['IndCards'].query(
        `SELECT Name AS name, COUNT(*) AS count
           FROM CardValue
          WHERE Name IS NOT NULL AND Name <> ''
          GROUP BY Name
          ORDER BY count DESC
          LIMIT 8`
      ).catch(() => [[]]),
    ])
    // Note: the platform-wide total card count is intentionally NOT exposed here
    // (it's all-users data). It's served admin-only from /api/admin/card-tracked.
    const data = {
      collectors: Number(totals[0]?.collectors ?? 0),
      addedThisWeek: Number(week[0]?.addedThisWeek ?? 0),
      trendingPlayers: (players || []).map(p => ({ name: p.name, count: Number(p.count) })),
      asOf: new Date().toISOString(),
    }
    communityCache = { ts: now, data }
    res.json(data)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// NOTE: the admin "Card Tracked" platform totals were relocated to the Denick
// admin portal (GET /api/cardsparky/metrics there). CardSparky no longer
// computes or exposes them.

// ── Recently viewed (per-user, server-backed) ─────────────────────────────────
// Under the /api/mycards guard, so `owner` is taken from the token (never the
// client). Powers the Home "Continue where you left off" section across devices.
let recentTableReady = false
async function ensureRecentViews() {
  if (recentTableReady) return
  await pools['Auth'].query(`CREATE TABLE IF NOT EXISTS recent_views (
    id INT AUTO_INCREMENT PRIMARY KEY,
    owner VARCHAR(191) NOT NULL,
    item_type VARCHAR(32) NOT NULL DEFAULT 'sport',
    item_key VARCHAR(191) NOT NULL,
    viewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uniq_owner_item (owner, item_type, item_key)
  ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`).catch(() => {})
  recentTableReady = true
}

app.post('/api/mycards/recent-views', async (req, res) => {
  const owner = req.auth?.owner // source of truth is the token, never the client
  const itemType = String(req.body?.item_type || 'sport').slice(0, 32)
  const itemKey = String(req.body?.item_key || '').slice(0, 191)
  if (!owner || !itemKey) return res.status(400).json({ error: 'owner and item_key required' })
  try {
    await ensureRecentViews()
    await pools['Auth'].query(
      'INSERT INTO recent_views (owner, item_type, item_key) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE viewed_at = NOW()',
      [owner, itemType, itemKey]
    )
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/mycards/recent-views', async (req, res) => {
  const owner = req.auth?.owner // source of truth is the token, never the client
  const itemType = req.query?.item_type
  if (!owner) return res.status(400).json({ error: 'owner required' })
  try {
    await ensureRecentViews()
    const where = ['owner = ?']
    const params = [owner]
    if (itemType) { where.push('item_type = ?'); params.push(itemType) }
    const [rows] = await pools['Auth'].query(
      `SELECT item_type, item_key, viewed_at FROM recent_views WHERE ${where.join(' AND ')} ORDER BY viewed_at DESC LIMIT 12`,
      params
    )
    res.json(rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Newsletter signup (public, deduped, rate-limited) ──────────────────────────
const newsletterRate = new Map()
let emailTableReady = false
async function ensureEmailSubscribers() {
  if (emailTableReady) return
  await pools['Auth'].query(`CREATE TABLE IF NOT EXISTS email_subscribers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    source VARCHAR(100) DEFAULT 'home',
    ip VARCHAR(64) DEFAULT '',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`).catch(() => {})
  emailTableReady = true
}

app.post('/api/newsletter/subscribe', async (req, res) => {
  const { email, source, company } = req.body || {}
  // Honeypot: real users never fill this hidden field. Accept silently, store nothing.
  if (company) return res.json({ ok: true })
  if (!email || typeof email !== 'string' || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 255) {
    return res.status(400).json({ error: 'A valid email is required.' })
  }
  if (!pools['Auth']) return res.status(400).json({ error: 'Not configured' })
  const ip = (req.headers['x-forwarded-for']?.split(',')[0]?.trim()) || req.ip || 'unknown'
  const nowT = Date.now()
  const hits = (newsletterRate.get(ip) || []).filter(t => nowT - t < 600000)
  if (hits.length >= 5) return res.status(429).json({ error: 'Too many attempts. Please try again later.' })
  hits.push(nowT); newsletterRate.set(ip, hits)
  try {
    await ensureEmailSubscribers()
    await pools['Auth'].query(
      'INSERT INTO email_subscribers (email, source, ip) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE email = email',
      [email.toLowerCase(), (source || 'home').slice(0, 100), ip.slice(0, 64)]
    )
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Public New & Recent Releases (cached) ──────────────────────────────────────
// Sets from the most recent release years in the catalog, so collectors have a
// reason to check back. Aggregate (set + year + count), no owner data.
// Cache keyed by sport ('all' or a sport name) so filtered results aren't
// cross-served. (#2563)
const releasesCache = {}
const RELEASES_TTL = 10 * 60 * 1000

app.get('/api/public/releases', async (req, res) => {
  res.set('Cache-Control', 'public, max-age=300')
  if (!pools['IndCards']) return res.json({ releases: [] })
  const sport = typeof req.query.sport === 'string' ? req.query.sport.trim().slice(0, 64) : ''
  const cacheKey = sport || 'all'
  const now = Date.now()
  const cached = releasesCache[cacheKey]
  if (cached && now - cached.ts < RELEASES_TTL) return res.json(cached.data)
  try {
    const where = [`Year REGEXP '^[0-9]{4}$'`, `Card IS NOT NULL`, `Card <> ''`]
    const params = []
    if (sport) { where.push('Sport = ?'); params.push(sport) } // parameterized — never interpolated
    const [rows] = await pools['IndCards'].query(
      `SELECT Card AS setName, Sport AS sport, Year AS year, COUNT(*) AS count
         FROM CardValue
        WHERE ${where.join(' AND ')}
        GROUP BY Card, Sport, Year
        ORDER BY CAST(Year AS UNSIGNED) DESC, count DESC
        LIMIT 12`,
      params
    )
    const data = {
      releases: (rows || []).map(r => ({ setName: r.setName, sport: r.sport, year: r.year, count: Number(r.count) })),
      sport: sport || null,
      asOf: new Date().toISOString(),
    }
    // On the unfiltered call, also return the distinct sports present so the UI
    // picklist offers exactly the values that will match the Sport filter.
    if (!sport) {
      const [srows] = await pools['IndCards'].query(
        `SELECT DISTINCT Sport FROM CardValue WHERE Sport IS NOT NULL AND Sport <> '' ORDER BY Sport`
      ).catch(() => [[]])
      data.sports = (srows || []).map(r => r.Sport)
    }
    releasesCache[cacheKey] = { ts: now, data }
    res.json(data)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/affiliates', async (req, res) => {
  const { site_id, page } = req.query
  if (!pools['tex7275_Affiliates']) return res.status(400).json({ error: 'Affiliates database not configured' })
  
  try {
    const where = []
    const params = []
    if (site_id) { where.push('site_id = ?'); params.push(site_id) }
    if (page) { where.push('page = ?'); params.push(page) }
    
    const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''
    const [rows] = await pools['tex7275_Affiliates'].query(
      `SELECT * FROM affiliate_cards ${whereSql} ORDER BY sort_order ASC, id ASC`,
      params
    )
    res.json(rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/affiliates', requireAdmin, async (req, res) => {
  const { site_id, page, icon, title, description, cta, href, tag, sort_order } = req.body
  if (!title || !href) return res.status(400).json({ error: 'Title and href are required' })
  if (!pools['tex7275_Affiliates']) return res.status(400).json({ error: 'Affiliates database not configured' })
  
  try {
    const [result] = await pools['tex7275_Affiliates'].query(
      `INSERT INTO affiliate_cards (site_id, page, icon, title, description, cta, href, tag, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [site_id || null, page || 'grading', icon || '', title, description || '', cta || '', href, tag || '', sort_order || 0]
    )
    res.json({ ok: true, id: result.insertId })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.put('/api/affiliates/:id', requireAdmin, async (req, res) => {
  const { site_id, page, icon, title, description, cta, href, tag, sort_order } = req.body
  if (!pools['tex7275_Affiliates']) return res.status(400).json({ error: 'Affiliates database not configured' })
  
  try {
    const updates = []
    const params = []
    if (site_id !== undefined) { updates.push('site_id = ?'); params.push(site_id) }
    if (page !== undefined) { updates.push('page = ?'); params.push(page) }
    if (icon !== undefined) { updates.push('icon = ?'); params.push(icon) }
    if (title !== undefined) { updates.push('title = ?'); params.push(title) }
    if (description !== undefined) { updates.push('description = ?'); params.push(description) }
    if (cta !== undefined) { updates.push('cta = ?'); params.push(cta) }
    if (href !== undefined) { updates.push('href = ?'); params.push(href) }
    if (tag !== undefined) { updates.push('tag = ?'); params.push(tag) }
    if (sort_order !== undefined) { updates.push('sort_order = ?'); params.push(sort_order) }
    
    if (updates.length === 0) return res.status(400).json({ error: 'Nothing to update' })
    
    params.push(req.params.id)
    await pools['tex7275_Affiliates'].query(
      `UPDATE affiliate_cards SET ${updates.join(', ')} WHERE id = ?`,
      params
    )
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.delete('/api/affiliates/:id', requireAdmin, async (req, res) => {
  if (!pools['tex7275_Affiliates']) return res.status(400).json({ error: 'Affiliates database not configured' })
  
  try {
    await pools['tex7275_Affiliates'].query('DELETE FROM affiliate_cards WHERE id = ?', [req.params.id])
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── eBay Phase 2: Inventory Management ─────────────────────────────────────────
import EbayInventoryService from './src/services/ebayInventory.js'

// These routes manage a connected eBay seller's inventory/listings/orders
// directly (distinct from the higher-level "push a card to eBay" flow
// above). They require the caller's own eBay connection, resolved the same
// way as push-to-eBay: an `owner` (query param for GET, body field for
// POST/PUT/PATCH/DELETE) resolved to a stable Auth.users.id.
async function resolveEbayUser(req, res) {
  const owner = req.query.owner || req.body?.owner
  if (!owner) {
    res.status(400).json({ error: 'owner is required' })
    return null
  }
  const userId = await getUserIdByOwner(owner)
  if (!userId) {
    res.status(404).json({ error: 'User not found' })
    return null
  }
  return userId
}

// Turn an eBay service error into a clean, actionable response. When the seller
// hasn't connected (or finished setting up) their eBay account, return 409 with
// a connect hint so the UI can prompt "Connect your eBay account" instead of
// showing a scary "Failed to fetch" 500. Anything else is a real 500.
function sendEbayError(res, err) {
  if (err?.code === 'EBAY_NOT_CONNECTED') return res.status(409).json({ error: err.message, code: err.code, connectUrl: '/api/ebay/oauth/login' })
  if (err?.code === 'EBAY_SELLER_NOT_READY') return res.status(409).json({ error: err.message, code: err.code, missing: err.missing })
  return res.status(500).json({ error: err.message })
}

app.get('/api/ebay/inventory', async (req, res) => {
  try {
    const userId = await resolveEbayUser(req, res)
    if (!userId) return
    const oauth = await getEbayOAuth()
    const service = new EbayInventoryService(oauth, userId)
    const result = await service.getInventoryItems(req.query)
    res.json(result)
  } catch (err) {
    sendEbayError(res, err)
  }
})

// NOTE: /stats must be declared BEFORE /:sku, otherwise Express matches
// /api/ebay/inventory/stats as :sku="stats" and calls getInventoryItem("stats").
app.get('/api/ebay/inventory/stats', async (req, res) => {
  try {
    const userId = await resolveEbayUser(req, res)
    if (!userId) return
    const oauth = await getEbayOAuth()
    const service = new EbayInventoryService(oauth, userId)
    const result = await service.getInventoryStats()
    res.json(result)
  } catch (err) {
    sendEbayError(res, err)
  }
})

app.get('/api/ebay/inventory/:sku', async (req, res) => {
  try {
    const userId = await resolveEbayUser(req, res)
    if (!userId) return
    const oauth = await getEbayOAuth()
    const service = new EbayInventoryService(oauth, userId)
    const result = await service.getInventoryItem(req.params.sku)
    res.json(result)
  } catch (err) {
    sendEbayError(res, err)
  }
})

app.post('/api/ebay/inventory', async (req, res) => {
  try {
    const userId = await resolveEbayUser(req, res)

    if (!userId) return

    const oauth = await getEbayOAuth()

    const service = new EbayInventoryService(oauth, userId)
    const result = await service.createInventoryItem(req.body.sku, req.body)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.put('/api/ebay/inventory/:sku', async (req, res) => {
  try {
    const userId = await resolveEbayUser(req, res)

    if (!userId) return

    const oauth = await getEbayOAuth()

    const service = new EbayInventoryService(oauth, userId)
    const result = await service.updateInventoryItem(req.params.sku, req.body)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.patch('/api/ebay/inventory/:sku/quantity', async (req, res) => {
  try {
    const userId = await resolveEbayUser(req, res)

    if (!userId) return

    const oauth = await getEbayOAuth()

    const service = new EbayInventoryService(oauth, userId)
    const result = await service.updateInventoryQuantity(req.params.sku, req.body.quantity)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.delete('/api/ebay/inventory/:sku', async (req, res) => {
  try {
    const userId = await resolveEbayUser(req, res)

    if (!userId) return

    const oauth = await getEbayOAuth()

    const service = new EbayInventoryService(oauth, userId)
    const result = await service.deleteInventoryItem(req.params.sku)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/ebay/inventory/bulk/create', async (req, res) => {
  try {
    const userId = await resolveEbayUser(req, res)

    if (!userId) return

    const oauth = await getEbayOAuth()

    const service = new EbayInventoryService(oauth, userId)
    const result = await service.bulkCreateInventoryItems(req.body.items)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/ebay/inventory/bulk/update-quantities', async (req, res) => {
  try {
    const userId = await resolveEbayUser(req, res)

    if (!userId) return

    const oauth = await getEbayOAuth()

    const service = new EbayInventoryService(oauth, userId)
    const result = await service.bulkUpdateInventoryQuantities(req.body.updates)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/ebay/inventory/sync', async (req, res) => {
  try {
    const userId = await resolveEbayUser(req, res)

    if (!userId) return

    const oauth = await getEbayOAuth()

    const service = new EbayInventoryService(oauth, userId)
    const result = await service.syncInventoryToEbay(req.body.inventory)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── eBay Phase 2: Listing Management ───────────────────────────────────────────
// NOTE: the old template/draft-based routes that used to live here
// (POST /api/ebay/listings/templates, /drafts, /from-template,
// /with-variations, /bulk/create, /bulk/publish) have been removed. They
// called a fabricated `/sell/listing/v1/item_draft` endpoint that does not
// exist in eBay's real API - eBay has no "listing draft" resource. The real
// flow (inventory item -> offer -> publish) is implemented in
// EbayListingService.publishCardListing() and exposed via
// POST /api/mycards/push-to-ebay above. See EbayListingService for the
// individual createInventoryItem/createOffer/publishOffer/withdrawOffer
// steps if a lower-level API is needed later.
import EbayListingService from './src/services/ebayListing.js'

// ── eBay listing drafts (task #2362) ───────────────────────────────────────────
// eBay has no server-side "draft" resource (the old fake draft routes were
// removed). These drafts are LOCAL: a seller composes a listing here, we store
// it in our DB, and "publish" runs the real inventory->offer->publish flow via
// EbayListingService.publishCardListing().
let _ebayListingDraftsReady = false
async function ensureEbayListingDrafts() {
  if (_ebayListingDraftsReady || !pools['IndCards']) return
  await pools['IndCards'].query(`CREATE TABLE IF NOT EXISTS ebay_card_listing_drafts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    owner VARCHAR(25) NOT NULL,
    card_id INT NULL,
    sku VARCHAR(64) NULL,
    title VARCHAR(120) NOT NULL,
    description TEXT NULL,
    price DECIMAL(10,2) NULL,
    quantity INT NOT NULL DEFAULT 1,
    \`condition\` VARCHAR(30) NOT NULL DEFAULT 'USED',
    category VARCHAR(120) NULL,
    aspects JSON NULL,
    image_urls JSON NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'draft',
    offer_id VARCHAR(64) NULL,
    listing_id VARCHAR(64) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY idx_owner (owner),
    KEY idx_owner_status (owner, status)
  )`).catch(() => {})
  _ebayListingDraftsReady = true
}
function parseJsonCol(v, fallback) {
  if (v == null) return fallback
  if (typeof v === 'object') return v
  try { return JSON.parse(v) } catch { return fallback }
}

// List the caller's drafts
app.get('/api/ebay/listings/drafts', async (req, res) => {
  const owner = req.query.owner
  if (!owner) return res.status(400).json({ error: 'owner is required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  try {
    await ensureEbayListingDrafts()
    const [rows] = await pools['IndCards'].query(
      `SELECT * FROM ebay_card_listing_drafts WHERE LOWER(owner) = LOWER(?) ORDER BY updated_at DESC`,
      [owner]
    )
    const drafts = rows.map(r => ({ ...r, aspects: parseJsonCol(r.aspects, {}), image_urls: parseJsonCol(r.image_urls, []) }))
    res.json({ drafts })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Create a draft. If card_id is supplied, fields are prefilled from the card via
// the shared mapper so drafts and direct pushes stay consistent.
app.post('/api/ebay/listings/drafts', async (req, res) => {
  const { owner, cardId, title, description, price, quantity, condition, category, aspects, imageUrls } = req.body || {}
  if (!owner) return res.status(400).json({ error: 'owner is required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  try {
    await ensureEbayListingDrafts()
    let draft = { title, description, price, quantity, condition, category, aspects, imageUrls, sku: null, cardId: cardId || null }
    if (cardId) {
      const [[card]] = await pools['IndCards'].query(
        `SELECT ID, Sport, Year, Card, Name, Number, Type, GradingCompany, Grade,
                RookieCard, SerielNumbered, ImageUrl FROM CardValue
         WHERE ID = ? AND LOWER(Owner) = LOWER(?) LIMIT 1`,
        [cardId, owner]
      )
      if (!card) return res.status(404).json({ error: 'Card not found' })
      const { buildCardListingFields } = await import('./src/services/cardToEbay.js')
      const f = buildCardListingFields(card, { condition, description })
      draft = {
        title: title || f.title,
        description: description || f.description,
        price: price != null ? price : null,
        quantity: quantity || 1,
        condition: condition || f.condition,
        category: category || f.categoryQuery,
        aspects: aspects || f.aspects,
        imageUrls: imageUrls || (card.ImageUrl && /^https?:\/\//i.test(card.ImageUrl) ? [card.ImageUrl] : []),
        sku: f.sku,
        cardId: card.ID,
      }
    }
    if (!draft.title) return res.status(400).json({ error: 'title is required' })
    const [result] = await pools['IndCards'].query(
      `INSERT INTO ebay_card_listing_drafts
        (owner, card_id, sku, title, description, price, quantity, \`condition\`, category, aspects, image_urls)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [owner, draft.cardId, draft.sku, String(draft.title).slice(0, 120), draft.description || null,
       draft.price != null ? draft.price : null, parseInt(draft.quantity) || 1, draft.condition || 'USED',
       draft.category || null, JSON.stringify(draft.aspects || {}), JSON.stringify(draft.imageUrls || [])]
    )
    res.json({ ok: true, id: result.insertId })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Update a draft
app.put('/api/ebay/listings/drafts/:id', async (req, res) => {
  const { owner, title, description, price, quantity, condition, category, aspects, imageUrls } = req.body || {}
  if (!owner) return res.status(400).json({ error: 'owner is required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  try {
    await ensureEbayListingDrafts()
    const [result] = await pools['IndCards'].query(
      `UPDATE ebay_card_listing_drafts SET
        title = COALESCE(?, title), description = COALESCE(?, description),
        price = COALESCE(?, price), quantity = COALESCE(?, quantity),
        \`condition\` = COALESCE(?, \`condition\`), category = COALESCE(?, category),
        aspects = COALESCE(?, aspects), image_urls = COALESCE(?, image_urls)
       WHERE id = ? AND LOWER(owner) = LOWER(?) AND status = 'draft'`,
      [title != null ? String(title).slice(0, 120) : null, description ?? null,
       price ?? null, quantity != null ? parseInt(quantity) : null,
       condition ?? null, category ?? null,
       aspects != null ? JSON.stringify(aspects) : null,
       imageUrls != null ? JSON.stringify(imageUrls) : null,
       req.params.id, owner]
    )
    if (!result.affectedRows) return res.status(404).json({ error: 'Draft not found or already published' })
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Delete a draft
app.delete('/api/ebay/listings/drafts/:id', async (req, res) => {
  const owner = req.query.owner || req.body?.owner
  if (!owner) return res.status(400).json({ error: 'owner is required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  try {
    await ensureEbayListingDrafts()
    const [result] = await pools['IndCards'].query(
      `DELETE FROM ebay_card_listing_drafts WHERE id = ? AND LOWER(owner) = LOWER(?)`,
      [req.params.id, owner]
    )
    if (!result.affectedRows) return res.status(404).json({ error: 'Draft not found' })
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Publish a draft: runs the real inventory->offer->publish flow on eBay.
app.post('/api/ebay/listings/drafts/:id/publish', async (req, res) => {
  const owner = req.body?.owner || req.query.owner
  if (!owner) return res.status(400).json({ error: 'owner is required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  if (!(await requireTier(owner, 'elite', res))) return
  try {
    await ensureEbayListingDrafts()
    const [[draft]] = await pools['IndCards'].query(
      `SELECT * FROM ebay_card_listing_drafts WHERE id = ? AND LOWER(owner) = LOWER(?) LIMIT 1`,
      [req.params.id, owner]
    )
    if (!draft) return res.status(404).json({ error: 'Draft not found' })
    if (draft.status === 'published') return res.status(409).json({ error: 'Draft already published' })
    if (draft.price == null || isNaN(parseFloat(draft.price))) {
      return res.status(400).json({ error: 'Set a price on the draft before publishing' })
    }
    const imageUrls = parseJsonCol(draft.image_urls, [])
    if (!imageUrls.length) {
      return res.status(400).json({ error: 'eBay requires at least one public image URL to publish.', code: 'EBAY_IMAGE_REQUIRED' })
    }
    const userId = await getUserIdByOwner(owner)
    if (!userId) return res.status(404).json({ error: 'User not found' })
    const sku = draft.sku || (draft.card_id ? `CS-${draft.card_id}` : `CS-DRAFT-${draft.id}`)
    const oauth = await getEbayOAuth()
    const listingService = new EbayListingService(oauth, userId)
    const result = await listingService.publishCardListing({
      sku,
      title: draft.title,
      description: draft.description || draft.title,
      imageUrls,
      condition: draft.condition || 'USED',
      aspects: parseJsonCol(draft.aspects, {}),
      price: parseFloat(draft.price),
      quantity: parseInt(draft.quantity) || 1,
      categoryQuery: draft.category || 'trading card',
    })
    await pools['IndCards'].query(
      `UPDATE ebay_card_listing_drafts SET status = 'published', sku = ?, offer_id = ?, listing_id = ? WHERE id = ?`,
      [sku, result?.offerId || null, result?.listingId || null, draft.id]
    )
    if (draft.card_id) {
      await recordEbayCardSku({ cardId: draft.card_id, owner, sku, offerId: result?.offerId || null, listingId: result?.listingId || null }).catch(() => {})
    }
    res.json({ ok: true, message: 'Draft published to eBay', ebay: result })
  } catch (err) {
    if (err.code === 'EBAY_NOT_CONNECTED') return res.status(409).json({ error: err.message, code: err.code, connectUrl: '/api/ebay/oauth/login' })
    if (err.code === 'EBAY_SELLER_NOT_READY') return res.status(409).json({ error: err.message, code: err.code, missing: err.missing })
    if (err.code === 'EBAY_CATEGORY_NOT_FOUND') return res.status(422).json({ error: err.message, code: err.code })
    console.error('[eBay Draft Publish] Error:', err)
    res.status(500).json({ error: err.message })
  }
})

// ── eBay listing TEMPLATES (task #2665) ────────────────────────────────────────
// Reusable listing presets, stored LOCALLY in our DB (eBay has no template
// resource). A template pre-fills the Create Listing form; it is not pushed to
// eBay by itself. One row per (owner, name). Owner-scoped like drafts.
let _ebayListingTemplatesReady = false
async function ensureEbayListingTemplates() {
  if (_ebayListingTemplatesReady || !pools['IndCards']) return
  await pools['IndCards'].query(`CREATE TABLE IF NOT EXISTS ebay_card_listing_templates (
    id INT AUTO_INCREMENT PRIMARY KEY,
    owner VARCHAR(25) NOT NULL,
    name VARCHAR(80) NOT NULL,
    title VARCHAR(120) NULL,
    description TEXT NULL,
    category VARCHAR(120) NULL,
    \`condition\` VARCHAR(30) NOT NULL DEFAULT 'NEW',
    shipping_cost DECIMAL(10,2) NOT NULL DEFAULT 0,
    shipping_type VARCHAR(20) NOT NULL DEFAULT 'FLAT_RATE',
    aspects JSON NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uniq_owner_name (owner, name),
    KEY idx_owner (owner)
  )`).catch(() => {})
  _ebayListingTemplatesReady = true
}
// Shape a DB row to the camelCase fields the frontend expects.
function templateRowToApi(r) {
  return {
    id: r.id, name: r.name, title: r.title, description: r.description,
    category: r.category, condition: r.condition,
    shippingCost: r.shipping_cost != null ? Number(r.shipping_cost) : 0,
    shippingType: r.shipping_type, aspects: parseJsonCol(r.aspects, {}),
  }
}

// List the caller's templates
app.get('/api/ebay/listings/templates', async (req, res) => {
  const owner = req.query.owner
  if (!owner) return res.status(400).json({ error: 'owner is required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  try {
    await ensureEbayListingTemplates()
    const [rows] = await pools['IndCards'].query(
      `SELECT * FROM ebay_card_listing_templates WHERE LOWER(owner) = LOWER(?) ORDER BY updated_at DESC`, [owner]
    )
    res.json({ templates: rows.map(templateRowToApi) })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Create or update a template (upsert by owner + name)
app.post('/api/ebay/listings/templates', async (req, res) => {
  const { owner, name, title, description, category, condition, shippingCost, shippingType, aspects } = req.body || {}
  if (!owner) return res.status(400).json({ error: 'owner is required' })
  if (!name || !String(name).trim()) return res.status(400).json({ error: 'name is required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  try {
    await ensureEbayListingTemplates()
    const [result] = await pools['IndCards'].query(
      `INSERT INTO ebay_card_listing_templates
        (owner, name, title, description, category, \`condition\`, shipping_cost, shipping_type, aspects)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
        title = VALUES(title), description = VALUES(description), category = VALUES(category),
        \`condition\` = VALUES(\`condition\`), shipping_cost = VALUES(shipping_cost),
        shipping_type = VALUES(shipping_type), aspects = VALUES(aspects)`,
      [owner, String(name).slice(0, 80), title ? String(title).slice(0, 120) : null, description || null,
       category || null, condition || 'NEW', Number(shippingCost) || 0, shippingType || 'FLAT_RATE',
       aspects != null ? JSON.stringify(aspects) : null]
    )
    res.json({ ok: true, id: result.insertId || null })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Delete a template by name
app.delete('/api/ebay/listings/templates/:name', async (req, res) => {
  const owner = req.query.owner || req.body?.owner
  if (!owner) return res.status(400).json({ error: 'owner is required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  try {
    await ensureEbayListingTemplates()
    const [result] = await pools['IndCards'].query(
      `DELETE FROM ebay_card_listing_templates WHERE LOWER(owner) = LOWER(?) AND name = ?`,
      [owner, req.params.name]
    )
    if (!result.affectedRows) return res.status(404).json({ error: 'Template not found' })
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── eBay Phase 2: Order Management ─────────────────────────────────────────────
import EbayOrderService from './src/services/ebayOrder.js'

app.get('/api/ebay/orders', async (req, res) => {
  try {
    const userId = await resolveEbayUser(req, res)

    if (!userId) return

    const oauth = await getEbayOAuth()

    const service = new EbayOrderService(oauth, userId)
    const result = await service.getOrders(req.query)
    res.json(result)
  } catch (err) {
    sendEbayError(res, err)
  }
})

app.get('/api/ebay/orders/:orderId', async (req, res) => {
  try {
    const userId = await resolveEbayUser(req, res)

    if (!userId) return

    const oauth = await getEbayOAuth()

    const service = new EbayOrderService(oauth, userId)
    const result = await service.getOrder(req.params.orderId)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/ebay/orders/:orderId/status', async (req, res) => {
  try {
    const userId = await resolveEbayUser(req, res)

    if (!userId) return

    const oauth = await getEbayOAuth()

    const service = new EbayOrderService(oauth, userId)
    const result = await service.getOrderStatus(req.params.orderId)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/ebay/orders/:orderId/fulfillment', async (req, res) => {
  try {
    const userId = await resolveEbayUser(req, res)

    if (!userId) return

    const oauth = await getEbayOAuth()

    const service = new EbayOrderService(oauth, userId)
    const result = await service.createShippingFulfillment(req.params.orderId, req.body)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/ebay/orders/:orderId/fulfillments', async (req, res) => {
  try {
    const userId = await resolveEbayUser(req, res)

    if (!userId) return

    const oauth = await getEbayOAuth()

    const service = new EbayOrderService(oauth, userId)
    const result = await service.getShippingFulfillments(req.params.orderId)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/ebay/orders/by-status/:status', async (req, res) => {
  try {
    const userId = await resolveEbayUser(req, res)

    if (!userId) return

    const oauth = await getEbayOAuth()

    const service = new EbayOrderService(oauth, userId)
    const result = await service.getOrdersByStatus(req.params.status, req.query)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/ebay/orders/date-range', async (req, res) => {
  try {
    const userId = await resolveEbayUser(req, res)

    if (!userId) return

    const oauth = await getEbayOAuth()

    const service = new EbayOrderService(oauth, userId)
    const result = await service.getOrdersByDateRange(req.query.startDate, req.query.endDate, req.query)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/ebay/orders/:orderId/summary', async (req, res) => {
  try {
    const userId = await resolveEbayUser(req, res)

    if (!userId) return

    const oauth = await getEbayOAuth()

    const service = new EbayOrderService(oauth, userId)
    const result = await service.getOrderSummary(req.params.orderId)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/ebay/orders/bulk/fulfillment', async (req, res) => {
  try {
    const userId = await resolveEbayUser(req, res)

    if (!userId) return

    const oauth = await getEbayOAuth()

    const service = new EbayOrderService(oauth, userId)
    const result = await service.bulkCreateFulfillments(req.body.fulfillments)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/ebay/orders/stats/:days', async (req, res) => {
  try {
    const userId = await resolveEbayUser(req, res)

    if (!userId) return

    const oauth = await getEbayOAuth()

    const service = new EbayOrderService(oauth, userId)
    const result = await service.getOrderStats(parseInt(req.params.days))
    res.json(result)
  } catch (err) {
    sendEbayError(res, err)
  }
})

// ── eBay Phase 2: Pricing & Promotion Management ────────────────────────────────
import EbayPricingService from './src/services/ebayPricing.js'

// Build an owner-scoped, MySQL-backed pricing service (task #2363). Rules and
// promotions persist in ebay_pricing_rules / ebay_promotions keyed by owner.
function pricingService(req, res) {
  const owner = req.query.owner || req.body?.owner
  if (!owner) { res.status(400).json({ error: 'owner is required' }); return null }
  if (!pools['IndCards']) { res.status(400).json({ error: 'IndCards not configured' }); return null }
  return new EbayPricingService(pools['IndCards'], owner)
}

app.post('/api/ebay/pricing/rules', async (req, res) => {
  try {
    const service = pricingService(req, res); if (!service) return
    const result = await service.createPriceRule(req.body.name, req.body)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/ebay/pricing/rules', async (req, res) => {
  try {
    const service = pricingService(req, res); if (!service) return
    const rules = await service.listPriceRules()
    res.json({ success: true, rules })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/ebay/pricing/rules/:name', async (req, res) => {
  try {
    const service = pricingService(req, res); if (!service) return
    const rule = await service.getPriceRule(req.params.name)
    res.json({ success: true, rule })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.delete('/api/ebay/pricing/rules/:name', async (req, res) => {
  try {
    const service = pricingService(req, res); if (!service) return
    const result = await service.deletePriceRule(req.params.name)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/ebay/pricing/apply-rule', async (req, res) => {
  try {
    const service = pricingService(req, res); if (!service) return
    const newPrice = await service.applyPriceRule(req.body.basePrice, req.body.ruleName)
    res.json({ success: true, basePrice: req.body.basePrice, newPrice })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/ebay/pricing/promotions', async (req, res) => {
  try {
    const service = pricingService(req, res); if (!service) return
    const result = await service.createPromotionTemplate(req.body.name, req.body)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/ebay/pricing/promotions', async (req, res) => {
  try {
    const service = pricingService(req, res); if (!service) return
    const promotions = await service.listPromotionTemplates()
    res.json({ success: true, promotions })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/ebay/pricing/promotions/:name', async (req, res) => {
  try {
    const service = pricingService(req, res); if (!service) return
    const promotion = await service.getPromotionTemplate(req.params.name)
    res.json({ success: true, promotion })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.delete('/api/ebay/pricing/promotions/:name', async (req, res) => {
  try {
    const service = pricingService(req, res); if (!service) return
    const result = await service.deletePromotionTemplate(req.params.name)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/ebay/pricing/calculate-promotional-price', async (req, res) => {
  try {
    const service = pricingService(req, res); if (!service) return
    const price = await service.calculatePromotionalPrice(
      req.body.basePrice,
      req.body.templateName,
      req.body.quantity
    )
    res.json({ success: true, basePrice: req.body.basePrice, promotionalPrice: price })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/ebay/pricing/bulk-update', async (req, res) => {
  try {
    const service = pricingService(req, res); if (!service) return
    const result = await service.bulkUpdatePrices(req.body.updates)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/ebay/pricing/history/:sku', async (req, res) => {
  try {
    const service = pricingService(req, res); if (!service) return
    const history = service.getPriceHistory(req.params.sku, req.query.limit)
    res.json({ success: true, sku: req.params.sku, history })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/ebay/pricing/stats/:sku', async (req, res) => {
  try {
    const service = pricingService(req, res); if (!service) return
    const stats = service.getPriceStatistics(req.params.sku)
    res.json(stats)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/ebay/pricing/track-promotion', async (req, res) => {
  try {
    const service = pricingService(req, res); if (!service) return
    const performance = await service.trackPromotionPerformance(req.body.templateName, req.body.metrics)
    res.json(performance)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Admin eBay Market Data (app-level, 2-legged OAuth) ─────────────────────────
// Not tied to any individual user's eBay account - uses CardSparky's own app
// credentials to query the public marketplace (Browse API: active listings
// only). Restricted to admins since it's platform-wide market research, not
// a per-user feature, and matches how eBay actually grants Marketplace
// Insights (sold-comp) access at the app/developer level, not per user.
app.get('/api/admin/ebay/market-search', async (req, res) => {
  const { owner, q, limit } = req.query
  const account = await getAccountByOwner(owner)
  if (account.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' })
  }
  if (!q) return res.status(400).json({ error: 'q (search query) is required' })

  try {
    const { default: EbayBrowseService } = await import('./src/services/ebayBrowse.js')
    const oauth = await getEbayOAuth()
    const browse = new EbayBrowseService(oauth) // no userId -> app-level token
    const result = await browse.searchItems(q, { limit: parseInt(limit) || 50 })
    res.json({
      ...result,
      note: 'Active-listing data only (asking prices, not sold prices). Sold-comp history requires eBay Marketplace Insights API approval - not yet available.',
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── eBay Advanced Routes (Tasks 884-887) ──────────────────────────────────────
app.use('/api/ebay', ebayAdvancedRoutes)

// ── eBay Tasks 888-895 Routes ─────────────────────────────────────────────────
app.use('/api/ebay', ebayTasks888_895Routes)

// ── Mobile Routes (Task 1317) ──────────────────────────────────────────────────
// Share the IndCards pool so the mobile wishlist writes to the same unified
// card_wishlist table as the web app.
setMobileWishlistPool(pools['IndCards'])
app.use('/api/mobile', mobileRoutes)

// ── Wishlist ───────────────────────────────────────────────────────────────────
// Must be signed in, and the owner is taken from the token — never from the
// client — so a user can only ever read/modify their own wishlist. An admin may
// optionally target another owner via the usual query/body param. (Same guard
// shape as /api/mycards.)
app.use('/api/wishlist', requireAuth, (req, res, next) => { forceOwnerFromToken(req); next() })
app.use('/api/wishlist', createWishlistRouter(pools))

// ── Marketplace (native C2C foundation — project #112) ────────────────────────
// Same owner-from-token guard as wishlist: the acting user's `owner` is forced
// from the auth token, never trusted from the client. Seller profiles, listings,
// browse, cart, and reputation. No payments/shipping (those are gated #110).
app.use('/api/marketplace', requireAuth, (req, res, next) => { forceOwnerFromToken(req); next() })
app.use('/api/marketplace', createMarketplaceRouter(pools))

// ── Community Forum (native — project #117) ───────────────────────────────────
// Owner forced from the token (same guard as wishlist/marketplace). Replaces the
// dormant CommonJS community-forum.js/service the audit flagged. Signed-in only.
app.use('/api/community-forum', requireAuth, (req, res, next) => { forceOwnerFromToken(req); next() })
app.use('/api/community-forum', createCommunityForumRouter(pools))

// Set Catalog Sync (#2739) — admin-only (Research workbench).
app.use('/api/catalog-sync', requireAdmin, createCatalogSyncRouter(pools))
// Set-card Importer (#2740-2742) — admin-only.
app.use('/api/catalog-import', requireAdmin, createCatalogImportRouter(pools))

// ── Catalog card-level price actions (Cards in Set view) — admin-only ─────────
const catalogSportFor = k => SPORT_MAP.find(s => s.key === k || s.label.toLowerCase() === String(k || '').toLowerCase())

// Refresh one catalog card's SCP/PriceCharting prices on demand.
app.post('/api/catalog/refresh-card', requireAdmin, async (req, res) => {
  const sport = catalogSportFor(req.body?.sport)
  const cardId = parseInt(req.body?.cardId, 10)
  if (!sport) return res.status(400).json({ error: 'Unknown sport' })
  if (!cardId) return res.status(400).json({ error: 'cardId required' })
  const pool = pools[sport.db]
  if (!pool) return res.status(400).json({ error: 'DB not configured' })
  const conn = await pool.getConnection()
  try {
    const r = await refreshCatalogCard(conn, sport, cardId)
    if (r.error) return res.status(400).json(r)
    res.json(r)
  } catch (err) {
    res.status(500).json({ error: err.message })
  } finally {
    conn.release()
  }
})

// Look up one catalog card's eBay active-listing stats and persist them to Cards.
app.post('/api/catalog/ebay-card', requireAdmin, async (req, res) => {
  const sport = catalogSportFor(req.body?.sport)
  const cardId = parseInt(req.body?.cardId, 10)
  if (!sport) return res.status(400).json({ error: 'Unknown sport' })
  if (!cardId) return res.status(400).json({ error: 'cardId required' })
  const pool = pools[sport.db]
  if (!pool) return res.status(400).json({ error: 'DB not configured' })
  try {
    const [[card]] = await pool.query(
      `SELECT c.id, c.Number, c.Name, COALESCE(NULLIF(c.Year,''), s.Year, '') AS Year
         FROM Cards c LEFT JOIN \`${sport.table}\` s ON s.id = c.set_id WHERE c.id = ?`, [cardId])
    if (!card) return res.status(404).json({ error: 'Card not found' })

    const query = [card.Year, card.Name, card.Number ? `#${card.Number}` : '', sport.label, 'card']
      .filter(Boolean).join(' ').trim()
    const { default: EbayBrowseService } = await import('./src/services/ebayBrowse.js')
    const oauth = await getEbayOAuth()
    const browse = new EbayBrowseService(oauth)
    const result = await browse.searchItems(query, { limit: 50 })
    const prices = (result.items || [])
      .map(it => parseFloat(it.price?.value || 0)).filter(v => v > 0).sort((a, b) => a - b)
    const count = prices.length
    const avg = count ? Math.round((prices.reduce((a, b) => a + b, 0) / count) * 100) / 100 : null
    const median = count ? prices[Math.floor(count / 2)] : null

    await pool.query(
      `UPDATE Cards SET ebay_avg_price = ?, ebay_median_price = ?, ebay_active_count = ?, ebay_checked_at = NOW() WHERE id = ?`,
      [avg, median, count, cardId])
    res.json({ ok: true, card: { id: cardId, ebay_avg_price: avg, ebay_median_price: median, ebay_active_count: count, ebay_checked_at: new Date().toISOString() }, query, count })
  } catch (err) {
    if (err?.code === 'EBAY_NOT_CONNECTED') return res.status(409).json({ error: err.message, code: err.code, connectUrl: '/api/ebay/oauth/login' })
    res.status(500).json({ error: err.message })
  }
})

// ── Learn Hub progress (server-backed, per-user) ──────────────────────────────
// Per-account learning completion + daily streak, scoped by owner from the token
// (same guard shape as /api/mycards). Backs the Learn Hub progress bar, the
// completion matrix, and cross-device sync. Lives in the Auth DB.
let learnTablesReady = false
// Central Learn Hub progress store lives in the shared tex7275_Auth DB, keyed per
// (owner, site_id, section_key) so sites don't collide on shared keys (#2656).
// This site's id in the Denick registry (CardSparky = 1).
const LEARN_SITE_ID = parseInt(process.env.AFFILIATE_SITE_ID || '1', 10)
async function ensureLearnTables() {
  if (learnTablesReady || !pools['Auth']) return
  // Fresh installs get site_id built in; existing tables gain it via
  // scripts/migrate-learn-progress-siteid.cjs (run once at deploy, before the
  // site backend serves /api/learn). Both paths converge to the same schema.
  await pools['Auth'].query(`CREATE TABLE IF NOT EXISTS learn_progress (
    id INT AUTO_INCREMENT PRIMARY KEY,
    owner VARCHAR(191) NOT NULL,
    site_id INT NOT NULL DEFAULT 1,
    section_key VARCHAR(100) NOT NULL,
    completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uniq_owner_site_section (owner, site_id, section_key),
    INDEX idx_owner (owner)
  ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`).catch(() => {})
  await pools['Auth'].query(`CREATE TABLE IF NOT EXISTS learn_streak (
    owner VARCHAR(191) NOT NULL,
    site_id INT NOT NULL DEFAULT 1,
    last_date DATE NULL,
    count INT NOT NULL DEFAULT 0,
    PRIMARY KEY (owner, site_id)
  ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`).catch(() => {})
  learnTablesReady = true
}

app.use('/api/learn', requireAuth, (req, res, next) => { forceOwnerFromToken(req); next() })

app.get('/api/learn/progress', async (req, res) => {
  const owner = req.query.owner
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  if (!pools['Auth']) return res.json({ completed: [], streak: 0 })
  try {
    await ensureLearnTables()
    const [rows] = await pools['Auth'].query('SELECT section_key FROM learn_progress WHERE owner = ? AND site_id = ?', [owner, LEARN_SITE_ID])
    const [[s]] = await pools['Auth'].query('SELECT last_date, count FROM learn_streak WHERE owner = ? AND site_id = ?', [owner, LEARN_SITE_ID]).catch(() => [[null]])
    let streak = 0
    if (s && s.last_date) {
      const last = new Date(s.last_date).setHours(0, 0, 0, 0)
      const today = new Date().setHours(0, 0, 0, 0)
      const days = Math.round((today - last) / 86400000)
      streak = days <= 1 ? (s.count || 0) : 0
    }
    res.json({ completed: rows.map(r => r.section_key), streak })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// NOTE: /bulk must be declared before /:key so it isn't captured as a key.
app.post('/api/learn/progress/bulk', async (req, res) => {
  const owner = req.body?.owner
  const keys = Array.isArray(req.body?.keys) ? [...new Set(req.body.keys.filter(k => typeof k === 'string'))].slice(0, 200) : []
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  if (!keys.length) return res.json({ ok: true, added: 0 })
  try {
    await ensureLearnTables()
    const values = keys.map(() => '(?, ?, ?)').join(', ')
    const params = keys.flatMap(k => [owner, LEARN_SITE_ID, k.slice(0, 100)])
    await pools['Auth'].query(`INSERT IGNORE INTO learn_progress (owner, site_id, section_key) VALUES ${values}`, params)
    res.json({ ok: true, added: keys.length })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

app.post('/api/learn/progress/:key', async (req, res) => {
  const owner = req.body?.owner
  const key = String(req.params.key || '').slice(0, 100)
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  if (!key) return res.status(400).json({ error: 'key required' })
  try {
    await ensureLearnTables()
    await pools['Auth'].query('INSERT IGNORE INTO learn_progress (owner, site_id, section_key) VALUES (?, ?, ?)', [owner, LEARN_SITE_ID, key])
    res.json({ ok: true })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

app.delete('/api/learn/progress/:key', async (req, res) => {
  const owner = req.query.owner ?? req.body?.owner
  const key = String(req.params.key || '').slice(0, 100)
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  try {
    await ensureLearnTables()
    await pools['Auth'].query('DELETE FROM learn_progress WHERE owner = ? AND site_id = ? AND section_key = ?', [owner, LEARN_SITE_ID, key])
    res.json({ ok: true })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

app.post('/api/learn/streak/touch', async (req, res) => {
  const owner = req.body?.owner
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  if (!pools['Auth']) return res.json({ streak: 0 })
  try {
    await ensureLearnTables()
    const [[s]] = await pools['Auth'].query('SELECT last_date, count FROM learn_streak WHERE owner = ? AND site_id = ?', [owner, LEARN_SITE_ID]).catch(() => [[null]])
    const today = new Date(); today.setHours(0, 0, 0, 0)
    let count = 1
    if (s && s.last_date) {
      const last = new Date(s.last_date); last.setHours(0, 0, 0, 0)
      const days = Math.round((today - last) / 86400000)
      if (days === 0) count = s.count || 1
      else if (days === 1) count = (s.count || 0) + 1
      else count = 1
    }
    const todayStr = today.toISOString().slice(0, 10)
    await pools['Auth'].query(
      'INSERT INTO learn_streak (owner, site_id, last_date, count) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE last_date=VALUES(last_date), count=VALUES(count)',
      [owner, LEARN_SITE_ID, todayStr, count]
    )
    res.json({ streak: count })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// ── Portfolio & Investments ───────────────────────────────────────────────────
// Real, owner-scoped portfolio + P&L computed from CardValue (owner from the
// token, never the client). Replaces the old unmounted routes/services that
// used a fictional portfolio_cards schema. Same IDOR-safe shape as /api/mycards.
const forceOwner = (req, res, next) => { forceOwnerFromToken(req); next() }
// Portfolio & P&L are the Collector-tier features (see TAB_MIN_TIER). Enforce
// the tier server-side (task #2479) — the frontend already hides these tabs
// below Collector, so this only closes the direct-API hole. Admins pass.
app.use('/api/portfolio', requireAuth, forceOwner, requireTierMw('collector'))
app.use('/api/pnl', requireAuth, forceOwner, requireTierMw('collector'))

// ── Tools endpoints (project #116 Phase 4) ───────────────────────────────────
// Owner forced from the auth token (forceOwner). Reads only.
app.use('/api/tools', requireAuth, forceOwner)
const round2 = n => Math.round((Number(n) || 0) * 100) / 100

// Tax Reporting (#2488): realized gains from sold cards by tax year.
// CardValue has Sold, Cost, Profit; sale date is proxied by LastUpdated (the
// app has no explicit sold-date column). Estimate only, not tax advice.
app.get('/api/tools/tax-report', async (req, res) => {
  const owner = req.query.owner
  const year = req.query.year ? parseInt(req.query.year) : null
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  try {
    const where = ['LOWER(Owner) = LOWER(?)', 'Sold = 1']
    const params = [owner]
    if (year) { where.push('YEAR(LastUpdated) = ?'); params.push(year) }
    const [rows] = await pools['IndCards'].query(
      `SELECT ID, Year, Card, Name, Number, GradingCompany, Grade, Cost, UngradedPrice, Profit, LastUpdated
       FROM CardValue WHERE ${where.join(' AND ')} ORDER BY LastUpdated DESC LIMIT 2000`, params)
    let totalCost = 0, totalGain = 0
    const items = rows.map(r => {
      const cost = Number(r.Cost) || 0, gain = Number(r.Profit) || 0
      totalCost += cost; totalGain += gain
      return {
        id: r.ID, soldDate: r.LastUpdated,
        card: [r.Year, r.Card, r.Name, r.Number ? `#${r.Number}` : ''].filter(Boolean).join(' '),
        grade: r.GradingCompany && r.Grade ? `${r.GradingCompany} ${r.Grade}` : 'Raw',
        cost: round2(cost), gain: round2(gain), proceeds: round2(cost + gain),
      }
    })
    const [years] = await pools['IndCards'].query(
      `SELECT DISTINCT YEAR(LastUpdated) AS y FROM CardValue WHERE LOWER(Owner)=LOWER(?) AND Sold=1 AND LastUpdated IS NOT NULL ORDER BY y DESC`, [owner])
    res.json({
      summary: { year: year || 'all', soldCount: items.length, totalCost: round2(totalCost), totalGain: round2(totalGain), estProceeds: round2(totalCost + totalGain) },
      years: years.map(r => r.y).filter(Boolean),
      items,
    })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// Data Export (#2489): the caller's full collection as a CSV or JSON download.
app.get('/api/tools/export', async (req, res) => {
  const owner = req.query.owner
  const format = String(req.query.format || 'csv').toLowerCase()
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  try {
    const [rows] = await pools['IndCards'].query(
      `SELECT ID, Sport, Year, Card, Name, Number, Type, GradingCompany, Grade, Qty, Cost, UngradedPrice, Profit, Sold, RookieCard, SerielNumbered
       FROM CardValue WHERE LOWER(Owner) = LOWER(?) ORDER BY Sport, Card, Name LIMIT 50000`, [owner])
    const stamp = new Date().toISOString().slice(0, 10)
    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json')
      res.setHeader('Content-Disposition', `attachment; filename="cardsparky_collection_${stamp}.json"`)
      return res.send(JSON.stringify(rows, null, 2))
    }
    const cols = rows.length ? Object.keys(rows[0]) : ['ID']
    const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`
    const csv = [cols.join(','), ...rows.map(r => cols.map(c => esc(r[c])).join(','))].join('\n')
    res.setHeader('Content-Type', 'text/csv')
    res.setHeader('Content-Disposition', `attachment; filename="cardsparky_collection_${stamp}.csv"`)
    res.send(csv)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// Deal Finder (#2490): scan the caller's card_wishlist against active eBay
// listings (Browse API, app-level token) and surface listings priced below the
// card's known market value, ranked by discount. Scoped to the wishlist so it
// scans only cards the user follows. Capped to keep eBay calls bounded.
app.get('/api/tools/deal-finder', async (req, res) => {
  const owner = req.query.owner
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  try {
    const [wl] = await pools['IndCards'].query(
      `SELECT ID, Year, Card, Name, Number, target_price, current_price
       FROM card_wishlist WHERE LOWER(Owner) = LOWER(?) ORDER BY updated_at DESC LIMIT 15`, [owner]
    )
    if (!wl.length) return res.json({ deals: [], scanned: 0, hint: 'Add cards to your Wishlist to scan them for deals.' })
    const { default: EbayBrowseService } = await import('./src/services/ebayBrowse.js')
    const oauth = await getEbayOAuth()
    const browse = new EbayBrowseService(oauth)
    const deals = []
    for (const w of wl) {
      const term = [w.Year, w.Card, w.Name, w.Number ? `#${w.Number}` : ''].filter(Boolean).join(' ').trim()
      if (!term) continue
      let lowest = null
      try {
        const r = await browse.searchItems(term, { limit: 10, sort: 'price' })
        for (const it of (r.items || [])) {
          const p = Number(it.price?.value)
          if (p > 0 && (lowest == null || p < lowest.price)) lowest = { price: p, title: it.title, url: it.itemWebUrl }
        }
      } catch { /* skip this card on an eBay error, keep scanning the rest */ }
      const market = Number(w.current_price) || Number(w.target_price) || 0
      if (lowest && market > 0 && lowest.price < market) {
        deals.push({
          wishlistId: w.ID, card: term, listingTitle: lowest.title, url: lowest.url,
          listingPrice: round2(lowest.price), marketPrice: round2(market),
          discountPct: Math.round((1 - lowest.price / market) * 1000) / 10,
        })
      }
    }
    deals.sort((a, b) => b.discountPct - a.discountPct)
    res.json({ deals, scanned: wl.length })
  } catch (err) {
    if (err.code === 'EBAY_NOT_CONNECTED' || err.code === 'EBAY_SELLER_NOT_READY') {
      return res.status(503).json({ error: 'eBay market data is unavailable right now.', code: err.code })
    }
    res.status(500).json({ error: err.message })
  }
})

// Certificate Verification (#2491): PSA has a free public API (needs a token in
// PSA_API_TOKEN; Manual to register). When present we proxy a PSA cert lookup;
// otherwise, and for BGS/SGC/CGC (no open API), we return a deep-link to the
// grader's own verification page. We never claim in-app verification we can't do.
const GRADER_CERT_URL = {
  PSA: cert => `https://www.psacard.com/cert/${encodeURIComponent(cert)}`,
  CGC: cert => `https://www.cgccards.com/certlookup/${encodeURIComponent(cert)}/`,
  BGS: () => 'https://www.beckett.com/grading/card-lookup',
  SGC: () => 'https://gosgc.com/card-lookup',
}
app.get('/api/tools/verify-cert', async (req, res) => {
  const grader = String(req.query.grader || '').toUpperCase()
  const cert = String(req.query.cert || '').trim()
  if (!GRADER_CERT_URL[grader]) return res.status(400).json({ error: 'Unsupported grader. Choose PSA, BGS, SGC, or CGC.' })
  if (!cert) return res.status(400).json({ error: 'Enter a certificate number.' })
  const verifyUrl = GRADER_CERT_URL[grader](cert)
  // PSA public API proxy (only when a token is configured).
  if (grader === 'PSA' && process.env.PSA_API_TOKEN) {
    try {
      const r = await fetch(`https://api.psacard.com/publicapi/cert/GetByCertNumber/${encodeURIComponent(cert)}`, {
        headers: { Authorization: `bearer ${process.env.PSA_API_TOKEN}` },
      })
      if (r.ok) {
        const data = await r.json()
        return res.json({ grader, cert, verifyUrl, verified: data?.PSACert || data || null })
      }
    } catch { /* fall through to deep-link */ }
  }
  res.json({
    grader, cert, verifyUrl, verified: null,
    note: grader === 'PSA'
      ? 'Live PSA lookup is not configured yet — use the official PSA page to verify.'
      : `${grader} has no public verification API — use the official ${grader} page to verify.`,
  })
})

// Release Calendar (#2492): admin-curated table (no free official manufacturer
// API exists). Public read with a sport filter; admin-only write.
let _releaseCalReady = false
async function ensureReleaseCalendar() {
  if (_releaseCalReady || !pools['IndCards']) return
  await pools['IndCards'].query(`CREATE TABLE IF NOT EXISTS release_calendar (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sport VARCHAR(64) NULL,
    product VARCHAR(255) NOT NULL,
    manufacturer VARCHAR(128) NULL,
    release_date DATE NULL,
    notes TEXT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_date (release_date),
    KEY idx_sport (sport)
  )`).catch(() => {})
  _releaseCalReady = true
}
app.get('/api/release-calendar', async (req, res) => {
  if (!pools['IndCards']) return res.json({ releases: [] })
  try {
    await ensureReleaseCalendar()
    const sport = req.query.sport
    const where = []; const params = []
    if (sport && sport !== 'All') { where.push('sport = ?'); params.push(sport) }
    const [rows] = await pools['IndCards'].query(
      `SELECT id, sport, product, manufacturer, release_date, notes FROM release_calendar
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY release_date ASC, product ASC LIMIT 500`, params
    )
    res.json({ releases: rows })
  } catch (err) { res.status(500).json({ error: err.message }) }
})
app.post('/api/release-calendar', requireAdmin, async (req, res) => {
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  const { sport, product, manufacturer, releaseDate, notes } = req.body || {}
  if (!product) return res.status(400).json({ error: 'product is required' })
  try {
    await ensureReleaseCalendar()
    const [r] = await pools['IndCards'].query(
      `INSERT INTO release_calendar (sport, product, manufacturer, release_date, notes) VALUES (?, ?, ?, ?, ?)`,
      [sport || null, product, manufacturer || null, releaseDate || null, notes || null]
    )
    res.json({ ok: true, id: r.insertId })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

app.get('/api/portfolio/dashboard', async (req, res) => {
  const owner = req.query.owner
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  const P = pools['IndCards']
  try {
    const results = await Promise.all([
      // Summary KPIs (value basis = SUM(UngradedPrice), matching the My Cards summary).
      P.query(
        `SELECT COUNT(*) AS totalCards,
                COALESCE(SUM(UngradedPrice), 0) AS totalValue,
                COALESCE(MAX(UngradedPrice), 0) AS \`maxValue\`,
                SUM(CASE WHEN GradingCompany IS NOT NULL AND GradingCompany <> '' THEN 1 ELSE 0 END) AS gradedCards,
                MAX(price_checked_at) AS lastChecked
           FROM CardValue WHERE LOWER(Owner) = LOWER(?)`, [owner]),
      // By sport
      P.query(
        `SELECT COALESCE(NULLIF(Sport,''),'Unknown') AS sport, COUNT(*) AS cards, COALESCE(SUM(UngradedPrice),0) AS value
           FROM CardValue WHERE LOWER(Owner)=LOWER(?) GROUP BY sport ORDER BY value DESC`, [owner]),
      // By card type (Base / Insert / Parallel / Other)
      P.query(
        `SELECT CASE
             WHEN LOWER(Type) LIKE '%parallel%' THEN 'Parallel'
             WHEN LOWER(Type) LIKE '%insert%' THEN 'Insert'
             WHEN Type IS NULL OR Type='' OR LOWER(Type) LIKE '%base%' THEN 'Base'
             ELSE 'Other' END AS type,
           COUNT(*) AS cards, COALESCE(SUM(UngradedPrice),0) AS value
           FROM CardValue WHERE LOWER(Owner)=LOWER(?) GROUP BY type ORDER BY cards DESC`, [owner]),
      // By manufacturer (keyword-derived from the set name, grouped to parent company)
      P.query(
        `SELECT CASE
             WHEN Card LIKE '%Bowman%' THEN 'Bowman (Topps)'
             WHEN Card LIKE '%Topps%' THEN 'Topps'
             WHEN Card LIKE '%Prizm%' OR Card LIKE '%Donruss%' OR Card LIKE '%Optic%' OR Card LIKE '%Select%' OR Card LIKE '%Mosaic%' OR Card LIKE '%Contenders%' OR Card LIKE '%Chronicles%' OR Card LIKE '%Panini%' OR Card LIKE '%Score%' THEN 'Panini'
             WHEN Card LIKE '%Upper Deck%' THEN 'Upper Deck'
             WHEN Card LIKE '%Fleer%' THEN 'Fleer'
             WHEN Card LIKE '%Leaf%' THEN 'Leaf'
             ELSE 'Other' END AS manufacturer,
           COUNT(*) AS cards, COALESCE(SUM(UngradedPrice),0) AS value
           FROM CardValue WHERE LOWER(Owner)=LOWER(?) GROUP BY manufacturer ORDER BY cards DESC`, [owner]),
      // Acquisition timing (when entered), by month, last 12
      P.query(
        `SELECT DATE_FORMAT(created_at,'%Y-%m') AS period, COUNT(*) AS cards, COALESCE(SUM(Cost),0) AS cost
           FROM CardValue WHERE LOWER(Owner)=LOWER(?) AND created_at IS NOT NULL
          GROUP BY period ORDER BY period DESC LIMIT 12`, [owner]),
    ])
    const r = results[0][0][0]
    const totalCards = Number(r?.totalCards ?? 0)
    const liveValue = Number(r?.totalValue ?? 0)
    const gradedCards = Number(r?.gradedCards ?? 0)
    // #2749 — prefer the nightly catalog-resolved value cache when present (it
    // reflects linked cards' catalog prices); fall back to the live local sum.
    let totalValue = liveValue, valueSource = 'local', valueAsOf = null
    try {
      const [[cache]] = await P.query('SELECT total_value, computed_at FROM portfolio_value_cache WHERE LOWER(owner) = LOWER(?)', [owner])
      if (cache && cache.total_value != null) { totalValue = Number(cache.total_value); valueSource = 'catalog'; valueAsOf = cache.computed_at }
    } catch { /* cache optional */ }
    res.json({
      totalCards,
      totalValue,
      valueSource, valueAsOf, liveValue,
      avgValue: totalCards ? totalValue / totalCards : 0,
      maxValue: Number(r?.maxValue ?? 0),
      gradedCards,
      rawCards: totalCards - gradedCards,
      bySport: results[1][0].map(x => ({ sport: x.sport, cards: Number(x.cards), value: Number(x.value) })),
      byType: results[2][0].map(x => ({ type: x.type, cards: Number(x.cards), value: Number(x.value) })),
      byManufacturer: results[3][0].map(x => ({ manufacturer: x.manufacturer, cards: Number(x.cards), value: Number(x.value) })),
      byAcquisition: results[4][0].map(x => ({ period: x.period, cards: Number(x.cards), cost: Number(x.cost) })).reverse(),
      // Trust signal (#2717): price freshness + source for the value displays.
      freshness: { last_checked: r?.lastChecked || null, source: 'SportsCardsPro / PriceCharting' },
    })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// #2751 — card-level set completion. Uses the catalog link (catalog_card_id)
// to count DISTINCT owned catalog cards vs the catalog set size, per set the
// owner has linked cards in. True card-level (duplicates don't inflate), unlike
// the set-name registry above. Cross-schema (CardValue in IndCards, Cards in
// each sport DB); best-effort per sport.
async function computeSetCompletion(owner) {
  const [owned] = await pools['IndCards'].query(
    `SELECT Sport, set_id, COUNT(DISTINCT catalog_card_id) AS owned
       FROM CardValue WHERE LOWER(Owner)=LOWER(?) AND catalog_card_id IS NOT NULL AND set_id IS NOT NULL
      GROUP BY Sport, set_id`, [owner]
  )
  if (!owned.length) return []
  const SPORT_DB = buildSportDb()
  const bySport = {}
  for (const r of owned) {
    const key = String(r.Sport || '').toLowerCase()
    if (SPORT_DB[key]) (bySport[key] ||= []).push(r)
  }
  const out = []
  await Promise.all(Object.entries(bySport).map(async ([key, rows]) => {
    const { db, table } = SPORT_DB[key]
    if (!pools[db]) return
    const ids = rows.map(r => r.set_id)
    try {
      const [sizes] = await pools[db].query(
        `SELECT c.set_id, COUNT(*) AS catalogSize, s.SetName, s.Year, s.TotalCards
           FROM Cards c JOIN \`${table}\` s ON s.id = c.set_id
          WHERE c.set_id IN (${ids.map(() => '?').join(',')}) GROUP BY c.set_id`, ids
      )
      const szById = {}
      for (const s of sizes) szById[s.set_id] = s
      for (const r of rows) {
        const s = szById[r.set_id]
        if (!s) continue // set not catalogued (no Cards) — skip
        const catalogSize = Number(s.catalogSize || 0)
        const ownedN = Number(r.owned || 0)
        out.push({
          sport: r.Sport, set_id: r.set_id, setName: s.SetName, year: s.Year,
          owned: ownedN, catalogSize, totalCards: s.TotalCards != null ? Number(s.TotalCards) : null,
          missing: Math.max(0, catalogSize - ownedN),
          pct: catalogSize ? Math.min(100, Math.round((ownedN / catalogSize) * 1000) / 10) : null,
        })
      }
    } catch { /* no Cards table for this sport yet */ }
  }))
  out.sort((a, b) => (b.pct ?? -1) - (a.pct ?? -1) || b.owned - a.owned)
  return out
}

app.get('/api/portfolio/set-completion', async (req, res) => {
  const owner = req.auth?.owner || req.query.owner
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  try { res.json(await computeSetCompletion(owner)) }
  catch (err) { res.status(500).json({ error: err.message }) }
})

// #2753 — "closest to finishing": catalogued sets the owner is nearest to
// completing (missing between 1 and `within`), to guide what to chase next.
app.get('/api/portfolio/closest-to-finishing', async (req, res) => {
  const owner = req.auth?.owner || req.query.owner
  const within = Math.min(Math.max(parseInt(req.query.within) || 10, 1), 50)
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  try {
    const all = await computeSetCompletion(owner)
    const close = all.filter(s => s.missing >= 1 && s.missing <= within).sort((a, b) => a.missing - b.missing || (b.pct ?? 0) - (a.pct ?? 0))
    res.json(close)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// #2752 — the catalog cards in a set the owner does NOT own (want list).
app.get('/api/portfolio/set-missing', async (req, res) => {
  const owner = req.auth?.owner || req.query.owner
  const sport = String(req.query.sport || '').trim()
  const setId = parseInt(req.query.setId, 10)
  if (!owner || !sport || !Number.isInteger(setId)) return res.status(400).json({ error: 'owner, sport, setId required' })
  const entry = buildSportDb()[sport.toLowerCase()]
  if (!entry || !pools[entry.db]) return res.json([])
  try {
    const [ownedRows] = await pools['IndCards'].query(
      `SELECT DISTINCT catalog_card_id FROM CardValue WHERE LOWER(Owner)=LOWER(?) AND set_id=? AND catalog_card_id IS NOT NULL`, [owner, setId]
    )
    const ownedIds = new Set(ownedRows.map(r => r.catalog_card_id))
    const [cards] = await pools[entry.db].query(
      `SELECT c.id AS catalog_card_id, c.Number, c.Name, c.Variation, c.CardType, c.loose_price, c.sportscardspro_id, c.pricecharting_id,
              COALESCE(NULLIF(c.SetName,''), s.SetName, '') AS SetName, COALESCE(NULLIF(c.Year,''), s.Year, '') AS Year
         FROM Cards c LEFT JOIN \`${entry.table}\` s ON s.id = c.set_id
        WHERE c.set_id = ? ORDER BY CAST(c.Number AS SIGNED), c.Number`, [setId]
    )
    const missing = cards.filter(c => !ownedIds.has(c.catalog_card_id))
    res.json({ sport, setId, owned: ownedIds.size, catalogSize: cards.length, missing })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// Set Registry: the sets the owner is actually collecting, derived from their
// CardValue rows. Real owned counts, value, graded count, and GPA (average
// numeric grade). Set-size/completion-% is omitted rather than fabricated —
// a reliable per-sport set-size match is a later enhancement.
app.get('/api/portfolio/registry', async (req, res) => {
  const owner = req.query.owner
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  try {
    const [rows] = await pools['IndCards'].query(
      `SELECT Sport AS sport, Year AS year, Card AS setName,
              COUNT(*) AS owned,
              COALESCE(SUM(UngradedPrice), 0) AS value,
              SUM(CASE WHEN GradingCompany IS NOT NULL AND GradingCompany <> '' THEN 1 ELSE 0 END) AS graded,
              AVG(CASE WHEN Grade REGEXP '^[0-9]' THEN CAST(Grade AS DECIMAL(4,1)) END) AS avgGrade
         FROM CardValue
        WHERE LOWER(Owner) = LOWER(?) AND Card IS NOT NULL AND Card <> ''
        GROUP BY Sport, Year, Card
        ORDER BY owned DESC, value DESC
        LIMIT 100`,
      [owner]
    )
    const out = (rows || []).map(r => ({
      sport: r.sport,
      year: r.year,
      setName: r.setName,
      owned: Number(r.owned ?? 0),
      value: Number(r.value ?? 0),
      graded: Number(r.graded ?? 0),
      avgGrade: r.avgGrade == null ? null : Number(r.avgGrade),
      setSize: null,
      completionPct: null,
    }))

    // Enrich with real set sizes from the per-sport research catalogs. CardValue.Card
    // matches <Sport>Sets.SetName exactly (e.g. "1955 Bowman"), so this is a clean join.
    // One query per sport; table name comes from the trusted sports allow-list.
    const SPORT_DB = buildSportDb()
    const bySport = {}
    for (const r of out) {
      const key = String(r.sport || '').toLowerCase()
      if (!SPORT_DB[key] || !r.setName) continue
      ;(bySport[key] ||= new Set()).add(r.setName)
    }
    const sizeByKey = {}
    await Promise.all(Object.entries(bySport).map(async ([key, names]) => {
      const { db, table } = SPORT_DB[key]
      if (!pools[db] || names.size === 0) return
      try {
        const [sets] = await pools[db].query(
          'SELECT SetName, TotalCards FROM `' + table + '` WHERE SetName IN (?)', [[...names]]
        )
        for (const s of sets) sizeByKey[`${key}||${String(s.SetName).toLowerCase()}`] = Number(s.TotalCards)
      } catch { /* sport table missing/odd shape — skip gracefully */ }
    }))
    for (const r of out) {
      const size = sizeByKey[`${String(r.sport || '').toLowerCase()}||${String(r.setName || '').toLowerCase()}`]
      r.setSize = size != null && size > 0 ? size : null
      r.completionPct = r.setSize ? Math.min(100, Math.round((r.owned / r.setSize) * 1000) / 10) : null
    }
    res.json(out)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// Market Indexes: per-sport price movement from recorded price history
// (platform-wide). Uses a recent window vs an older window as an honest proxy
// index; change is null when there isn't enough history to compute it.
app.get('/api/portfolio/indexes', async (req, res) => {
  if (!pools['IndCards']) return res.json([])
  try {
    const [rows] = await pools['IndCards'].query(
      `SELECT cv.Sport AS sport,
              COUNT(DISTINCT h.card_id) AS cards,
              AVG(CASE WHEN h.recorded_at >= NOW() - INTERVAL 7 DAY THEN h.ungraded_price END) AS recentAvg,
              AVG(CASE WHEN h.recorded_at <  NOW() - INTERVAL 23 DAY THEN h.ungraded_price END) AS olderAvg
         FROM card_price_history h JOIN CardValue cv ON cv.ID = h.card_id
        WHERE cv.Sport IS NOT NULL AND cv.Sport <> ''
        GROUP BY cv.Sport
        HAVING cards > 0
        ORDER BY cards DESC`
    )
    res.json((rows || []).map(r => {
      const recent = r.recentAvg == null ? null : Number(r.recentAvg)
      const older = r.olderAvg == null ? null : Number(r.olderAvg)
      const changePct = (recent != null && older != null && older > 0) ? ((recent - older) / older) * 100 : null
      const cards = Number(r.cards)
      // Flag thin samples so the UI can mark an index as not-yet-reliable
      // rather than presenting a 1-2 card average as a real "index".
      return { sport: r.sport, cards, level: recent, changePct, lowSample: cards < 5 }
    }))
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// Portfolio Benchmarking: your price movement vs the whole platform, over the
// same windows. Honest null when history is insufficient.
app.get('/api/portfolio/benchmark', async (req, res) => {
  const owner = req.query.owner
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  const windowChange = async (ownerFilter) => {
    const [[r]] = await pools['IndCards'].query(
      `SELECT AVG(CASE WHEN h.recorded_at >= NOW() - INTERVAL 7 DAY THEN h.ungraded_price END) AS recentAvg,
              AVG(CASE WHEN h.recorded_at <  NOW() - INTERVAL 23 DAY THEN h.ungraded_price END) AS olderAvg,
              COUNT(DISTINCT h.card_id) AS cards
         FROM card_price_history h JOIN CardValue cv ON cv.ID = h.card_id
        ${ownerFilter ? 'WHERE LOWER(cv.Owner) = LOWER(?)' : ''}`,
      ownerFilter ? [owner] : []
    )
    const recent = r?.recentAvg == null ? null : Number(r.recentAvg)
    const older = r?.olderAvg == null ? null : Number(r.olderAvg)
    const pct = (recent != null && older != null && older > 0) ? ((recent - older) / older) * 100 : null
    return { pct, cards: Number(r?.cards ?? 0) }
  }
  // Per-sport window change (owner-filtered or platform) for the by-sport comparison.
  const bySportChange = async (ownerFilter) => {
    const [rows] = await pools['IndCards'].query(
      `SELECT cv.Sport AS sport,
              AVG(CASE WHEN h.recorded_at >= NOW() - INTERVAL 7 DAY THEN h.ungraded_price END) AS recentAvg,
              AVG(CASE WHEN h.recorded_at <  NOW() - INTERVAL 23 DAY THEN h.ungraded_price END) AS olderAvg
         FROM card_price_history h JOIN CardValue cv ON cv.ID = h.card_id
        WHERE cv.Sport IS NOT NULL AND cv.Sport <> '' ${ownerFilter ? 'AND LOWER(cv.Owner) = LOWER(?)' : ''}
        GROUP BY cv.Sport`,
      ownerFilter ? [owner] : []
    )
    const map = {}
    for (const r of rows) {
      const recent = r.recentAvg == null ? null : Number(r.recentAvg)
      const older = r.olderAvg == null ? null : Number(r.olderAvg)
      map[r.sport] = (recent != null && older != null && older > 0) ? ((recent - older) / older) * 100 : null
    }
    return map
  }
  try {
    const [you, market, youSport, marketSport, covRows, concRows] = await Promise.all([
      windowChange(true),
      windowChange(false),
      bySportChange(true),
      bySportChange(false),
      // 2327: PriceCharting coverage — how much of the portfolio is priced from a mapped source.
      pools['IndCards'].query(
        `SELECT COUNT(*) AS total, COALESCE(SUM(UngradedPrice),0) AS totalValue,
                SUM(CASE WHEN (sportscardspro_id IS NOT NULL AND sportscardspro_id<>'') OR (pricecharting_id IS NOT NULL AND pricecharting_id<>'') THEN 1 ELSE 0 END) AS mappedCards,
                COALESCE(SUM(CASE WHEN (sportscardspro_id IS NOT NULL AND sportscardspro_id<>'') OR (pricecharting_id IS NOT NULL AND pricecharting_id<>'') THEN UngradedPrice ELSE 0 END),0) AS mappedValue
           FROM CardValue WHERE LOWER(Owner)=LOWER(?)`, [owner]),
      // 2325: concentration — top sport share of portfolio value.
      pools['IndCards'].query(
        `SELECT Sport AS sport, COALESCE(SUM(UngradedPrice),0) AS value
           FROM CardValue WHERE LOWER(Owner)=LOWER(?) AND Sport<>'' GROUP BY Sport ORDER BY value DESC`, [owner]),
    ])

    const cov = covRows[0][0] || {}
    const totalValue = Number(cov.totalValue ?? 0)
    const mappedValue = Number(cov.mappedValue ?? 0)
    const conc = concRows[0] || []
    const topSportValue = conc.length ? Number(conc[0].value) : 0

    // 2326: per-sport owner vs market change (only sports the owner holds history for).
    const bySport = Object.keys(youSport).map(sport => ({
      sport,
      yourChangePct: youSport[sport],
      marketChangePct: marketSport[sport] ?? null,
    })).filter(s => s.yourChangePct != null)

    res.json({
      yourChangePct: you.pct,
      marketChangePct: market.pct,
      cardsWithHistory: you.cards,
      outperformancePct: (you.pct != null && market.pct != null) ? you.pct - market.pct : null,
      coverage: {
        totalCards: Number(cov.total ?? 0),
        mappedCards: Number(cov.mappedCards ?? 0),
        totalValue,
        mappedValue,
        mappedValuePct: totalValue > 0 ? (mappedValue / totalValue) * 100 : null,
      },
      concentration: {
        topSport: conc.length ? conc[0].sport : null,
        topSportValuePct: totalValue > 0 && conc.length ? (topSportValue / totalValue) * 100 : null,
        sportsHeld: conc.length,
      },
      bySport,
    })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// Predictive Pricing: honest short-horizon linear projection from each owned,
// price-mapped card's recorded history (needs >= 3 points). Confidence = R².
app.get('/api/portfolio/predictions', async (req, res) => {
  const owner = req.query.owner
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  try {
    const [rows] = await pools['IndCards'].query(
      `SELECT h.card_id AS cardId, h.ungraded_price AS price, UNIX_TIMESTAMP(h.recorded_at) AS t,
              cv.Name AS name, cv.Card AS setName, cv.Year AS year
         FROM card_price_history h JOIN CardValue cv ON cv.ID = h.card_id
        WHERE LOWER(cv.Owner) = LOWER(?)
          AND ((cv.sportscardspro_id IS NOT NULL AND cv.sportscardspro_id <> '')
            OR (cv.pricecharting_id IS NOT NULL AND cv.pricecharting_id <> ''))
        ORDER BY h.card_id, h.recorded_at ASC`,
      [owner]
    )
    const byCard = new Map()
    for (const r of rows) {
      if (!byCard.has(r.cardId)) byCard.set(r.cardId, { name: r.name, setName: r.setName, year: r.year, pts: [] })
      byCard.get(r.cardId).pts.push({ t: Number(r.t), p: Number(r.price) })
    }
    const out = []
    for (const [cardId, c] of byCard) {
      if (c.pts.length < 3) continue
      const t0 = c.pts[0].t
      const xs = c.pts.map(pt => (pt.t - t0) / 86400)
      const ys = c.pts.map(pt => pt.p)
      const n = xs.length
      const sx = xs.reduce((a, b) => a + b, 0), sy = ys.reduce((a, b) => a + b, 0)
      const sxx = xs.reduce((a, b) => a + b * b, 0), sxy = xs.reduce((a, b, i) => a + b * ys[i], 0)
      const denom = n * sxx - sx * sx
      if (denom === 0) continue
      const slope = (n * sxy - sx * sy) / denom
      const intercept = (sy - slope * sx) / n
      const lastX = xs[n - 1], current = ys[n - 1]
      const projected = Math.max(0, intercept + slope * (lastX + 30))
      const meanY = sy / n
      let ssRes = 0, ssTot = 0
      for (let i = 0; i < n; i++) { const yhat = intercept + slope * xs[i]; ssRes += (ys[i] - yhat) ** 2; ssTot += (ys[i] - meanY) ** 2 }
      const r2 = ssTot === 0 ? 0 : Math.max(0, 1 - ssRes / ssTot)
      // Scenario range from the residual spread (std error of the fit).
      const resStd = n > 2 ? Math.sqrt(ssRes / (n - 2)) : 0
      const low = Math.max(0, projected - resStd)
      const high = projected + resStd
      out.push({ cardId, name: c.name, setName: c.setName, year: c.year, current, projected, low, high, points: n, confidence: Math.min(95, Math.round(r2 * 100)) })
    }
    out.sort((a, b) => Math.abs(b.projected - b.current) - Math.abs(a.projected - a.current))
    res.json(out.slice(0, 12))
  } catch (err) { res.status(500).json({ error: err.message }) }
})

app.get('/api/pnl/dashboard', async (req, res) => {
  const owner = req.query.owner
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  try {
    const [[held]] = await pools['IndCards'].query(
      `SELECT COALESCE(SUM(Cost), 0) AS invested, COALESCE(SUM(UngradedPrice), 0) AS value
         FROM CardValue WHERE LOWER(Owner) = LOWER(?) AND (Sold IS NULL OR Sold = 0)`,
      [owner]
    )
    const [[sold]] = await pools['IndCards'].query(
      `SELECT COALESCE(SUM(Profit), 0) AS realized FROM CardValue WHERE LOWER(Owner) = LOWER(?) AND Sold = 1`,
      [owner]
    )
    const invested = Number(held?.invested ?? 0)
    const currentValue = Number(held?.value ?? 0)
    const unrealizedGains = currentValue - invested
    const realizedGains = Number(sold?.realized ?? 0)
    const totalGain = unrealizedGains + realizedGains
    res.json({
      totalInvested: invested,
      currentValue,
      unrealizedGains,
      realizedGains,
      totalGain,
      gainPercent: invested > 0 ? (totalGain / invested) * 100 : 0,
    })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// P&L by period: holdings grouped by acquisition period (created_at) with
// invested, current value, and unrealized P&L. granularity = week|month|year.
// The year view doubles as the year-over-year comparison.
app.get('/api/pnl/by-period', async (req, res) => {
  const owner = req.query.owner
  if (!owner) return res.status(400).json({ error: 'Owner required' })
  if (!pools['IndCards']) return res.status(400).json({ error: 'IndCards not configured' })
  const g = ['week', 'month', 'year'].includes(req.query.granularity) ? req.query.granularity : 'month'
  const fmt = g === 'week' ? '%x-W%v' : g === 'year' ? '%Y' : '%Y-%m'
  try {
    const [rows] = await pools['IndCards'].query(
      `SELECT DATE_FORMAT(created_at, ?) AS period,
              COUNT(*) AS cards,
              COALESCE(SUM(Cost), 0) AS invested,
              COALESCE(SUM(UngradedPrice), 0) AS currentValue
         FROM CardValue
        WHERE LOWER(Owner) = LOWER(?) AND created_at IS NOT NULL AND (Sold IS NULL OR Sold = 0)
        GROUP BY period ORDER BY period DESC LIMIT 24`,
      [fmt, owner]
    )
    const out = rows.map(r => {
      const invested = Number(r.invested), currentValue = Number(r.currentValue)
      return {
        period: r.period,
        cards: Number(r.cards),
        invested,
        currentValue,
        unrealizedPL: currentValue - invested,
      }
    }).reverse()
    res.json({ granularity: g, rows: out })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// ── Health Check ──────────────────────────────────────────────────────────────
app.get('/api/health', async (req, res) => {
  try {
    res.json({ status: 'ok', databases: Object.keys(pools) })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

const PORT = process.env.PORT || 3002
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
  console.log('Loaded databases:', Object.keys(pools))
  console.log('Host:', process.env.DB_HOST)
  console.log('User:', process.env.DB_USER)
})
