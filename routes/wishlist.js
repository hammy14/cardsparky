/**
 * Wishlist API Routes
 *
 * A single owner-scoped wishlist per user: cards a collector wants but doesn't
 * own yet. Card identity is stored the same way My Cards (CardValue) stores it
 * — a denormalized snapshot of Sport/Year/Card/Name/Number/Type plus the
 * external pricing IDs — so price refreshes and "move to collection" line up
 * with the rest of the app. Lives in the IndCards DB alongside CardValue.
 *
 * Ownership is enforced upstream: the mount in server.js forces `owner` from
 * the signed token (never the client), and every write is additionally scoped
 * by Owner so one user can never touch another's rows.
 */

import express from 'express'

export const CARD_WISHLIST_CREATE_SQL = `CREATE TABLE IF NOT EXISTS card_wishlist (
  ID INT AUTO_INCREMENT PRIMARY KEY,
  Owner VARCHAR(255) NOT NULL,
  Sport VARCHAR(64) NULL,
  Year VARCHAR(16) NULL,
  Card VARCHAR(255) NULL,
  Name VARCHAR(255) NOT NULL,
  Number VARCHAR(64) NULL,
  Type VARCHAR(128) NULL,
  ImageUrl VARCHAR(1000) NULL,
  sportscardspro_id VARCHAR(64) NULL,
  pricecharting_id VARCHAR(64) NULL,
  target_price DECIMAL(10,2) NULL,
  current_price DECIMAL(10,2) NULL,
  alert_enabled TINYINT(1) NOT NULL DEFAULT 0,
  notes TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_owner (Owner),
  INDEX idx_scp (sportscardspro_id),
  INDEX idx_pc (pricecharting_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`

export const WISHLIST_NOTIFS_CREATE_SQL = `CREATE TABLE IF NOT EXISTS wishlist_notifications (
  ID INT AUTO_INCREMENT PRIMARY KEY,
  Owner VARCHAR(255) NOT NULL,
  wishlist_id INT NULL,
  Name VARCHAR(255) NULL,
  old_price DECIMAL(10,2) NULL,
  new_price DECIMAL(10,2) NULL,
  target_price DECIMAL(10,2) NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_owner (Owner),
  INDEX idx_read (is_read)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`

const SELECT_COLS =
  'ID, Owner, Sport, Year, Card, Name, Number, Type, ImageUrl, ' +
  'sportscardspro_id, pricecharting_id, target_price, current_price, ' +
  'alert_enabled, alert_pct, notes, created_at, updated_at'

