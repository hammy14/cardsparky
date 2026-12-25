/**
 * CardSparky Community Forum (native) — project #117.
 *
 * Replaces the dormant CommonJS routes/community-forum.js + class service, which
 * the backend audit flagged (unauthenticated, client-supplied userId/IDOR, class
 * service with req.app.locals.dbConfig, "do not mount as-is"). This is the clean
 * ESM rewrite: owner-scoped (owner forced from the auth token by the mount
 * middleware, like wishlist/marketplace), idempotent tables, validated + rate-
 * limited + profanity-filtered writes (#2496), flag/moderation tooling (#2497),
 * and activity-derived reputation (#2498). Tables live in tex7275_IndCards.
 */

import express from 'express'

let _ready = false
async function ensureTables(pool) {
  if (_ready || !pool) return
  await pool.query(`CREATE TABLE IF NOT EXISTS forum_categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(80) NOT NULL,
    description VARCHAR(255) NULL,
    icon VARCHAR(16) NULL,
    sort_order INT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uniq_name (name)
  ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`).catch(() => {})
  await pool.query(`CREATE TABLE IF NOT EXISTS forum_threads (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category_id INT NOT NULL,
    owner VARCHAR(25) NOT NULL,
    title VARCHAR(160) NOT NULL,
    body TEXT NOT NULL,
    is_pinned TINYINT(1) NOT NULL DEFAULT 0,
    is_locked TINYINT(1) NOT NULL DEFAULT 0,
    post_count INT NOT NULL DEFAULT 0,
    like_count INT NOT NULL DEFAULT 0,
    status VARCHAR(16) NOT NULL DEFAULT 'active',
    last_post_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY idx_cat (category_id), KEY idx_owner (owner), KEY idx_status (status)
  ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`).catch(() => {})
  await pool.query(`CREATE TABLE IF NOT EXISTS forum_posts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    thread_id INT NOT NULL,
    owner VARCHAR(25) NOT NULL,
    body TEXT NOT NULL,
    like_count INT NOT NULL DEFAULT 0,
    status VARCHAR(16) NOT NULL DEFAULT 'active',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_thread (thread_id), KEY idx_owner (owner), KEY idx_status (status)
  ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`).catch(() => {})
  await pool.query(`CREATE TABLE IF NOT EXISTS forum_likes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    target_type VARCHAR(8) NOT NULL,
    target_id INT NOT NULL,
    owner VARCHAR(25) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uniq_like (target_type, target_id, owner)
  ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`).catch(() => {})
  await pool.query(`CREATE TABLE IF NOT EXISTS forum_flags (
    id INT AUTO_INCREMENT PRIMARY KEY,
    target_type VARCHAR(8) NOT NULL,
    target_id INT NOT NULL,
    reporter_owner VARCHAR(25) NOT NULL,
    reason VARCHAR(255) NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'open',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_status (status), KEY idx_target (target_type, target_id)
  ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`).catch(() => {})
  // Seed a starter set of categories once.
  const [[{ n }]] = await pool.query('SELECT COUNT(*) AS n FROM forum_categories')
  if (Number(n) === 0) {
    await pool.query(
      `INSERT INTO forum_categories (name, description, icon, sort_order) VALUES ?`,
      [[
        ['General Discussion', 'Talk about anything hobby-related', '💬', 1],
        ['Buying & Selling', 'Deals, pickups, and marketplace talk', '🛒', 2],
        ['Grading', 'PSA, BGS, SGC, and grading questions', '🔬', 3],
        ['Collections & Show-Offs', 'Share your cards and collections', '🃏', 4],
        ['Site Feedback', 'Suggestions and bug reports for CardSparky', '🛠', 5],
      ]]
    ).catch(() => {})
  }
  _ready = true
}

const vStr = (v, max) => (v == null ? '' : String(v).trim().slice(0, max))
const vInt = v => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : null }

// Lightweight profanity/spam filter (#2496). Not exhaustive — a first line of
// defense; moderation (#2497) is the backstop.
const BANNED = ['fuck', 'shit', 'bitch', 'cunt', 'nigger', 'faggot', 'asshole', 'dick', 'whore']
const BANNED_RE = new RegExp(`\\b(${BANNED.join('|')})\\b`, 'i')
const LINK_RE = /https?:\/\/\S+/gi
function contentProblem(text) {
  if (BANNED_RE.test(text)) return 'Please keep it civil — your post contains language that is not allowed.'
  const links = text.match(LINK_RE) || []
  if (links.length > 3) return 'Too many links — please limit links to keep posts spam-free.'
  return null
}

