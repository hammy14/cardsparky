/**
 * CardSparky Marketplace (native C2C) — foundation module.
 *
 * Project #112 (Marketplace Foundation), tasks #2419-#2424. This is the
 * buildable-now substrate: seller profiles, card listings, a browse/buy surface,
 * a server-side multi-seller cart, and seller reputation. It deliberately does
 * NOT touch payments, payouts, KYC, or shipping — those are the gated #110.
 *
 * It replaces the unmounted legacy shoppingCart.js / seller*.js services, which
 * the backend audit (#2359) flagged as unauthenticated, path-param-userId, and
 * schema-mismatched ("do not mount as-is"). Instead these endpoints are
 * owner-scoped and mounted behind requireAuth, mirroring the wishlist router.
 *
 * All tables live in tex7275_IndCards (same DB as CardValue, for card joins).
 */

import express from 'express'
import { buildCardTitle } from '../src/services/cardToEbay.js'

let _ready = false
async function ensureTables(pool) {
  if (_ready || !pool) return
  await pool.query(`CREATE TABLE IF NOT EXISTS marketplace_sellers (
    owner VARCHAR(25) NOT NULL PRIMARY KEY,
    seller_name VARCHAR(120) NOT NULL,
    bio TEXT NULL,
    policies TEXT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    verified TINYINT(1) NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`).catch(() => {})
  await pool.query(`CREATE TABLE IF NOT EXISTS marketplace_listings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    owner VARCHAR(25) NOT NULL,
    card_id INT NULL,
    title VARCHAR(120) NOT NULL,
    description TEXT NULL,
    price DECIMAL(10,2) NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    \`condition\` VARCHAR(40) NULL,
    image_url VARCHAR(500) NULL,
    sport VARCHAR(100) NULL,
    year VARCHAR(50) NULL,
    card_set VARCHAR(500) NULL,
    player VARCHAR(250) NULL,
    card_number VARCHAR(50) NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'draft',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY idx_owner (owner),
    KEY idx_status (status)
  )`).catch(() => {})
  await pool.query(`CREATE TABLE IF NOT EXISTS marketplace_cart_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    owner VARCHAR(25) NOT NULL,
    listing_id INT NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uniq_owner_listing (owner, listing_id),
    KEY idx_owner (owner)
  )`).catch(() => {})
  await pool.query(`CREATE TABLE IF NOT EXISTS marketplace_feedback (
    id INT AUTO_INCREMENT PRIMARY KEY,
    seller_owner VARCHAR(25) NOT NULL,
    buyer_owner VARCHAR(25) NOT NULL,
    rating TINYINT NOT NULL,
    comment TEXT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_seller (seller_owner)
  )`).catch(() => {})

  // ── Auctions (project #124): additive, idempotent columns on listings.
  // Existing rows read back as listing_type='fixed'. ──
  await pool.query(`ALTER TABLE marketplace_listings ADD COLUMN listing_type VARCHAR(20) NOT NULL DEFAULT 'fixed'`).catch(() => {})
  await pool.query(`ALTER TABLE marketplace_listings ADD COLUMN starting_bid DECIMAL(10,2) NULL`).catch(() => {})
  await pool.query(`ALTER TABLE marketplace_listings ADD COLUMN current_bid DECIMAL(10,2) NULL`).catch(() => {})
  await pool.query(`ALTER TABLE marketplace_listings ADD COLUMN min_increment DECIMAL(10,2) NULL`).catch(() => {})
  await pool.query(`ALTER TABLE marketplace_listings ADD COLUMN bid_count INT NOT NULL DEFAULT 0`).catch(() => {})
  await pool.query(`ALTER TABLE marketplace_listings ADD COLUMN auction_ends_at DATETIME NULL`).catch(() => {})
  await pool.query(`ALTER TABLE marketplace_listings ADD COLUMN highest_bidder_owner VARCHAR(25) NULL`).catch(() => {})
  await pool.query(`CREATE TABLE IF NOT EXISTS marketplace_bids (
    id INT AUTO_INCREMENT PRIMARY KEY,
    listing_id INT NOT NULL,
    bidder_owner VARCHAR(25) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_listing (listing_id),
    KEY idx_bidder (bidder_owner)
  )`).catch(() => {})

  _ready = true
}

