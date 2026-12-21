/**
 * Mobile Routes
 * Mobile-specific API endpoints for CardSparky
 * Task 1317: Database & Routes
 */

import express from 'express';
import mysql from 'mysql2/promise';
import { insertWishlistItem, ensureCardWishlistTable } from './wishlist.js';

const router = express.Router();

// Database connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'cardsparky',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// The wishlist is unified with the web app on the IndCards `card_wishlist`
// table (one data model for both clients). server.js injects that pool here so
// mobile wishlist writes land in the same place and are owner-scoped from the
// session token rather than a client-supplied userId.
let wishlistPool = null;
export function setMobileWishlistPool(p) { wishlistPool = p; }
const wlPool = () => wishlistPool || pool;

/**
 * GET /api/mobile/device-info
 * Get device information for tracking
 */
router.get('/device-info', (req, res) => {
  try {
    const deviceInfo = {
      userAgent: req.headers['user-agent'],
      timestamp: new Date().toISOString(),
      ip: req.ip
    };

    res.json({ success: true, data: deviceInfo });
  } catch (error) {
    console.error('Error getting device info:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/mobile/sync
 * Sync mobile data with server
 */
router.post('/sync', async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const { userId, type, action, data } = req.body;

    if (!userId || !type || !action || !data) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields'
      });
    }

    let result;

    if (type === 'card') {
      result = await syncCard(connection, userId, action, data);
    } else if (type === 'wishlist') {
      result = await syncWishlist(connection, req.auth?.owner, action, data);
    } else if (type === 'scanned-card') {
      result = await syncScannedCard(connection, userId, action, data);
    } else {
      return res.status(400).json({
        success: false,
        error: 'Invalid sync type'
      });
    }

    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Error syncing data:', error);
    res.status(500).json({ success: false, error: error.message });
  } finally {
    connection.release();
  }
});

/**
 * POST /api/mobile/cards
 * Create or update card
 */
router.post('/cards', async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const { userId, cardData } = req.body;

    if (!userId || !cardData) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields'
      });
    }

    const query = `
      INSERT INTO cards (userId, name, player, sport, year, condition, price, imageUrl, notes, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
      ON DUPLICATE KEY UPDATE
        name = VALUES(name),
        player = VALUES(player),
        sport = VALUES(sport),
        year = VALUES(year),
        condition = VALUES(condition),
        price = VALUES(price),
        imageUrl = VALUES(imageUrl),
        notes = VALUES(notes),
        updatedAt = NOW()
    `;

    const [result] = await connection.execute(query, [
      userId,
      cardData.name,
      cardData.player,
      cardData.sport,
      cardData.year,
      cardData.condition,
      cardData.price,
      cardData.imageUrl,
      cardData.notes
    ]);

    res.json({
      success: true,
      data: {
        id: result.insertId || cardData.id,
        ...cardData
      }
    });
  } catch (error) {
    console.error('Error creating card:', error);
    res.status(500).json({ success: false, error: error.message });
  } finally {
    connection.release();
  }
});

/**
 * GET /api/mobile/cards/:userId
 * Get all cards for user
 */
router.get('/cards/:userId', async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const { userId } = req.params;

    const query = `
      SELECT * FROM cards
      WHERE userId = ?
      ORDER BY createdAt DESC
    `;

    const [cards] = await connection.execute(query, [userId]);

    res.json({ success: true, data: cards });
  } catch (error) {
    console.error('Error getting cards:', error);
    res.status(500).json({ success: false, error: error.message });
  } finally {
    connection.release();
  }
});

/**
 * POST /api/mobile/scanned-cards
 * Save scanned card data
 */
router.post('/scanned-cards', async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const { userId, scanData } = req.body;

    if (!userId || !scanData) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields'
      });
    }

    const query = `
      INSERT INTO scanned_cards (userId, format, value, imageUrl, detectionConfidence, createdAt)
      VALUES (?, ?, ?, ?, ?, NOW())
    `;

    const [result] = await connection.execute(query, [
      userId,
      scanData.format,
      scanData.value,
      scanData.imageUrl,
      scanData.detectionConfidence || 0
    ]);

    res.json({
      success: true,
      data: {
        id: result.insertId,
        ...scanData
      }
    });
  } catch (error) {
    console.error('Error saving scanned card:', error);
    res.status(500).json({ success: false, error: error.message });
  } finally {
    connection.release();
  }
});

/**
 * GET /api/mobile/scanned-cards/:userId
 * Get scanned cards for user
 */
router.get('/scanned-cards/:userId', async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const { userId } = req.params;

    const query = `
      SELECT * FROM scanned_cards
      WHERE userId = ?
      ORDER BY createdAt DESC
      LIMIT 100
    `;

    const [scannedCards] = await connection.execute(query, [userId]);

    res.json({ success: true, data: scannedCards });
  } catch (error) {
    console.error('Error getting scanned cards:', error);
    res.status(500).json({ success: false, error: error.message });
  } finally {
    connection.release();
  }
});

/**
 * POST /api/mobile/wishlist
 * Add to wishlist
 */
