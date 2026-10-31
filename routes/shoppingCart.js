/**
 * Shopping Cart API Routes
 * Task 1194: Multi-seller shopping cart endpoints
 */

import express from 'express';
import ShoppingCartService from '../src/services/shoppingCartService.js';

const router = express.Router();
const cartService = new ShoppingCartService();

/**
 * Initialize cart service with database config
 */
export function initializeCartRoutes(dbConfig) {
  cartService.initialize(dbConfig);
}

/**
 * GET /api/cart/:userId
 * Get or create cart for user
 */
router.get('/cart/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const cartId = await cartService.getOrCreateCart(userId);
    const items = await cartService.getCartItems(cartId);
    const totals = await cartService.getCartTotals(cartId);

    res.json({
      cartId,
      items,
      totals
    });
  } catch (error) {
    console.error('Error fetching cart:', error);
    res.status(500).json({ error: 'Failed to fetch cart' });
  }
});

/**
 * GET /api/cart/:userId/by-seller
 * Get cart items grouped by seller
 */
router.get('/cart/:userId/by-seller', async (req, res) => {
  try {
    const { userId } = req.params;
    const cartId = await cartService.getOrCreateCart(userId);
    const sellers = await cartService.getCartItemsBySeller(cartId);
    const totals = await cartService.getCartTotals(cartId);

    res.json({
      cartId,
      sellers,
      totals
    });
  } catch (error) {
    console.error('Error fetching cart by seller:', error);
    res.status(500).json({ error: 'Failed to fetch cart' });
  }
});

/**
 * POST /api/cart/:userId/items
 * Add item to cart
 */
router.post('/cart/:userId/items', async (req, res) => {
  try {
    const { userId } = req.params;
    const { cardId, sellerId, quantity, price, condition } = req.body;

    if (!cardId || !sellerId || !quantity || !price) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const cartId = await cartService.getOrCreateCart(userId);
    const result = await cartService.addToCart(cartId, cardId, sellerId, quantity, price, condition);

    res.status(201).json({
      message: 'Item added to cart',
      itemId: result.insertId || result.affectedRows
    });
  } catch (error) {
    console.error('Error adding to cart:', error);
    res.status(500).json({ error: 'Failed to add item to cart' });
  }
});

/**
 * PUT /api/cart/items/:itemId
 * Update cart item quantity
 */
router.put('/cart/items/:itemId', async (req, res) => {
  try {
    const { itemId } = req.params;
    const { quantity } = req.body;

    if (quantity === undefined) {
      return res.status(400).json({ error: 'Quantity is required' });
    }

    await cartService.updateCartItemQuantity(itemId, quantity);

    res.json({
      message: quantity > 0 ? 'Item quantity updated' : 'Item removed from cart'
    });
  } catch (error) {
    console.error('Error updating cart item:', error);
    res.status(500).json({ error: 'Failed to update cart item' });
  }
});

/**
 * DELETE /api/cart/items/:itemId
 * Remove item from cart
 */
router.delete('/cart/items/:itemId', async (req, res) => {
  try {
    const { itemId } = req.params;
    await cartService.removeFromCart(itemId);

    res.json({
      message: 'Item removed from cart'
    });
  } catch (error) {
    console.error('Error removing from cart:', error);
    res.status(500).json({ error: 'Failed to remove item from cart' });
  }
});

/**
 * DELETE /api/cart/:cartId
 * Clear entire cart
 */
router.delete('/cart/:cartId', async (req, res) => {
  try {
    const { cartId } = req.params;
    await cartService.clearCart(cartId);

    res.json({
      message: 'Cart cleared'
    });
  } catch (error) {
    console.error('Error clearing cart:', error);
    res.status(500).json({ error: 'Failed to clear cart' });
  }
});

/**
 * GET /api/cart/:cartId/totals
 * Get cart totals
 */
router.get('/cart/:cartId/totals', async (req, res) => {
  try {
    const { cartId } = req.params;
    const totals = await cartService.getCartTotals(cartId);

    res.json(totals);
  } catch (error) {
    console.error('Error fetching cart totals:', error);
    res.status(500).json({ error: 'Failed to fetch cart totals' });
  }
});

/**
 * GET /api/sellers
 * Get all sellers
 */
router.get('/sellers', async (req, res) => {
  try {
    const sellers = await cartService.getAllSellers();
    res.json(sellers);
  } catch (error) {
    console.error('Error fetching sellers:', error);
    res.status(500).json({ error: 'Failed to fetch sellers' });
  }
});

/**
 * GET /api/sellers/:sellerId
 * Get seller info
 */
router.get('/sellers/:sellerId', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const seller = await cartService.getSeller(sellerId);

    if (!seller) {
      return res.status(404).json({ error: 'Seller not found' });
    }

    res.json(seller);
  } catch (error) {
    console.error('Error fetching seller:', error);
    res.status(500).json({ error: 'Failed to fetch seller' });
  }
});

/**
 * GET /api/sellers/:sellerId/shipping-rates
 * Get seller shipping rates
 */
router.get('/sellers/:sellerId/shipping-rates', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const rates = await cartService.getSellerShippingRates(sellerId);

    res.json(rates);
  } catch (error) {
    console.error('Error fetching shipping rates:', error);
    res.status(500).json({ error: 'Failed to fetch shipping rates' });
  }
});

export default router;
