/**
 * Phase 8: Advanced Features & Expansion Routes
 * Tasks 1318-1334
 */

import express from 'express';
import AdvancedMarketplaceService from '../src/services/advancedMarketplaceService.js';
import AdvancedAIService from '../src/services/advancedAIService.js';
import ProductExpansionService from '../src/services/productExpansionService.js';

const router = express.Router();
const marketplaceService = new AdvancedMarketplaceService();
const aiService = new AdvancedAIService();
const productService = new ProductExpansionService();

export function initializePhase8Routes(dbConfig) {
  marketplaceService.initialize(dbConfig);
  aiService.initialize(dbConfig);
  productService.initialize(dbConfig);
}

// ============ ADVANCED MARKETPLACE ROUTES (Tasks 1318-1323) ============

/**
 * POST /api/phase8/auction
 * Create auction listing
 */
router.post('/auction', async (req, res) => {
  try {
    const { sellerId, cardId, startingBid, reservePrice, duration, title, description } = req.body;
    
    if (!sellerId || !cardId || !startingBid || !duration) {
      return res.status(400).json({ error: 'sellerId, cardId, startingBid, and duration are required' });
    }

    const auction = await marketplaceService.createAuction(sellerId, cardId, startingBid, reservePrice, duration, title, description);
    res.json(auction);
  } catch (error) {
    console.error('Error creating auction:', error);
    res.status(500).json({ error: 'Failed to create auction' });
  }
});

/**
 * POST /api/phase8/auction/:auctionId/bid
 * Place auction bid
 */
router.post('/auction/:auctionId/bid', async (req, res) => {
  try {
    const { auctionId } = req.params;
    const { bidderId, bidAmount } = req.body;
    
    if (!bidderId || !bidAmount) {
      return res.status(400).json({ error: 'bidderId and bidAmount are required' });
    }

    const bid = await marketplaceService.placeBid(parseInt(auctionId), bidderId, bidAmount);
    res.json(bid);
  } catch (error) {
    console.error('Error placing bid:', error);
    res.status(500).json({ error: error.message || 'Failed to place bid' });
  }
});

/**
 * GET /api/phase8/auction/:auctionId
 * Get auction details
 */
router.get('/auction/:auctionId', async (req, res) => {
  try {
    const { auctionId } = req.params;
    const auction = await marketplaceService.getAuctionDetails(parseInt(auctionId));
    res.json(auction);
  } catch (error) {
    console.error('Error fetching auction:', error);
    res.status(500).json({ error: 'Failed to fetch auction' });
  }
});

/**
 * POST /api/phase8/best-offer
 * Create best offer request
 */
router.post('/best-offer', async (req, res) => {
  try {
    const { listingId, buyerId, offerPrice, message } = req.body;
    
    if (!listingId || !buyerId || !offerPrice) {
      return res.status(400).json({ error: 'listingId, buyerId, and offerPrice are required' });
    }

    const offer = await marketplaceService.createBestOfferRequest(listingId, buyerId, offerPrice, message);
    res.json(offer);
  } catch (error) {
    console.error('Error creating best offer:', error);
    res.status(500).json({ error: 'Failed to create best offer' });
  }
});

/**
 * POST /api/phase8/best-offer/:offerId/respond
 * Respond to best offer
 */
router.post('/best-offer/:offerId/respond', async (req, res) => {
  try {
    const { offerId } = req.params;
    const { response, counterOffer } = req.body;
    
    if (!response) {
      return res.status(400).json({ error: 'response is required' });
    }

    const result = await marketplaceService.respondToBestOffer(parseInt(offerId), response, counterOffer);
    res.json(result);
  } catch (error) {
    console.error('Error responding to best offer:', error);
    res.status(500).json({ error: 'Failed to respond to best offer' });
  }
});

/**
 * GET /api/phase8/best-offers/:listingId
 * Get best offers for listing
 */