const vStr = (v, max = 500) => (v == null ? null : String(v).trim().slice(0, max) || null)
const vNum = v => (v == null || v === '' || isNaN(Number(v)) ? null : Number(v))
const vInt = v => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : null }
// Parse a client-supplied date (ISO) into a UTC MySQL DATETIME string, or null.
const vDate = v => {
  if (!v) return null
  const d = new Date(v)
  if (isNaN(d.getTime())) return null
  return d.toISOString().slice(0, 19).replace('T', ' ')
}
// Compare a stored UTC DATETIME string to now.
const isPast = (mysqlDatetimeUtc) => {
  if (!mysqlDatetimeUtc) return false
  const t = new Date(String(mysqlDatetimeUtc).replace(' ', 'T') + 'Z').getTime()
  return Number.isFinite(t) && t <= Date.now()
}

// Derive simple reputation badges from feedback metrics.
function deriveBadges({ avgRating, count, verified }) {
  const badges = []
  if (verified) badges.push('Verified')
  if (count >= 5 && avgRating >= 4.5) badges.push('Top Rated')
  else if (count === 0) badges.push('New Seller')
  return badges
}

export function createMarketplaceRouter(pools) {
  const router = express.Router()
  const pool = () => pools['IndCards']
  const ready = () => ensureTables(pool())

  const needOwner = (req, res) => {
    const owner = req.query.owner || req.body?.owner
    if (!owner) { res.status(400).json({ error: 'owner is required' }); return null }
    return owner
  }
  const getSeller = async (owner) => {
    const [[row]] = await pool().query(
      `SELECT * FROM marketplace_sellers WHERE LOWER(owner) = LOWER(?) LIMIT 1`, [owner]
    )
    return row || null
  }

  // ── Seller profile (task #2419) ───────────────────────────────────────────
  router.get('/seller', async (req, res) => {
    const owner = needOwner(req, res); if (!owner) return
    try { await ready(); res.json({ seller: await getSeller(owner) }) }
    catch (err) { res.status(500).json({ error: err.message }) }
  })

  router.post('/seller', async (req, res) => {
    const owner = needOwner(req, res); if (!owner) return
    const sellerName = vStr(req.body?.sellerName, 120)
    if (!sellerName) return res.status(400).json({ error: 'sellerName is required' })
    try {
      await ready()
      await pool().query(
        `INSERT INTO marketplace_sellers (owner, seller_name, bio, policies)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE seller_name = VALUES(seller_name), bio = VALUES(bio), policies = VALUES(policies)`,
        [owner, sellerName, vStr(req.body?.bio, 2000), vStr(req.body?.policies, 2000)]
      )
      res.json({ ok: true, seller: await getSeller(owner) })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  // ── Listings (task #2420) ─────────────────────────────────────────────────
  router.get('/listings', async (req, res) => {
    const owner = needOwner(req, res); if (!owner) return
    try {
      await ready()
      const [rows] = await pool().query(
        `SELECT * FROM marketplace_listings WHERE LOWER(owner) = LOWER(?) ORDER BY updated_at DESC`, [owner]
      )
      res.json({ listings: rows })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  router.post('/listings', async (req, res) => {
    const owner = needOwner(req, res); if (!owner) return
    const listingType = (vStr(req.body?.listingType, 20) || 'fixed').toLowerCase()
    const isAuction = listingType === 'auction'
    const price = vNum(req.body?.price)
    const startingBid = vNum(req.body?.startingBid)
    const minIncrement = vNum(req.body?.minIncrement) || 1
    const auctionEndsAt = vDate(req.body?.auctionEndsAt)
    const cardId = vInt(req.body?.cardId)

    if (isAuction) {
      if (startingBid == null || startingBid <= 0) return res.status(400).json({ error: 'A starting bid greater than 0 is required for an auction' })
      if (minIncrement <= 0) return res.status(400).json({ error: 'The minimum bid increment must be greater than 0' })
      if (!auctionEndsAt) return res.status(400).json({ error: 'A valid auction end date/time is required' })
      if (isPast(auctionEndsAt)) return res.status(400).json({ error: 'The auction end time must be in the future' })
    } else {
      if (price == null || price <= 0) return res.status(400).json({ error: 'A price greater than 0 is required' })
    }
    try {
      await ready()
      const seller = await getSeller(owner)
      if (!seller) return res.status(409).json({ error: 'Create a seller profile before listing.', code: 'NO_SELLER_PROFILE' })

      // Snapshot card details; verify the seller owns the card.
      let card = null
      if (cardId) {
        const [[c]] = await pool().query(
          `SELECT ID, Sport, Year, Card, Name, Number, Type, GradingCompany, Grade, ImageUrl
           FROM CardValue WHERE ID = ? AND LOWER(Owner) = LOWER(?) LIMIT 1`, [cardId, owner]
        )
        if (!c) return res.status(404).json({ error: 'Card not found in your collection' })
        card = c
      }
      const title = vStr(req.body?.title, 120) || (card ? buildCardTitle(card) : null)
      if (!title) return res.status(400).json({ error: 'title is required' })
      // For auctions, price holds the opening (starting) bid and quantity is 1.
      const effectivePrice = isAuction ? startingBid : price
      const quantity = isAuction ? 1 : (vInt(req.body?.quantity) || 1)
      const [r] = await pool().query(
        `INSERT INTO marketplace_listings
          (owner, card_id, title, description, price, quantity, \`condition\`, image_url, sport, year, card_set, player, card_number, status,
           listing_type, starting_bid, current_bid, min_increment, bid_count, auction_ends_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?, ?, 0, ?)`,
        [owner, cardId, title, vStr(req.body?.description, 4000), effectivePrice,
         quantity, vStr(req.body?.condition, 40),
         card && /^https?:\/\//i.test(card.ImageUrl || '') ? card.ImageUrl : vStr(req.body?.imageUrl, 500),
         card?.Sport || null, card?.Year || null, card?.Card || null, card?.Name || null, card?.Number || null,
         isAuction ? 'auction' : 'fixed',
         isAuction ? startingBid : null,
         isAuction ? startingBid : null,
         isAuction ? minIncrement : null,
         isAuction ? auctionEndsAt : null]
      )
      res.json({ ok: true, id: r.insertId })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  const ownsListing = async (id, owner) => {
    const [[row]] = await pool().query(
      `SELECT * FROM marketplace_listings WHERE id = ? AND LOWER(owner) = LOWER(?) LIMIT 1`, [id, owner]
    )
    return row || null
  }

  router.put('/listings/:id', async (req, res) => {
    const owner = needOwner(req, res); if (!owner) return
    try {
      await ready()
      const listing = await ownsListing(req.params.id, owner)
      if (!listing) return res.status(404).json({ error: 'Listing not found' })

      // Auction terms (starting bid, increment, end time) may only be changed
      // while the auction has no bids; once bidding starts they are locked.
      const canEditAuction = listing.listing_type === 'auction' && Number(listing.bid_count) === 0
      const newStartingBid = canEditAuction ? vNum(req.body?.startingBid) : null
      const newMinIncrement = canEditAuction ? vNum(req.body?.minIncrement) : null
      const newEndsAt = canEditAuction ? vDate(req.body?.auctionEndsAt) : null
      if (canEditAuction && req.body?.auctionEndsAt != null && !newEndsAt) {
        return res.status(400).json({ error: 'A valid auction end date/time is required' })
      }
      if (newEndsAt && isPast(newEndsAt)) {
        return res.status(400).json({ error: 'The auction end time must be in the future' })
      }

      await pool().query(
        `UPDATE marketplace_listings SET
          title = COALESCE(?, title), description = COALESCE(?, description),
          price = COALESCE(?, price), quantity = COALESCE(?, quantity),
          \`condition\` = COALESCE(?, \`condition\`), image_url = COALESCE(?, image_url),
          starting_bid = COALESCE(?, starting_bid),
          current_bid = CASE WHEN ? IS NOT NULL THEN ? ELSE current_bid END,
          min_increment = COALESCE(?, min_increment),
          auction_ends_at = COALESCE(?, auction_ends_at)
         WHERE id = ? AND LOWER(owner) = LOWER(?)`,
        [vStr(req.body?.title, 120), vStr(req.body?.description, 4000), vNum(req.body?.price),
         req.body?.quantity != null ? vInt(req.body.quantity) : null, vStr(req.body?.condition, 40),
         vStr(req.body?.imageUrl, 500),
         newStartingBid, newStartingBid, newStartingBid, newMinIncrement, newEndsAt,
         req.params.id, owner]
      )
      res.json({ ok: true })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  const setStatus = (status) => async (req, res) => {
    const owner = needOwner(req, res); if (!owner) return
    try {
      await ready()
      const listing = await ownsListing(req.params.id, owner)
      if (!listing) return res.status(404).json({ error: 'Listing not found' })
      if (status === 'active') {
        if (!listing.price || Number(listing.price) <= 0) return res.status(400).json({ error: 'Set a price before publishing' })
        if (!listing.image_url) return res.status(400).json({ error: 'Add an image before publishing' })
      }
      await pool().query(`UPDATE marketplace_listings SET status = ? WHERE id = ? AND LOWER(owner) = LOWER(?)`,
        [status, req.params.id, owner])
      res.json({ ok: true, status })
    } catch (err) { res.status(500).json({ error: err.message }) }
  }
  router.post('/listings/:id/publish', setStatus('active'))
  router.post('/listings/:id/unpublish', setStatus('draft'))

  router.delete('/listings/:id', async (req, res) => {
    const owner = needOwner(req, res); if (!owner) return
    try {
      await ready()
      const [r] = await pool().query(`DELETE FROM marketplace_listings WHERE id = ? AND LOWER(owner) = LOWER(?)`,
        [req.params.id, owner])
      if (!r.affectedRows) return res.status(404).json({ error: 'Listing not found' })
      res.json({ ok: true })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  // ── Auction bidding (project #124, task #2542) ────────────────────────────
  // Mask a bidder's owner id for public bid history (privacy).
  const maskOwner = (o) => {
    if (!o) return null
    const s = String(o)
    return s.length <= 2 ? s[0] + '*' : s.slice(0, 2) + '*'.repeat(Math.max(1, s.length - 2))
  }

  router.post('/listings/:id/bids', async (req, res) => {
    const owner = needOwner(req, res); if (!owner) return // bidder, forced from token
    const amount = vNum(req.body?.amount)
    if (amount == null || amount <= 0) return res.status(400).json({ error: 'A bid amount greater than 0 is required' })
    try {
      await ready()
      const [[listing]] = await pool().query(`SELECT * FROM marketplace_listings WHERE id = ? LIMIT 1`, [req.params.id])
      if (!listing) return res.status(404).json({ error: 'Listing not found' })
      if (listing.listing_type !== 'auction') return res.status(400).json({ error: 'This listing is not an auction' })
      if (listing.status !== 'active') return res.status(400).json({ error: 'This auction is not open for bidding' })
      if (isPast(listing.auction_ends_at)) return res.status(400).json({ error: 'This auction has ended' })
      if (listing.owner.toLowerCase() === owner.toLowerCase()) return res.status(400).json({ error: 'You cannot bid on your own auction' })

      // Race-safe apply: the WHERE re-checks state and the minimum, so a bid
      // that lost a race (someone bid higher first, or the auction ended) makes
      // zero rows change and we report the real reason from a fresh read.
      const [r] = await pool().query(
        `UPDATE marketplace_listings
           SET current_bid = ?, highest_bidder_owner = ?, bid_count = bid_count + 1
         WHERE id = ? AND status = 'active' AND listing_type = 'auction'
           AND auction_ends_at > UTC_TIMESTAMP()
           AND ( (bid_count = 0 AND ? >= starting_bid)
                 OR (bid_count > 0 AND ? >= current_bid + min_increment) )`,
        [amount, owner, req.params.id, amount, amount]
      )
      if (!r.affectedRows) {
        const [[fresh]] = await pool().query(`SELECT * FROM marketplace_listings WHERE id = ? LIMIT 1`, [req.params.id])
        if (!fresh || fresh.status !== 'active' || isPast(fresh.auction_ends_at)) {
          return res.status(409).json({ error: 'This auction has ended' })
        }
        const minNext = Number(fresh.bid_count) === 0
          ? Number(fresh.starting_bid)
          : Number(fresh.current_bid) + Number(fresh.min_increment)
        return res.status(409).json({ error: `Your bid is too low. The minimum bid is ${minNext}.`, minNextBid: minNext, currentBid: Number(fresh.current_bid) })
      }
      await pool().query(
        `INSERT INTO marketplace_bids (listing_id, bidder_owner, amount) VALUES (?, ?, ?)`,
        [req.params.id, owner, amount]
      )
      const [[updated]] = await pool().query(
        `SELECT current_bid, bid_count, min_increment, auction_ends_at FROM marketplace_listings WHERE id = ? LIMIT 1`, [req.params.id]
      )
      res.json({
        ok: true,
        currentBid: Number(updated.current_bid),
        bidCount: Number(updated.bid_count),
        minNextBid: Number(updated.current_bid) + Number(updated.min_increment),
        youAreHighBidder: true,
      })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  router.get('/listings/:id/bids', async (req, res) => {
    try {
      await ready()
      const [rows] = await pool().query(
        `SELECT bidder_owner, amount, created_at FROM marketplace_bids
         WHERE listing_id = ? ORDER BY created_at DESC, id DESC LIMIT 100`, [req.params.id]
      )
      res.json({ bids: rows.map(b => ({ bidder: maskOwner(b.bidder_owner), amount: Number(b.amount), createdAt: b.created_at })) })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  // ── Lazy auction settlement (project #124, task #2543) ────────────────────
  // No cron: the first read after the end time settles the lot. Transition the
  // status with a conditional UPDATE so only one settlement wins, then (if there
  // was a winner) drop the item into the winner's cart at the final price. The
  // cart's unique (owner, listing_id) key makes the add idempotent on re-reads.
  async function settleIfEnded(listing) {
    if (!listing || listing.listing_type !== 'auction' || listing.status !== 'active') return listing
    if (!isPast(listing.auction_ends_at)) return listing
    const hasWinner = !!listing.highest_bidder_owner
    const newStatus = hasWinner ? 'sold' : 'ended'
    const [r] = await pool().query(
      `UPDATE marketplace_listings SET status = ?${hasWinner ? ', price = current_bid' : ''}
       WHERE id = ? AND status = 'active'`,
      [newStatus, listing.id]
    )
    if (r.affectedRows && hasWinner) {
      await pool().query(
        `INSERT INTO marketplace_cart_items (owner, listing_id, quantity) VALUES (?, ?, 1)
         ON DUPLICATE KEY UPDATE quantity = quantity`,
        [listing.highest_bidder_owner, listing.id]
      )
    }
    const [[fresh]] = await pool().query(`SELECT * FROM marketplace_listings WHERE id = ? LIMIT 1`, [listing.id])
    return fresh || listing
  }

  // Settle any ended-but-still-active auctions (used by browse so stale lots
  // don't linger as active until individually opened).
  async function settleEndedSweep() {
    const [rows] = await pool().query(
      `SELECT * FROM marketplace_listings
       WHERE listing_type = 'auction' AND status = 'active' AND auction_ends_at <= UTC_TIMESTAMP() LIMIT 100`
    )
    for (const row of rows) await settleIfEnded(row)
  }

  // Public single-listing fetch. Triggers lazy settlement first. Drafts are
  // visible only to their owner; active/ended/sold listings are public.
  router.get('/listings/:id', async (req, res) => {
    const owner = needOwner(req, res); if (!owner) return
    try {
      await ready()
      const [[row]] = await pool().query(`SELECT * FROM marketplace_listings WHERE id = ? LIMIT 1`, [req.params.id])
      if (!row) return res.status(404).json({ error: 'Listing not found' })
      const listing = await settleIfEnded(row)
      const isOwner = listing.owner.toLowerCase() === owner.toLowerCase()
      if (listing.status === 'draft' && !isOwner) return res.status(404).json({ error: 'Listing not found' })
      const [[seller]] = await pool().query(
        `SELECT seller_name, verified FROM marketplace_sellers WHERE LOWER(owner) = LOWER(?) LIMIT 1`, [listing.owner]
      )
      res.json({ listing: {
        ...listing,
        seller_name: seller?.seller_name || null,
        verified: Boolean(seller?.verified),
        is_owner: isOwner,
        winner: listing.highest_bidder_owner ? maskOwner(listing.highest_bidder_owner) : null,
        you_won: !!listing.highest_bidder_owner && listing.highest_bidder_owner.toLowerCase() === owner.toLowerCase(),
      } })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  // ── Browse & buy (task #2421) ─────────────────────────────────────────────
  router.get('/browse', async (req, res) => {
    const owner = needOwner(req, res); if (!owner) return
    try {
      await ready()
      await settleEndedSweep()
      const where = [`l.status = 'active'`, `l.quantity > 0`, `LOWER(l.owner) <> LOWER(?)`]
      const params = [owner]
      if (req.query.sport) { where.push('l.sport = ?'); params.push(req.query.sport) }
      if (req.query.q) { where.push('(l.title LIKE ? OR l.player LIKE ?)'); params.push(`%${req.query.q}%`, `%${req.query.q}%`) }
      const [rows] = await pool().query(
        `SELECT l.*, s.seller_name, s.verified
         FROM marketplace_listings l
         LEFT JOIN marketplace_sellers s ON LOWER(s.owner) = LOWER(l.owner)
         WHERE ${where.join(' AND ')}
         ORDER BY l.updated_at DESC LIMIT 200`, params
      )
      res.json({ listings: rows })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  // ── Cart (task #2422) ─────────────────────────────────────────────────────
  router.get('/cart', async (req, res) => {
    const owner = needOwner(req, res); if (!owner) return
    try {
      await ready()
      const [rows] = await pool().query(
        `SELECT ci.id AS cart_item_id, ci.quantity, ci.listing_id,
                l.owner AS seller_owner, l.title, l.price, l.image_url, l.\`condition\`,
                l.quantity AS available, s.seller_name
         FROM marketplace_cart_items ci
         JOIN marketplace_listings l ON l.id = ci.listing_id
         LEFT JOIN marketplace_sellers s ON LOWER(s.owner) = LOWER(l.owner)
         WHERE LOWER(ci.owner) = LOWER(?)
         ORDER BY s.seller_name, ci.created_at`, [owner]
      )
      // Group by seller for the multi-seller cart UI.
      const bySeller = {}
      let total = 0
      for (const r of rows) {
        const key = r.seller_owner
        if (!bySeller[key]) bySeller[key] = { sellerOwner: key, sellerName: r.seller_name || 'Seller', items: [], subtotal: 0 }
        const lineTotal = Number(r.price) * r.quantity
        bySeller[key].items.push({ ...r, lineTotal })
        bySeller[key].subtotal += lineTotal
        total += lineTotal
      }
      res.json({ sellers: Object.values(bySeller), total, itemCount: rows.reduce((n, r) => n + r.quantity, 0) })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  router.post('/cart', async (req, res) => {
    const owner = needOwner(req, res); if (!owner) return
    const listingId = vInt(req.body?.listingId)
    const quantity = vInt(req.body?.quantity) || 1
    if (!listingId) return res.status(400).json({ error: 'listingId is required' })
    try {
      await ready()
      const [[listing]] = await pool().query(
        `SELECT * FROM marketplace_listings WHERE id = ? LIMIT 1`, [listingId]
      )
      if (!listing || listing.status !== 'active') return res.status(404).json({ error: 'Listing not available' })
      // Auctions are not directly addable: a won lot is placed in the winner's
      // cart automatically at settlement (status becomes 'sold'), so an open
      // auction must never go through the buy-now cart path.
      if (listing.listing_type === 'auction') {
        return res.status(400).json({ error: 'This is an auction — place a bid instead. Won auctions are added to your cart automatically.' })
      }
      if (listing.owner.toLowerCase() === owner.toLowerCase()) return res.status(400).json({ error: 'You cannot buy your own listing' })
      if (quantity > listing.quantity) return res.status(400).json({ error: 'Not enough quantity available' })
      await pool().query(
        `INSERT INTO marketplace_cart_items (owner, listing_id, quantity) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE quantity = LEAST(VALUES(quantity) + quantity, ${Number(listing.quantity)})`,
        [owner, listingId, quantity]
      )
      res.json({ ok: true })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  router.put('/cart/:itemId', async (req, res) => {
    const owner = needOwner(req, res); if (!owner) return
    const quantity = vInt(req.body?.quantity)
    if (quantity == null || quantity < 1) return res.status(400).json({ error: 'quantity must be >= 1' })
    try {
      await ready()
      const [r] = await pool().query(
        `UPDATE marketplace_cart_items SET quantity = ? WHERE id = ? AND LOWER(owner) = LOWER(?)`,
        [quantity, req.params.itemId, owner]
      )
      if (!r.affectedRows) return res.status(404).json({ error: 'Cart item not found' })
      res.json({ ok: true })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  router.delete('/cart/:itemId', async (req, res) => {
    const owner = needOwner(req, res); if (!owner) return
    try {
      await ready()
      const [r] = await pool().query(
        `DELETE FROM marketplace_cart_items WHERE id = ? AND LOWER(owner) = LOWER(?)`, [req.params.itemId, owner]
      )
      if (!r.affectedRows) return res.status(404).json({ error: 'Cart item not found' })
      res.json({ ok: true })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  router.delete('/cart', async (req, res) => {
    const owner = needOwner(req, res); if (!owner) return
    try {
      await ready()
      await pool().query(`DELETE FROM marketplace_cart_items WHERE LOWER(owner) = LOWER(?)`, [owner])
      res.json({ ok: true })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  // ── Seller reputation (task #2424) ────────────────────────────────────────
  router.post('/feedback', async (req, res) => {
    const owner = needOwner(req, res); if (!owner) return // buyer
    const sellerOwner = vStr(req.body?.sellerOwner, 25)
    const rating = vInt(req.body?.rating)
    if (!sellerOwner) return res.status(400).json({ error: 'sellerOwner is required' })
    if (rating == null || rating < 1 || rating > 5) return res.status(400).json({ error: 'rating must be 1-5' })
    if (sellerOwner.toLowerCase() === owner.toLowerCase()) return res.status(400).json({ error: 'You cannot review yourself' })
    try {
      await ready()
      await pool().query(
        `INSERT INTO marketplace_feedback (seller_owner, buyer_owner, rating, comment) VALUES (?, ?, ?, ?)`,
        [sellerOwner, owner, rating, vStr(req.body?.comment, 2000)]
      )
      res.json({ ok: true })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  router.get('/seller/:sellerOwner/feedback', async (req, res) => {
    try {
      await ready()
      const [rows] = await pool().query(
        `SELECT rating, comment, buyer_owner, created_at FROM marketplace_feedback
         WHERE LOWER(seller_owner) = LOWER(?) ORDER BY created_at DESC LIMIT 100`, [req.params.sellerOwner]
      )
      res.json({ feedback: rows })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  router.get('/seller/:sellerOwner/metrics', async (req, res) => {
    try {
      await ready()
      const [[agg]] = await pool().query(
        `SELECT COUNT(*) AS count, AVG(rating) AS avgRating FROM marketplace_feedback WHERE LOWER(seller_owner) = LOWER(?)`,
        [req.params.sellerOwner]
      )
      const [[listingAgg]] = await pool().query(
        `SELECT COUNT(*) AS activeListings FROM marketplace_listings WHERE LOWER(owner) = LOWER(?) AND status = 'active'`,
        [req.params.sellerOwner]
      )
      const seller = await getSeller(req.params.sellerOwner)
      const count = Number(agg.count) || 0
      const avgRating = agg.avgRating == null ? 0 : Math.round(Number(agg.avgRating) * 10) / 10
      const verified = Boolean(seller?.verified)
      res.json({
        sellerOwner: req.params.sellerOwner,
        sellerName: seller?.seller_name || null,
        avgRating, feedbackCount: count,
        activeListings: Number(listingAgg.activeListings) || 0,
        verified, badges: deriveBadges({ avgRating, count, verified }),
      })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  router.get('/sellers', async (req, res) => {
    try {
      await ready()
      const verifiedOnly = req.query.verifiedOnly === '1' || req.query.verifiedOnly === 'true'
      const [rows] = await pool().query(
        `SELECT s.owner, s.seller_name, s.verified,
                (SELECT COUNT(*) FROM marketplace_feedback f WHERE LOWER(f.seller_owner) = LOWER(s.owner)) AS feedback_count,
                (SELECT AVG(rating) FROM marketplace_feedback f WHERE LOWER(f.seller_owner) = LOWER(s.owner)) AS avg_rating,
                (SELECT COUNT(*) FROM marketplace_listings l WHERE LOWER(l.owner) = LOWER(s.owner) AND l.status = 'active') AS active_listings
         FROM marketplace_sellers s
         ${verifiedOnly ? 'WHERE s.verified = 1' : ''}
         ORDER BY s.verified DESC, avg_rating DESC`
      )
      res.json({ sellers: rows.map(r => ({
        owner: r.owner, sellerName: r.seller_name, verified: Boolean(r.verified),
        feedbackCount: Number(r.feedback_count) || 0,
        avgRating: r.avg_rating == null ? 0 : Math.round(Number(r.avg_rating) * 10) / 10,
        activeListings: Number(r.active_listings) || 0,
      })) })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  return router
}

export default createMarketplaceRouter