router.post('/wishlist', async (req, res) => {
  const owner = req.auth?.owner;
  if (!owner) return res.status(401).json({ success: false, error: 'Sign in required' });
  const { itemData } = req.body || {};
  if (!itemData) return res.status(400).json({ success: false, error: 'Missing required fields' });
  try {
    const row = await insertWishlistItem(wlPool(), owner, itemData);
    res.json({ success: true, data: row });
  } catch (error) {
    if (error.status === 400) return res.status(400).json({ success: false, error: error.message });
    console.error('Error adding to wishlist:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/mobile/wishlist/:userId
 * Get the signed-in user's wishlist. The :userId segment is kept for backward
 * URL compatibility but ignored — the owner comes from the session token.
 */
router.get('/wishlist/:userId', async (req, res) => {
  const owner = req.auth?.owner;
  if (!owner) return res.status(401).json({ success: false, error: 'Sign in required' });
  try {
    await ensureCardWishlistTable(wlPool());
    const [wishlist] = await wlPool().query(
      'SELECT * FROM card_wishlist WHERE LOWER(Owner) = LOWER(?) ORDER BY created_at DESC',
      [owner]
    );
    res.json({ success: true, data: wishlist });
  } catch (error) {
    console.error('Error getting wishlist:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/mobile/cart/sync
 * Sync shopping cart
 */
router.post('/cart/sync', async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const { userId, items } = req.body;

    if (!userId || !items) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields'
      });
    }

    // Clear existing cart
    await connection.execute('DELETE FROM shopping_cart WHERE userId = ?', [userId]);

    // Insert new items
    for (const item of items) {
      const query = `
        INSERT INTO shopping_cart (userId, cardId, quantity, price, addedAt)
        VALUES (?, ?, ?, ?, NOW())
      `;

      await connection.execute(query, [
        userId,
        item.cardId,
        item.quantity,
        item.price
      ]);
    }

    res.json({
      success: true,
      data: {
        itemsCount: items.length
      }
    });
  } catch (error) {
    console.error('Error syncing cart:', error);
    res.status(500).json({ success: false, error: error.message });
  } finally {
    connection.release();
  }
});

/**
 * POST /api/mobile/tracking
 * Track mobile app usage
 */
router.post('/tracking', async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const { userId, event, data } = req.body;

    if (!userId || !event) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields'
      });
    }

    const query = `
      INSERT INTO mobile_tracking (userId, event, data, createdAt)
      VALUES (?, ?, ?, NOW())
    `;

    await connection.execute(query, [
      userId,
      event,
      JSON.stringify(data || {})
    ]);

    res.json({ success: true });
  } catch (error) {
    console.error('Error tracking event:', error);
    res.status(500).json({ success: false, error: error.message });
  } finally {
    connection.release();
  }
});

/**
 * Helper function: Sync card
 */
async function syncCard(connection, userId, action, data) {
  if (action === 'create' || action === 'update') {
    const query = `
      INSERT INTO cards (userId, name, player, sport, year, condition, price, imageUrl, notes, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
      ON DUPLICATE KEY UPDATE
        name = VALUES(name),
        player = VALUES(player),
        sport = VALUES(sport),
        year = VALUES(year),
        condition = VALUES(condition),
        price = VALUES(price),
        imageUrl = VALUES(imageUrl),
        notes = VALUES(notes),
        updatedAt = NOW()
    `;

    const [result] = await connection.execute(query, [
      userId,
      data.name,
      data.player,
      data.sport,
      data.year,
      data.condition,
      data.price,
      data.imageUrl,
      data.notes
    ]);

    return { id: result.insertId || data.id, ...data };
  } else if (action === 'delete') {
    await connection.execute('DELETE FROM cards WHERE id = ? AND userId = ?', [data.id, userId]);
    return { id: data.id, deleted: true };
  }
}

/**
 * Helper function: Sync wishlist
 */
// Wishlist sync writes to the unified card_wishlist table, owner-scoped. `owner`
// is the session owner, passed down from the /sync handler.
async function syncWishlist(connection, owner, action, data) {
  if (!owner) throw Object.assign(new Error('Sign in required'), { status: 401 });
  if (action === 'create') {
    const row = await insertWishlistItem(wlPool(), owner, data);
    return row;
  } else if (action === 'delete') {
    await wlPool().query('DELETE FROM card_wishlist WHERE ID = ? AND LOWER(Owner) = LOWER(?)', [data.id, owner]);
    return { id: data.id, deleted: true };
  }
}

/**
 * Helper function: Sync scanned card
 */
async function syncScannedCard(connection, userId, action, data) {
  if (action === 'create') {
    const query = `
      INSERT INTO scanned_cards (userId, format, value, imageUrl, detectionConfidence, createdAt)
      VALUES (?, ?, ?, ?, ?, NOW())
    `;

    const [result] = await connection.execute(query, [
      userId,
      data.format,
      data.value,
      data.imageUrl,
      data.detectionConfidence || 0
    ]);

    return { id: result.insertId, ...data };
  }
}

export default router;