router.get('/best-offers/:listingId', async (req, res) => {
  try {
    const { listingId } = req.params;
    const offers = await marketplaceService.getBestOffersForListing(parseInt(listingId));
    res.json(offers);
  } catch (error) {
    console.error('Error fetching best offers:', error);
    res.status(500).json({ error: 'Failed to fetch best offers' });
  }
});

/**
 * POST /api/phase8/combined-shipping
 * Create combined shipping order
 */
router.post('/combined-shipping', async (req, res) => {
  try {
    const { buyerId, listingIds, shippingAddress } = req.body;
    
    if (!buyerId || !listingIds || !shippingAddress) {
      return res.status(400).json({ error: 'buyerId, listingIds, and shippingAddress are required' });
    }

    const order = await marketplaceService.createCombinedShippingOrder(buyerId, listingIds, shippingAddress);
    res.json(order);
  } catch (error) {
    console.error('Error creating combined shipping order:', error);
    res.status(500).json({ error: 'Failed to create combined shipping order' });
  }
});

/**
 * GET /api/phase8/fulfillment-centers
 * Get fulfillment centers
 */
router.get('/fulfillment-centers', async (req, res) => {
  try {
    const centers = await marketplaceService.getFulfillmentCenters();
    res.json(centers);
  } catch (error) {
    console.error('Error fetching fulfillment centers:', error);
    res.status(500).json({ error: 'Failed to fetch fulfillment centers' });
  }
});

/**
 * POST /api/phase8/send-to-fulfillment
 * Send cards to fulfillment center
 */
router.post('/send-to-fulfillment', async (req, res) => {
  try {
    const { sellerId, cardIds, centerId } = req.body;
    
    if (!sellerId || !cardIds || !centerId) {
      return res.status(400).json({ error: 'sellerId, cardIds, and centerId are required' });
    }

    const shipment = await marketplaceService.sendToFulfillmentCenter(sellerId, cardIds, centerId);
    res.json(shipment);
  } catch (error) {
    console.error('Error sending to fulfillment center:', error);
    res.status(500).json({ error: 'Failed to send to fulfillment center' });
  }
});

/**
 * POST /api/phase8/submit-authentication
 * Submit card for authentication
 */
router.post('/submit-authentication', async (req, res) => {
  try {
    const { cardId, sellerId, serviceType = 'standard' } = req.body;
    
    if (!cardId || !sellerId) {
      return res.status(400).json({ error: 'cardId and sellerId are required' });
    }

    const submission = await marketplaceService.submitForAuthentication(cardId, sellerId, serviceType);
    res.json(submission);
  } catch (error) {
    console.error('Error submitting for authentication:', error);
    res.status(500).json({ error: 'Failed to submit for authentication' });
  }
});

/**
 * GET /api/phase8/marketplace-regions
 * Get international marketplace regions
 */
router.get('/marketplace-regions', async (req, res) => {
  try {
    const regions = await marketplaceService.getInternationalMarketplaceRegions();
    res.json(regions);
  } catch (error) {
    console.error('Error fetching marketplace regions:', error);
    res.status(500).json({ error: 'Failed to fetch marketplace regions' });
  }
});

// ============ ADVANCED AI ROUTES (Tasks 1324-1328) ============

/**
 * POST /api/phase8/ai/identify-card
 * Identify card from image using AI
 */
router.post('/ai/identify-card', async (req, res) => {
  try {
    const { imageUrl, userId } = req.body;
    
    if (!imageUrl || !userId) {
      return res.status(400).json({ error: 'imageUrl and userId are required' });
    }

    const result = await aiService.identifyCardFromImage(imageUrl, userId);
    res.json(result);
  } catch (error) {
    console.error('Error identifying card:', error);
    res.status(500).json({ error: 'Failed to identify card' });
  }
});

/**
 * GET /api/phase8/ai/identification/:identificationId
 * Get card identification result
 */
