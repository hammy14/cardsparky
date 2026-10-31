/**
 * Shipping API Routes
 * Task 1197: Shipping label generation, carrier management, and tracking
 */

import express from 'express';
import ShippingService from '../src/services/shippingService.js';

const router = express.Router();
const shippingService = new ShippingService();

/**
 * Initialize shipping service with database config
 */
export function initializeShippingRoutes(dbConfig) {
  shippingService.initialize(dbConfig);
}

/**
 * GET /api/shipping/carriers
 * Get available shipping carriers
 */
router.get('/carriers', async (req, res) => {
  try {
    const carriers = await shippingService.getCarriers();
    res.json(carriers);
  } catch (error) {
    console.error('Error fetching carriers:', error);
    res.status(500).json({ error: 'Failed to fetch carriers' });
  }
});

/**
 * GET /api/shipping/rates
 * Get shipping rates for a shipment
 */
router.get('/rates', async (req, res) => {
  try {
    const { fromZip, toZip, weightOz, serviceType } = req.query;

    if (!fromZip || !toZip || !weightOz) {
      return res.status(400).json({ error: 'Missing required parameters' });
    }

    const rates = await shippingService.getShippingRates(
      fromZip,
      toZip,
      parseFloat(weightOz),
      serviceType
    );

    res.json(rates);
  } catch (error) {
    console.error('Error fetching rates:', error);
    res.status(500).json({ error: 'Failed to fetch shipping rates' });
  }
});

/**
 * POST /api/shipping/labels
 * Generate a shipping label
 */
router.post('/labels', async (req, res) => {
  try {
    const { orderId, carrierId, toAddress, weight } = req.body;

    if (!orderId || !carrierId || !toAddress) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const label = await shippingService.generateLabel(
      orderId,
      carrierId,
      toAddress,
      null,
      weight
    );

    res.status(201).json(label);
  } catch (error) {
    console.error('Error generating label:', error);
    res.status(500).json({ error: error.message || 'Failed to generate label' });
  }
});

/**
 * GET /api/shipping/labels/:labelId
 * Get label details
 */
router.get('/labels/:labelId', async (req, res) => {
  try {
    const { labelId } = req.params;
    const label = await shippingService.getLabel(labelId);

    if (!label) {
      return res.status(404).json({ error: 'Label not found' });
    }

    res.json(label);
  } catch (error) {
    console.error('Error fetching label:', error);
    res.status(500).json({ error: 'Failed to fetch label' });
  }
});

/**
 * GET /api/shipping/labels/:labelId/download
 * Download label PDF
 */
router.get('/labels/:labelId/download', async (req, res) => {
  try {
    const { labelId } = req.params;
    const pdfData = await shippingService.downloadLabel(labelId);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="label-${labelId}.pdf"`);
    res.send(pdfData);
  } catch (error) {
    console.error('Error downloading label:', error);
    res.status(500).json({ error: 'Failed to download label' });
  }
});

/**
 * POST /api/shipping/labels/:labelId/void
 * Void a shipping label
 */
router.post('/labels/:labelId/void', async (req, res) => {
  try {
    const { labelId } = req.params;
    const result = await shippingService.voidLabel(labelId);

    res.json(result);
  } catch (error) {
    console.error('Error voiding label:', error);
    res.status(500).json({ error: 'Failed to void label' });
  }
});

/**
 * GET /api/shipping/tracking/:labelId
 * Get tracking information for a label
 */
router.get('/tracking/:labelId', async (req, res) => {
  try {
    const { labelId } = req.params;
    const tracking = await shippingService.updateTracking(labelId);

    res.json(tracking);
  } catch (error) {
    console.error('Error fetching tracking:', error);
    res.status(500).json({ error: 'Failed to fetch tracking information' });
  }
});

/**
 * GET /api/shipping/tracking/:trackingNumber/:carrierId
 * Get tracking events for a shipment
 */
router.get('/tracking/:trackingNumber/:carrierId', async (req, res) => {
  try {
    const { trackingNumber, carrierId } = req.params;
    const events = await shippingService.getTracking(trackingNumber, carrierId);

    res.json(events);
  } catch (error) {
    console.error('Error fetching tracking events:', error);
    res.status(500).json({ error: 'Failed to fetch tracking events' });
  }
});

/**
 * POST /api/shipping/batches
 * Create a batch label generation job
 */
router.post('/batches', async (req, res) => {
  try {
    const { userId, orderIds } = req.body;

    if (!userId || !orderIds || orderIds.length === 0) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const batch = await shippingService.createLabelBatch(userId, orderIds);

    res.status(201).json(batch);
  } catch (error) {
    console.error('Error creating batch:', error);
    res.status(500).json({ error: 'Failed to create batch' });
  }
});

/**
 * GET /api/shipping/batches/:batchId
 * Get batch status
 */
router.get('/batches/:batchId', async (req, res) => {
  try {
    const { batchId } = req.params;
    const batch = await shippingService.getBatchStatus(batchId);

    if (!batch) {
      return res.status(404).json({ error: 'Batch not found' });
    }

    res.json(batch);
  } catch (error) {
    console.error('Error fetching batch:', error);
    res.status(500).json({ error: 'Failed to fetch batch' });
  }
});

/**
 * POST /api/shipping/rates/calculate
 * Calculate shipping rates for multiple carriers
 */
router.post('/rates/calculate', async (req, res) => {
  try {
    const { fromZip, toZip, weight, serviceType } = req.body;

    if (!fromZip || !toZip || !weight) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const rates = await shippingService.getShippingRates(
      fromZip,
      toZip,
      weight,
      serviceType
    );

    res.json(rates);
  } catch (error) {
    console.error('Error calculating rates:', error);
    res.status(500).json({ error: 'Failed to calculate rates' });
  }
});

export default router;