// In-memory per-owner+action rate limiter (#2496). Resets on restart; adequate
// for abuse throttling at this scale.
const rl = new Map()
function rateLimited(owner, action, maxPerWindow, windowMs) {
  const key = `${owner}:${action}`
  const now = Date.now()
  const hits = (rl.get(key) || []).filter(t => now - t < windowMs)
  if (hits.length >= maxPerWindow) return true
  hits.push(now)
  rl.set(key, hits)
  return false
}

export function createCommunityForumRouter(pools) {
  const router = express.Router()
  const pool = () => pools['IndCards']
  const ready = () => ensureTables(pool())
  const needOwner = (req, res) => {
    const owner = req.query.owner || req.body?.owner
    if (!owner) { res.status(400).json({ error: 'Sign in to use the forum' }); return null }
    return owner
  }
  const isAdmin = req => req.auth?.role === 'admin'
  const maskOwner = o => { if (!o) return null; const s = String(o); return s.length <= 2 ? s[0] + '*' : s.slice(0, 2) + '*'.repeat(Math.max(1, s.length - 2)) }

  // ── Categories ─────────────────────────────────────────────────────────────
  router.get('/categories', async (req, res) => {
    try {
      await ready()
      const [rows] = await pool().query(
        `SELECT c.id, c.name, c.description, c.icon, c.sort_order,
                (SELECT COUNT(*) FROM forum_threads t WHERE t.category_id = c.id AND t.status='active') AS thread_count
         FROM forum_categories c ORDER BY c.sort_order, c.id`
      )
      res.json({ categories: rows })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  // ── Threads ────────────────────────────────────────────────────────────────
  router.get('/categories/:categoryId/threads', async (req, res) => {
    try {
      await ready()
      const sort = req.query.sort === 'top' ? 'like_count DESC' : 'is_pinned DESC, last_post_at DESC'
      const limit = Math.min(vInt(req.query.limit) || 25, 50)
      const offset = Math.max(vInt(req.query.offset) || 0, 0)
      const [rows] = await pool().query(
        `SELECT id, category_id, owner, title, is_pinned, is_locked, post_count, like_count, last_post_at, created_at
         FROM forum_threads WHERE category_id = ? AND status='active'
         ORDER BY ${sort} LIMIT ? OFFSET ?`, [req.params.categoryId, limit, offset]
      )
      res.json({ threads: rows.map(t => ({ ...t, author: maskOwner(t.owner) })) })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  router.post('/threads', async (req, res) => {
    const owner = needOwner(req, res); if (!owner) return
    const categoryId = vInt(req.body?.categoryId)
    const title = vStr(req.body?.title, 160)
    const body = vStr(req.body?.body, 8000)
    if (!categoryId) return res.status(400).json({ error: 'A category is required' })
    if (title.length < 3) return res.status(400).json({ error: 'Title must be at least 3 characters' })
    if (body.length < 2) return res.status(400).json({ error: 'Post body is required' })
    const bad = contentProblem(`${title} ${body}`)
    if (bad) return res.status(400).json({ error: bad })
    if (rateLimited(owner, 'thread', 5, 10 * 60 * 1000)) return res.status(429).json({ error: 'You are posting too fast. Try again in a few minutes.' })
    try {
      await ready()
      const [[cat]] = await pool().query('SELECT id FROM forum_categories WHERE id = ? LIMIT 1', [categoryId])
      if (!cat) return res.status(404).json({ error: 'Category not found' })
      const [r] = await pool().query(
        `INSERT INTO forum_threads (category_id, owner, title, body) VALUES (?, ?, ?, ?)`,
        [categoryId, owner, title, body]
      )
      res.status(201).json({ ok: true, id: r.insertId })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  router.get('/threads/:threadId', async (req, res) => {
    try {
      await ready()
      const [[t]] = await pool().query(
        `SELECT * FROM forum_threads WHERE id = ? AND status='active' LIMIT 1`, [req.params.threadId]
      )
      if (!t) return res.status(404).json({ error: 'Thread not found' })
      res.json({ thread: { ...t, author: maskOwner(t.owner) } })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  router.get('/threads/:threadId/posts', async (req, res) => {
    try {
      await ready()
      const limit = Math.min(vInt(req.query.limit) || 50, 100)
      const offset = Math.max(vInt(req.query.offset) || 0, 0)
      const [rows] = await pool().query(
        `SELECT id, thread_id, owner, body, like_count, created_at FROM forum_posts
         WHERE thread_id = ? AND status='active' ORDER BY created_at ASC LIMIT ? OFFSET ?`,
        [req.params.threadId, limit, offset]
      )
      res.json({ posts: rows.map(p => ({ ...p, author: maskOwner(p.owner) })) })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  // ── Posts (replies) ──────────────────────────────────────────────────────── 
  router.post('/posts', async (req, res) => {
    const owner = needOwner(req, res); if (!owner) return
    const threadId = vInt(req.body?.threadId)
    const body = vStr(req.body?.body, 8000)
    if (!threadId) return res.status(400).json({ error: 'threadId is required' })
    if (body.length < 2) return res.status(400).json({ error: 'Reply body is required' })
    const bad = contentProblem(body)
    if (bad) return res.status(400).json({ error: bad })
    if (rateLimited(owner, 'post', 15, 10 * 60 * 1000)) return res.status(429).json({ error: 'You are posting too fast. Try again shortly.' })
    try {
      await ready()
      const [[t]] = await pool().query(`SELECT id, is_locked, status FROM forum_threads WHERE id = ? LIMIT 1`, [threadId])
      if (!t || t.status !== 'active') return res.status(404).json({ error: 'Thread not found' })
      if (t.is_locked) return res.status(403).json({ error: 'This thread is locked' })
      const [r] = await pool().query(`INSERT INTO forum_posts (thread_id, owner, body) VALUES (?, ?, ?)`, [threadId, owner, body])
      await pool().query(`UPDATE forum_threads SET post_count = post_count + 1, last_post_at = CURRENT_TIMESTAMP WHERE id = ?`, [threadId])
      res.status(201).json({ ok: true, id: r.insertId })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  // ── Likes (toggle) ───────────────────────────────────────────────────────── 
  router.post('/like', async (req, res) => {
    const owner = needOwner(req, res); if (!owner) return
    const targetType = req.body?.targetType === 'post' ? 'post' : 'thread'
    const targetId = vInt(req.body?.targetId)
    if (!targetId) return res.status(400).json({ error: 'targetId is required' })
    const table = targetType === 'post' ? 'forum_posts' : 'forum_threads'
    try {
      await ready()
      const [existing] = await pool().query(
        `SELECT id FROM forum_likes WHERE target_type = ? AND target_id = ? AND LOWER(owner) = LOWER(?) LIMIT 1`,
        [targetType, targetId, owner]
      )
      let liked
      if (existing.length) {
        await pool().query(`DELETE FROM forum_likes WHERE id = ?`, [existing[0].id])
        await pool().query(`UPDATE ${table} SET like_count = GREATEST(like_count - 1, 0) WHERE id = ?`, [targetId])
        liked = false
      } else {
        await pool().query(`INSERT INTO forum_likes (target_type, target_id, owner) VALUES (?, ?, ?)`, [targetType, targetId, owner])
        await pool().query(`UPDATE ${table} SET like_count = like_count + 1 WHERE id = ?`, [targetId])
        liked = true
      }
      const [[row]] = await pool().query(`SELECT like_count FROM ${table} WHERE id = ? LIMIT 1`, [targetId])
      res.json({ ok: true, liked, likeCount: Number(row?.like_count ?? 0) })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  // ── Flagging + moderation (#2497) ──────────────────────────────────────────
  router.post('/flag', async (req, res) => {
    const owner = needOwner(req, res); if (!owner) return
    const targetType = req.body?.targetType === 'post' ? 'post' : 'thread'
    const targetId = vInt(req.body?.targetId)
    if (!targetId) return res.status(400).json({ error: 'targetId is required' })
    try {
      await ready()
      await pool().query(
        `INSERT INTO forum_flags (target_type, target_id, reporter_owner, reason) VALUES (?, ?, ?, ?)`,
        [targetType, targetId, owner, vStr(req.body?.reason, 255) || null]
      )
      res.json({ ok: true })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  router.get('/moderation/flags', async (req, res) => {
    if (!isAdmin(req)) return res.status(403).json({ error: 'Admin only' })
    try {
      await ready()
      const [rows] = await pool().query(
        `SELECT f.*, 
                CASE WHEN f.target_type='thread' THEN th.title ELSE LEFT(p.body,120) END AS preview,
                CASE WHEN f.target_type='thread' THEN th.owner ELSE p.owner END AS author
         FROM forum_flags f
         LEFT JOIN forum_threads th ON f.target_type='thread' AND th.id = f.target_id
         LEFT JOIN forum_posts p ON f.target_type='post' AND p.id = f.target_id
         WHERE f.status='open' ORDER BY f.created_at DESC LIMIT 100`
      )
      res.json({ flags: rows })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  // Admin: remove/restore a thread or post, lock/pin a thread, resolve flags.
  router.post('/moderate', async (req, res) => {
    if (!isAdmin(req)) return res.status(403).json({ error: 'Admin only' })
    const targetType = req.body?.targetType === 'post' ? 'post' : 'thread'
    const targetId = vInt(req.body?.targetId)
    const action = vStr(req.body?.action, 16)
    if (!targetId || !action) return res.status(400).json({ error: 'targetId and action are required' })
    const table = targetType === 'post' ? 'forum_posts' : 'forum_threads'
    try {
      await ready()
      if (action === 'remove') await pool().query(`UPDATE ${table} SET status='removed' WHERE id = ?`, [targetId])
      else if (action === 'restore') await pool().query(`UPDATE ${table} SET status='active' WHERE id = ?`, [targetId])
      else if (action === 'lock' && targetType === 'thread') await pool().query(`UPDATE forum_threads SET is_locked=1 WHERE id = ?`, [targetId])
      else if (action === 'unlock' && targetType === 'thread') await pool().query(`UPDATE forum_threads SET is_locked=0 WHERE id = ?`, [targetId])
      else if (action === 'pin' && targetType === 'thread') await pool().query(`UPDATE forum_threads SET is_pinned=1 WHERE id = ?`, [targetId])
      else if (action === 'unpin' && targetType === 'thread') await pool().query(`UPDATE forum_threads SET is_pinned=0 WHERE id = ?`, [targetId])
      else return res.status(400).json({ error: 'Unknown action' })
      await pool().query(`UPDATE forum_flags SET status='reviewed' WHERE target_type = ? AND target_id = ? AND status='open'`, [targetType, targetId])
      res.json({ ok: true })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  // ── Stats + reputation (#2498) ─────────────────────────────────────────────
  router.get('/stats', async (req, res) => {
    try {
      await ready()
      const [[s]] = await pool().query(
        `SELECT (SELECT COUNT(*) FROM forum_threads WHERE status='active') AS threads,
                (SELECT COUNT(*) FROM forum_posts WHERE status='active') AS posts,
                (SELECT COUNT(DISTINCT owner) FROM (
                   SELECT owner FROM forum_threads WHERE status='active'
                   UNION SELECT owner FROM forum_posts WHERE status='active'
                 ) u) AS members`
      )
      res.json({ threads: Number(s.threads) || 0, posts: Number(s.posts) || 0, members: Number(s.members) || 0 })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  // Reputation derived from real activity (no stored counter). Points = threads*5
  // + replies*2 + likes received. Badges from thresholds.
  router.get('/reputation/:owner', async (req, res) => {
    try {
      await ready()
      const who = req.params.owner
      const [[a]] = await pool().query(
        `SELECT (SELECT COUNT(*) FROM forum_threads WHERE LOWER(owner)=LOWER(?) AND status='active') AS threads,
                (SELECT COUNT(*) FROM forum_posts WHERE LOWER(owner)=LOWER(?) AND status='active') AS posts,
                (SELECT COALESCE(SUM(like_count),0) FROM forum_threads WHERE LOWER(owner)=LOWER(?) AND status='active')
                + (SELECT COALESCE(SUM(like_count),0) FROM forum_posts WHERE LOWER(owner)=LOWER(?) AND status='active') AS likes`,
        [who, who, who, who]
      )
      const threads = Number(a.threads) || 0, posts = Number(a.posts) || 0, likes = Number(a.likes) || 0
      const points = threads * 5 + posts * 2 + likes
      const badges = []
      if (threads + posts === 0) badges.push('New Member')
      if (points >= 50) badges.push('Contributor')
      if (points >= 200) badges.push('Veteran')
      if (likes >= 50) badges.push('Well Liked')
      res.json({ owner: maskOwner(who), points, threads, posts, likes, badges })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  return router
}

export default createCommunityForumRouter