router.get('/ai/identification/:identificationId', async (req, res) => {
  try {
    const { identificationId } = req.params;
    const result = await aiService.getCardIdentificationResult(parseInt(identificationId));
    res.json(result);
  } catch (error) {
    console.error('Error fetching identification result:', error);
    res.status(500).json({ error: 'Failed to fetch identification result' });
  }
});

/**
 * POST /api/phase8/ai/predict-price
 * Predict card price using AI
 */
router.post('/ai/predict-price', async (req, res) => {
  try {
    const { cardName, playerName, year, grade, condition } = req.body;
    
    if (!cardName || !playerName) {
      return res.status(400).json({ error: 'cardName and playerName are required' });
    }

    const result = await aiService.predictCardPrice(cardName, playerName, year, grade, condition);
    res.json(result);
  } catch (error) {
    console.error('Error predicting price:', error);
    res.status(500).json({ error: 'Failed to predict price' });
  }
});

/**
 * GET /api/phase8/ai/price-prediction/:predictionId
 * Get price prediction result
 */
router.get('/ai/price-prediction/:predictionId', async (req, res) => {
  try {
    const { predictionId } = req.params;
    const result = await aiService.getPricePredictionResult(parseInt(predictionId));
    res.json(result);
  } catch (error) {
    console.error('Error fetching price prediction:', error);
    res.status(500).json({ error: 'Failed to fetch price prediction' });
  }
});

/**
 * GET /api/phase8/ai/recommendations/:userId
 * Get collection recommendations
 */
router.get('/ai/recommendations/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 10 } = req.query;
    
    const recommendations = await aiService.getCollectionRecommendations(parseInt(userId), parseInt(limit));
    res.json(recommendations);
  } catch (error) {
    console.error('Error fetching recommendations:', error);
    res.status(500).json({ error: 'Failed to fetch recommendations' });
  }
});

/**
 * POST /api/phase8/ai/score-deal
 * Score deal quality using AI
 */
router.post('/ai/score-deal', async (req, res) => {
  try {
    const { listingId, buyerId } = req.body;
    
    if (!listingId || !buyerId) {
      return res.status(400).json({ error: 'listingId and buyerId are required' });
    }

    const result = await aiService.scoreDeal(listingId, buyerId);
    res.json(result);
  } catch (error) {
    console.error('Error scoring deal:', error);
    res.status(500).json({ error: 'Failed to score deal' });
  }
});

/**
 * GET /api/phase8/ai/deal-score/:scoreId
 * Get deal score result
 */
router.get('/ai/deal-score/:scoreId', async (req, res) => {
  try {
    const { scoreId } = req.params;
    const result = await aiService.getDealScoreResult(parseInt(scoreId));
    res.json(result);
  } catch (error) {
    console.error('Error fetching deal score:', error);
    res.status(500).json({ error: 'Failed to fetch deal score' });
  }
});

/**
 * POST /api/phase8/ai/detect-counterfeit
 * Detect counterfeit using AI
 */
router.post('/ai/detect-counterfeit', async (req, res) => {
  try {
    const { imageUrl, cardName, playerName } = req.body;
    
    if (!imageUrl || !cardName) {
      return res.status(400).json({ error: 'imageUrl and cardName are required' });
    }

    const result = await aiService.detectCounterfeit(imageUrl, cardName, playerName);
    res.json(result);
  } catch (error) {
    console.error('Error detecting counterfeit:', error);
    res.status(500).json({ error: 'Failed to detect counterfeit' });
  }
});

/**
 * GET /api/phase8/ai/counterfeit-detection/:detectionId
 * Get counterfeit detection result
 */
router.get('/ai/counterfeit-detection/:detectionId', async (req, res) => {
  try {
    const { detectionId } = req.params;
    const result = await aiService.getCounterfeitDetectionResult(parseInt(detectionId));
    res.json(result);
  } catch (error) {
    console.error('Error fetching counterfeit detection:', error);
    res.status(500).json({ error: 'Failed to fetch counterfeit detection' });
  }
});

