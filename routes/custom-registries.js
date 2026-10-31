/**
 * Custom Registry Routes
 * Handles custom registry creation, management, and sharing
 * Tasks: 1263-1264
 */

const express = require('express');
const router = express.Router();
const CustomRegistryService = require('../src/services/customRegistryService');
const { authenticate } = require('../middleware/auth');

// Create registry
router.post('/', authenticate, async (req, res) => {
  try {
    const registry = await CustomRegistryService.createRegistry(req.user.id, req.body);
    res.status(201).json(registry);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get user's registries
router.get('/', authenticate, async (req, res) => {
  try {
    const registries = await CustomRegistryService.getUserRegistries(req.user.id);
    res.json(registries);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get registry by ID
router.get('/:registryId', async (req, res) => {
  try {
    const registry = await CustomRegistryService.getRegistry(req.params.registryId);
    if (!registry) {
      return res.status(404).json({ error: 'Registry not found' });
    }
    res.json(registry);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update registry
router.put('/:registryId', authenticate, async (req, res) => {
  try {
    const registry = await CustomRegistryService.updateRegistry(req.params.registryId, req.body);
    res.json(registry);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Delete registry
router.delete('/:registryId', authenticate, async (req, res) => {
  try {
    await CustomRegistryService.deleteRegistry(req.params.registryId);
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Add card to registry
router.post('/:registryId/cards', authenticate, async (req, res) => {
  try {
    const card = await CustomRegistryService.addCardToRegistry(req.params.registryId, req.body);
    res.status(201).json(card);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get registry entries
router.get('/:registryId/cards', async (req, res) => {
  try {
    const entries = await CustomRegistryService.getRegistryEntries(req.params.registryId);
    res.json(entries);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Remove card from registry
router.delete('/:registryId/cards/:entryId', authenticate, async (req, res) => {
  try {
    await CustomRegistryService.removeCardFromRegistry(req.params.entryId);
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get registry statistics
router.get('/:registryId/stats', async (req, res) => {
  try {
    const stats = await CustomRegistryService.getRegistryStats(req.params.registryId);
    res.json(stats);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Share registry
router.post('/:registryId/share', authenticate, async (req, res) => {
  try {
    const share = await CustomRegistryService.shareRegistry(
      req.params.registryId,
      req.body.sharedWithUserId,
      req.body.accessLevel
    );
    res.status(201).json(share);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get shared registries
router.get('/shared/list', authenticate, async (req, res) => {
  try {
    const registries = await CustomRegistryService.getSharedRegistries(req.user.id);
    res.json(registries);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get registry shares
router.get('/:registryId/shares', authenticate, async (req, res) => {
  try {
    const shares = await CustomRegistryService.getRegistryShares(req.params.registryId);
    res.json(shares);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Revoke share
router.delete('/shares/:shareId', authenticate, async (req, res) => {
  try {
    await CustomRegistryService.revokeShare(req.params.shareId);
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Create public link
router.post('/:registryId/public-link', authenticate, async (req, res) => {
  try {
    const link = await CustomRegistryService.createPublicLink(req.params.registryId);
    res.status(201).json(link);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get registry by public link
router.get('/public/:linkId', async (req, res) => {
  try {
    const registry = await CustomRegistryService.getRegistryByPublicLink(req.params.linkId);
    if (!registry) {
      return res.status(404).json({ error: 'Registry not found or link expired' });
    }
    res.json(registry);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Duplicate registry
router.post('/:registryId/duplicate', authenticate, async (req, res) => {
  try {
    const newRegistry = await CustomRegistryService.duplicateRegistry(req.params.registryId, req.user.id);
    res.status(201).json(newRegistry);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
