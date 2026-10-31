/**
 * Promotions API Routes
 * Task 1206: Promoted listings management
 */

import express from 'express';
import PromotionService from '../src/services/promotionService.js';

const router = express.Router();
const promotionService = new PromotionService();

/**
 * Initialize promotion service with database config
 */
export function initializePromotionRoutes(dbConfig) {
  promotionService.initialize(dbConfig);
}

/**
 * GET /api/promotions/packages
 * Get promotion packages
 */
router.get('/packages', async (req, res) => {
  try {
    const { activeOnly = true } = req.query;
    const packages = await promotionService.getPromotionPackages(activeOnly === 'true');
    res.json(packages);
  } catch (error) {
    console.error('Error fetching packages:', error);
    res.status(500).json({ error: 'Failed to fetch packages' });
  }
});

/**
 * GET /api/promotions/listings
 * Get seller's promoted listings
 */
router.get('/listings', async (req, res) => {
  try {
    const { sellerId, status } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const listings = await promotionService.getSellerPromotedListings(parseInt(sellerId), status);
    res.json(listings);
  } catch (error) {
    console.error('Error fetching promoted listings:', error);
    res.status(500).json({ error: 'Failed to fetch promoted listings' });
  }
});

/**
 * POST /api/promotions/create
 * Create promoted listing
 */
router.post('/create', async (req, res) => {
  try {
    const { sellerId, listingId, packageId, promotionType = 'featured' } = req.body;

    if (!sellerId || !listingId || !packageId) {
      return res.status(400).json({ error: 'Seller ID, listing ID, and package ID are required' });
    }

    const result = await promotionService.createPromotedListing(
      parseInt(sellerId),
      parseInt(listingId),
      parseInt(packageId),
      promotionType
    );

    res.status(201).json(result);
  } catch (error) {
    console.error('Error creating promoted listing:', error);
    res.status(500).json({ error: error.message || 'Failed to create promoted listing' });
  }
});

/**
 * PUT /api/promotions/:promotedListingId/status
 * Update promotion status
 */
router.put('/:promotedListingId/status', async (req, res) => {
  try {
    const { promotedListingId } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ error: 'Status is required' });
    }

    const result = await promotionService.updatePromotionStatus(parseInt(promotedListingId), status);

    if (!result.success) {
      return res.status(404).json({ error: 'Promotion not found' });
    }

    res.json({ message: 'Promotion status updated' });
  } catch (error) {
    console.error('Error updating promotion status:', error);
    res.status(500).json({ error: 'Failed to update promotion status' });
  }
});

/**
 * PUT /api/promotions/:promotedListingId/cancel
 * Cancel promotion
 */
router.put('/:promotedListingId/cancel', async (req, res) => {
  try {
    const { promotedListingId } = req.params;
    const result = await promotionService.updatePromotionStatus(parseInt(promotedListingId), 'cancelled');

    if (!result.success) {
      return res.status(404).json({ error: 'Promotion not found' });
    }

    res.json({ message: 'Promotion cancelled' });
  } catch (error) {
    console.error('Error cancelling promotion:', error);
    res.status(500).json({ error: 'Failed to cancel promotion' });
  }
});

/**
 * POST /api/promotions/analytics
 * Record promotion analytics
 */
router.post('/analytics', async (req, res) => {
  try {
    const { promotedListingId, sellerId, analyticsData } = req.body;

    if (!promotedListingId || !sellerId) {
      return res.status(400).json({ error: 'Promoted listing ID and seller ID are required' });
    }

    const result = await promotionService.recordAnalytics(
      parseInt(promotedListingId),
      parseInt(sellerId),
      analyticsData
    );

    res.json(result);
  } catch (error) {
    console.error('Error recording analytics:', error);
    res.status(500).json({ error: 'Failed to record analytics' });
  }
});

/**
 * GET /api/promotions/:promotedListingId/analytics
 * Get promotion analytics
 */
router.get('/:promotedListingId/analytics', async (req, res) => {
  try {
    const { promotedListingId } = req.params;
    const { days = 30 } = req.query;

    const analytics = await promotionService.getPromotionAnalytics(parseInt(promotedListingId), parseInt(days));
    res.json(analytics);
  } catch (error) {
    console.error('Error fetching analytics:', error);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

/**
 * POST /api/promotions/campaigns
 * Create promotion campaign
 */
router.post('/campaigns', async (req, res) => {
  try {
    const { sellerId, campaignData } = req.body;

    if (!sellerId || !campaignData) {
      return res.status(400).json({ error: 'Seller ID and campaign data are required' });
    }

    const result = await promotionService.createCampaign(parseInt(sellerId), campaignData);
    res.status(201).json(result);
  } catch (error) {
    console.error('Error creating campaign:', error);
    res.status(500).json({ error: 'Failed to create campaign' });
  }
});

/**
 * GET /api/promotions/campaigns
 * Get seller campaigns
 */
router.get('/campaigns', async (req, res) => {
  try {
    const { sellerId, status } = req.query;

    if (!sellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    const campaigns = await promotionService.getSellerCampaigns(parseInt(sellerId), status);
    res.json(campaigns);
  } catch (error) {
    console.error('Error fetching campaigns:', error);
    res.status(500).json({ error: 'Failed to fetch campaigns' });
  }
});

/**
 * PUT /api/promotions/campaigns/:campaignId/status
 * Update campaign status
 */
router.put('/campaigns/:campaignId/status', async (req, res) => {
  try {
    const { campaignId } = req.params;
    const { status, startDate, endDate } = req.body;

    if (!status) {
      return res.status(400).json({ error: 'Status is required' });
    }

    const result = await promotionService.updateCampaignStatus(
      parseInt(campaignId),
      status,
      startDate,
      endDate
    );

    if (!result.success) {
      return res.status(404).json({ error: 'Campaign not found' });
    }

    res.json({ message: 'Campaign status updated' });
  } catch (error) {
    console.error('Error updating campaign status:', error);
    res.status(500).json({ error: 'Failed to update campaign status' });
  }
});

/**
 * POST /api/promotions/campaigns/:campaignId/listings
 * Add listing to campaign
 */
router.post('/campaigns/:campaignId/listings', async (req, res) => {
  try {
    const { campaignId } = req.params;
    const { promotedListingId } = req.body;

    if (!promotedListingId) {
      return res.status(400).json({ error: 'Promoted listing ID is required' });
    }

    const result = await promotionService.addListingToCampaign(
      parseInt(campaignId),
      parseInt(promotedListingId)
    );

    res.json(result);
  } catch (error) {
    console.error('Error adding listing to campaign:', error);
    res.status(500).json({ error: 'Failed to add listing to campaign' });
  }
});

/**
 * GET /api/promotions/campaigns/:campaignId/analytics
 * Get campaign analytics
 */
router.get('/campaigns/:campaignId/analytics', async (req, res) => {
  try {
    const { campaignId } = req.params;
    const analytics = await promotionService.getCampaignAnalytics(parseInt(campaignId));

    if (!analytics) {
      return res.status(404).json({ error: 'Campaign not found' });
    }

    res.json(analytics);
  } catch (error) {
    console.error('Error fetching campaign analytics:', error);
    res.status(500).json({ error: 'Failed to fetch campaign analytics' });
  }
});

export default router;