/**
 * GET /api/phase8/ai/model-metrics
 * Get AI model performance metrics
 */
router.get('/ai/model-metrics', async (req, res) => {
  try {
    const metrics = await aiService.getAIModelMetrics();
    res.json(metrics);
  } catch (error) {
    console.error('Error fetching AI model metrics:', error);
    res.status(500).json({ error: 'Failed to fetch AI model metrics' });
  }
});

// ============ PRODUCT EXPANSION ROUTES (Tasks 1329-1334) ============

/**
 * GET /api/phase8/sealed-products
 * Get sealed products
 */
router.get('/sealed-products', async (req, res) => {
  try {
    const { limit = 20, offset = 0, productType, manufacturer } = req.query;
    const products = await productService.getSealedProducts(parseInt(limit), parseInt(offset), { productType, manufacturer });
    res.json(products);
  } catch (error) {
    console.error('Error fetching sealed products:', error);
    res.status(500).json({ error: 'Failed to fetch sealed products' });
  }
});

/**
 * POST /api/phase8/track-sealed-product
 * Track sealed product
 */
router.post('/track-sealed-product', async (req, res) => {
  try {
    const { userId, productName, productType, releaseYear, manufacturer, purchasePrice } = req.body;
    
    if (!userId || !productName || !productType) {
      return res.status(400).json({ error: 'userId, productName, and productType are required' });
    }

    const result = await productService.trackSealedProduct(userId, productName, productType, releaseYear, manufacturer, purchasePrice);
    res.json(result);
  } catch (error) {
    console.error('Error tracking sealed product:', error);
    res.status(500).json({ error: 'Failed to track sealed product' });
  }
});

/**
 * GET /api/phase8/memorabilia
 * Get memorabilia items
 */
router.get('/memorabilia', async (req, res) => {
  try {
    const { limit = 20, offset = 0, itemType, playerName } = req.query;
    const items = await productService.getMemorabilia(parseInt(limit), parseInt(offset), { itemType, playerName });
    res.json(items);
  } catch (error) {
    console.error('Error fetching memorabilia:', error);
    res.status(500).json({ error: 'Failed to fetch memorabilia' });
  }
});

/**
 * POST /api/phase8/track-memorabilia
 * Track memorabilia item
 */
router.post('/track-memorabilia', async (req, res) => {
  try {
    const { userId, itemName, itemType, playerName, team, year, authentication, purchasePrice } = req.body;
    
    if (!userId || !itemName || !itemType) {
      return res.status(400).json({ error: 'userId, itemName, and itemType are required' });
    }

    const result = await productService.trackMemorabilia(userId, itemName, itemType, playerName, team, year, authentication, purchasePrice);
    res.json(result);
  } catch (error) {
    console.error('Error tracking memorabilia:', error);
    res.status(500).json({ error: 'Failed to track memorabilia' });
  }
});

/**
 * GET /api/phase8/ticket-stubs
 * Get ticket stubs
 */
router.get('/ticket-stubs', async (req, res) => {
  try {
    const { limit = 20, offset = 0, team, eventDate } = req.query;
    const stubs = await productService.getTicketStubs(parseInt(limit), parseInt(offset), { team, eventDate });
    res.json(stubs);
  } catch (error) {
    console.error('Error fetching ticket stubs:', error);
    res.status(500).json({ error: 'Failed to fetch ticket stubs' });
  }
});

/**
 * POST /api/phase8/track-ticket-stub
 * Track ticket stub
 */
router.post('/track-ticket-stub', async (req, res) => {
  try {
    const { userId, eventName, eventDate, team, opponent, venue, ticketType, purchasePrice } = req.body;
    
    if (!userId || !eventName || !eventDate) {
      return res.status(400).json({ error: 'userId, eventName, and eventDate are required' });
    }

    const result = await productService.trackTicketStub(userId, eventName, eventDate, team, opponent, venue, ticketType, purchasePrice);
    res.json(result);
  } catch (error) {
    console.error('Error tracking ticket stub:', error);
    res.status(500).json({ error: 'Failed to track ticket stub' });
  }
});