const clamp = (v, n) => (v == null || v === '' ? null : String(v).slice(0, n))
const num = v => {
  if (v == null || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

// Ensure the wishlist tables exist. Memoized per-pool so repeated calls are cheap.
const ensuredPools = new WeakSet()
export async function ensureCardWishlistTable(pool) {
  if (!pool) throw new Error('IndCards pool unavailable')
  if (ensuredPools.has(pool)) return
  await pool.query(CARD_WISHLIST_CREATE_SQL)
  await pool.query(WISHLIST_NOTIFS_CREATE_SQL)
  // alert_pct: percent-drop alert threshold (e.g. 15 = alert on a 15% drop).
  await pool.query('ALTER TABLE card_wishlist ADD COLUMN alert_pct DECIMAL(5,2) NULL').catch(() => {})
  ensuredPools.add(pool)
}

// Insert a wishlist row from a normalized payload. Shared by the web router and
// the mobile endpoints so both clients write identical rows. Returns the row.
export async function insertWishlistItem(pool, owner, b = {}) {
  await ensureCardWishlistTable(pool)
  const name = clamp(b.name ?? b.Name ?? b.player ?? b.Player, 255)
  if (!name) throw Object.assign(new Error('Card name is required'), { status: 400 })
  const [result] = await pool.query(
    `INSERT INTO card_wishlist
      (Owner, Sport, Year, Card, Name, Number, Type, ImageUrl,
       sportscardspro_id, pricecharting_id, target_price, current_price, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      owner,
      clamp(b.sport ?? b.Sport, 64),
      clamp(b.year ?? b.Year, 16),
      clamp(b.card ?? b.Card, 255),
      name,
      clamp(b.number ?? b.Number, 64),
      clamp(b.type ?? b.Type, 128),
      clamp(b.imageUrl ?? b.ImageUrl, 1000),
      clamp(b.sportscardspro_id, 64),
      clamp(b.pricecharting_id, 64),
      num(b.targetPrice ?? b.target_price),
      num(b.currentPrice ?? b.current_price ?? b.price),
      b.notes ? String(b.notes).slice(0, 5000) : null,
    ]
  )
  const [[row]] = await pool.query(`SELECT ${SELECT_COLS} FROM card_wishlist WHERE ID = ?`, [result.insertId])
  return row
}

// Fetch the current "loose" (ungraded) market price in dollars for an item that
// carries a PriceCharting / SportsCardsPro product id. Returns null if unmapped
// or the provider errors (a bad lookup must never break the whole refresh).
async function fetchLoosePrice(item) {
  const useScp = !!item.sportscardspro_id
  const productId = item.sportscardspro_id || item.pricecharting_id
  if (!productId) return null
  const apiKey = useScp ? process.env.SPORTSCARDSPRO_API_KEY : process.env.PRICECHARTING_API_KEY
  const apiUrl = (useScp ? process.env.SPORTSCARDSPRO_API_URL : process.env.PRICECHARTING_API_URL)
    || (useScp ? 'https://www.sportscardspro.com' : 'https://www.pricecharting.com')
  if (!apiKey) return null
  try {
    const res = await fetch(`${apiUrl}/api/product?t=${apiKey}&id=${encodeURIComponent(productId)}`)
    const data = await res.json().catch(() => ({}))
    if (!res.ok || data.status === 'error') return null
    const cents = data['loose-price']
    return cents == null ? null : Number(cents) / 100
  } catch {
    return null
  }
}

export function createWishlistRouter(pools) {
  const router = express.Router()
  const pool = () => pools['IndCards']
  const ready = () => ensureCardWishlistTable(pool())

  // GET /api/wishlist — the signed-in user's wishlist, newest first.
  router.get('/', async (req, res) => {
    const owner = req.query.owner
    if (!owner) return res.status(400).json({ error: 'Owner required' })
    try {
      await ready()
      const [rows] = await pool().query(
        `SELECT ${SELECT_COLS} FROM card_wishlist WHERE LOWER(Owner) = LOWER(?) ORDER BY created_at DESC`,
        [owner]
      )
      res.json(rows)
    } catch (err) {
      console.error('Error fetching wishlist:', err)
      res.status(500).json({ error: 'Failed to fetch wishlist' })
    }
  })

  // POST /api/wishlist — add a card to the wishlist.
  router.post('/', async (req, res) => {
    const owner = req.body?.owner
    if (!owner) return res.status(400).json({ error: 'Owner required' })
    try {
      const row = await insertWishlistItem(pool(), owner, req.body)
      res.status(201).json(row)
    } catch (err) {
      if (err.status === 400) return res.status(400).json({ error: err.message })
      console.error('Error adding to wishlist:', err)
      res.status(500).json({ error: 'Failed to add item to wishlist' })
    }
  })

  // ── Price alerts ───────────────────────────────────────────────────────────
  // NOTE: fixed sub-paths must be declared before the '/:id' routes so "refresh"
  // and "notifications" aren't swallowed as an id.

  // GET /api/wishlist/notifications — price-drop hits for this owner.
  router.get('/notifications', async (req, res) => {
    const owner = req.query.owner
    if (!owner) return res.status(400).json({ error: 'Owner required' })
    try {
      await ready()
      const [rows] = await pool().query(
        `SELECT ID, wishlist_id, Name, old_price, new_price, target_price, is_read, created_at
           FROM wishlist_notifications WHERE LOWER(Owner) = LOWER(?) ORDER BY created_at DESC LIMIT 50`,
        [owner]
      )
      res.json(rows)
    } catch (err) {
      console.error('Error fetching wishlist notifications:', err)
      res.status(500).json({ error: 'Failed to fetch notifications' })
    }
  })

  // POST /api/wishlist/notifications/:id/read — mark one read (owner-scoped).
  router.post('/notifications/:id/read', async (req, res) => {
    const owner = req.body?.owner
    const id = parseInt(req.params.id, 10)
    if (!owner) return res.status(400).json({ error: 'Owner required' })
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Valid id required' })
    try {
      await ready()
      await pool().query(
        'UPDATE wishlist_notifications SET is_read = 1 WHERE ID = ? AND LOWER(Owner) = LOWER(?)',
        [id, owner]
      )
      res.json({ ok: true })
    } catch (err) {
      console.error('Error marking notification read:', err)
      res.status(500).json({ error: 'Failed to update notification' })
    }
  })

  // POST /api/wishlist/notifications/read-all — mark every notification read
  // for this owner (notifications center "mark all read"). Owner-scoped.
  router.post('/notifications/read-all', async (req, res) => {
    const owner = req.body?.owner
    if (!owner) return res.status(400).json({ error: 'Owner required' })
    try {
      await ready()
      const [r] = await pool().query(
        'UPDATE wishlist_notifications SET is_read = 1 WHERE LOWER(Owner) = LOWER(?) AND is_read = 0',
        [owner]
      )
      res.json({ ok: true, updated: r.affectedRows ?? 0 })
    } catch (err) {
      console.error('Error marking all notifications read:', err)
      res.status(500).json({ error: 'Failed to update notifications' })
    }
  })

  // POST /api/wishlist/refresh-prices — refresh mapped items' current price and
  // raise a notification whenever an alert-enabled item drops to/through target.
  // Called interactively and by scripts/wishlist-price-refresh.mjs on a cron.
  router.post('/refresh-prices', async (req, res) => {
    const owner = req.body?.owner
    if (!owner) return res.status(400).json({ error: 'Owner required' })
    try {
      await ready()
      const [items] = await pool().query(
        `SELECT ${SELECT_COLS} FROM card_wishlist
          WHERE LOWER(Owner) = LOWER(?)
            AND ((sportscardspro_id IS NOT NULL AND sportscardspro_id <> '')
              OR (pricecharting_id IS NOT NULL AND pricecharting_id <> ''))`,
        [owner]
      )
      let checked = 0, updated = 0, triggered = 0
      for (const item of items) {
        const price = await fetchLoosePrice(item)
        checked++
        if (price == null) continue
        const prev = item.current_price == null ? null : Number(item.current_price)
        const target = item.target_price == null ? null : Number(item.target_price)
        // Per-item isolation: one failure must not abort the rest of the run.
        try {
          await pool().query('UPDATE card_wishlist SET current_price = ? WHERE ID = ?', [price, item.ID])
          updated++
          // Fire on a downward cross of the target (was unset/above, now at/below),
          // so we don't re-alert every run while it stays below target.
          const crossed = item.alert_enabled && target != null && price <= target && (prev == null || prev > target)
          // Or on a percent drop from the previous recorded price (alert_pct set).
          const pctThresh = item.alert_pct == null ? null : Number(item.alert_pct)
          const pctDrop = item.alert_enabled && pctThresh != null && pctThresh > 0 &&
            prev != null && prev > 0 && price <= prev * (1 - pctThresh / 100)
          if (crossed || pctDrop) {
            await pool().query(
              `INSERT INTO wishlist_notifications (Owner, wishlist_id, Name, old_price, new_price, target_price)
               VALUES (?, ?, ?, ?, ?, ?)`,
              [owner, item.ID, item.Name, prev, price, target]
            )
            triggered++
          }
        } catch (e) {
          console.error('wishlist refresh item error:', e.message)
        }
      }
      res.json({ checked, updated, triggered })
    } catch (err) {
      console.error('Error refreshing wishlist prices:', err)
      res.status(500).json({ error: 'Failed to refresh prices' })
    }
  })

  // PUT /api/wishlist/:id — update target price, notes, or alert toggle.
  router.put('/:id', async (req, res) => {
    const owner = req.body?.owner
    const id = parseInt(req.params.id, 10)
    if (!owner) return res.status(400).json({ error: 'Owner required' })
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Valid id required' })

    const sets = []
    const params = []
    if ('targetPrice' in req.body || 'target_price' in req.body) {
      sets.push('target_price = ?'); params.push(num(req.body.targetPrice ?? req.body.target_price))
    }
    if ('notes' in req.body) {
      sets.push('notes = ?'); params.push(req.body.notes ? String(req.body.notes).slice(0, 5000) : null)
    }
    if ('alertEnabled' in req.body || 'alert_enabled' in req.body) {
      sets.push('alert_enabled = ?'); params.push((req.body.alertEnabled ?? req.body.alert_enabled) ? 1 : 0)
    }
    if ('alertPct' in req.body || 'alert_pct' in req.body) {
      sets.push('alert_pct = ?'); params.push(num(req.body.alertPct ?? req.body.alert_pct))
    }
    if (!sets.length) return res.status(400).json({ error: 'No updatable fields provided' })

    try {
      await ready()
      params.push(id, owner)
      const [result] = await pool().query(
        `UPDATE card_wishlist SET ${sets.join(', ')} WHERE ID = ? AND LOWER(Owner) = LOWER(?)`,
        params
      )
      if (result.affectedRows === 0) return res.status(404).json({ error: 'Item not found' })
      const [[row]] = await pool().query(`SELECT ${SELECT_COLS} FROM card_wishlist WHERE ID = ?`, [id])
      res.json(row)
    } catch (err) {
      console.error('Error updating wishlist item:', err)
      res.status(500).json({ error: 'Failed to update item' })
    }
  })

  // DELETE /api/wishlist/:id — remove a card from the wishlist.
  router.delete('/:id', async (req, res) => {
    const owner = req.query.owner ?? req.body?.owner
    const id = parseInt(req.params.id, 10)
    if (!owner) return res.status(400).json({ error: 'Owner required' })
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Valid id required' })
    try {
      await ready()
      const [result] = await pool().query(
        'DELETE FROM card_wishlist WHERE ID = ? AND LOWER(Owner) = LOWER(?)',
        [id, owner]
      )
      if (result.affectedRows === 0) return res.status(404).json({ error: 'Item not found' })
      res.json({ message: 'Item removed from wishlist' })
    } catch (err) {
      console.error('Error removing wishlist item:', err)
      res.status(500).json({ error: 'Failed to remove item' })
    }
  })

  return router
}

export default createWishlistRouter