/**
 * GET /api/phase8/comic-books
 * Get comic books
 */
router.get('/comic-books', async (req, res) => {
  try {
    const { limit = 20, offset = 0, publisher, title } = req.query;
    const comics = await productService.getComicBooks(parseInt(limit), parseInt(offset), { publisher, title });
    res.json(comics);
  } catch (error) {
    console.error('Error fetching comic books:', error);
    res.status(500).json({ error: 'Failed to fetch comic books' });
  }
});

/**
 * POST /api/phase8/track-comic-book
 * Track comic book
 */
router.post('/track-comic-book', async (req, res) => {
  try {
    const { userId, title, issueNumber, publisher, releaseYear, grade, purchasePrice } = req.body;
    
    if (!userId || !title || !publisher) {
      return res.status(400).json({ error: 'userId, title, and publisher are required' });
    }

    const result = await productService.trackComicBook(userId, title, issueNumber, publisher, releaseYear, grade, purchasePrice);
    res.json(result);
  } catch (error) {
    console.error('Error tracking comic book:', error);
    res.status(500).json({ error: 'Failed to track comic book' });
  }
});

/**
 * GET /api/phase8/funko-pops
 * Get Funko Pops
 */
router.get('/funko-pops', async (req, res) => {
  try {
    const { limit = 20, offset = 0, series, rarity } = req.query;
    const pops = await productService.getFunkoPops(parseInt(limit), parseInt(offset), { series, rarity });
    res.json(pops);
  } catch (error) {
    console.error('Error fetching Funko Pops:', error);
    res.status(500).json({ error: 'Failed to fetch Funko Pops' });
  }
});

/**
 * POST /api/phase8/track-funko-pop
 * Track Funko Pop
 */
router.post('/track-funko-pop', async (req, res) => {
  try {
    const { userId, characterName, series, releaseYear, boxCondition, rarity, purchasePrice } = req.body;
    
    if (!userId || !characterName || !series) {
      return res.status(400).json({ error: 'userId, characterName, and series are required' });
    }

    const result = await productService.trackFunkoPop(userId, characterName, series, releaseYear, boxCondition, rarity, purchasePrice);
    res.json(result);
  } catch (error) {
    console.error('Error tracking Funko Pop:', error);
    res.status(500).json({ error: 'Failed to track Funko Pop' });
  }
});

/**
 * GET /api/phase8/video-games
 * Get video games
 */
router.get('/video-games', async (req, res) => {
  try {
    const { limit = 20, offset = 0, platform, title } = req.query;
    const games = await productService.getVideoGames(parseInt(limit), parseInt(offset), { platform, title });
    res.json(games);
  } catch (error) {
    console.error('Error fetching video games:', error);
    res.status(500).json({ error: 'Failed to fetch video games' });
  }
});

/**
 * POST /api/phase8/track-video-game
 * Track video game
 */
router.post('/track-video-game', async (req, res) => {
  try {
    const { userId, title, platform, releaseYear, condition, boxCondition, purchasePrice } = req.body;
    
    if (!userId || !title || !platform) {
      return res.status(400).json({ error: 'userId, title, and platform are required' });
    }

    const result = await productService.trackVideoGame(userId, title, platform, releaseYear, condition, boxCondition, purchasePrice);
    res.json(result);
  } catch (error) {
    console.error('Error tracking video game:', error);
    res.status(500).json({ error: 'Failed to track video game' });
  }
});

/**
 * GET /api/phase8/product-expansion-stats
 * Get product expansion statistics
 */
router.get('/product-expansion-stats', async (req, res) => {
  try {
    const stats = await productService.getProductExpansionStats();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching product expansion stats:', error);
    res.status(500).json({ error: 'Failed to fetch product expansion stats' });
  }
});

export default router;
