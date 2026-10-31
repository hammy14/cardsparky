/**
 * Vault Integration Routes
 * Handles vault/storage partnerships with PSA Vault and Fanatics Collect
 * Tasks: 1294-1297
 */

const express = require('express');
const router = express.Router();
const VaultIntegrationService = require('../src/services/vaultIntegrationService');
const { authenticate } = require('../middleware/auth');

// Create vault account
router.post('/accounts', authenticate, async (req, res) => {
  try {
    const account = await VaultIntegrationService.createVaultAccount(req.user.id, req.body);
    res.status(201).json(account);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get vault account
router.get('/accounts/:accountId', async (req, res) => {
  try {
    const account = await VaultIntegrationService.getVaultAccount(req.params.accountId);
    if (!account) {
      return res.status(404).json({ error: 'Vault account not found' });
    }
    res.json(account);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get user vault accounts
router.get('/user/accounts', authenticate, async (req, res) => {
  try {
    const accounts = await VaultIntegrationService.getUserVaultAccounts(req.user.id);
    res.json(accounts);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Add card to vault
router.post('/accounts/:accountId/cards', authenticate, async (req, res) => {
  try {
    const card = await VaultIntegrationService.addCardToVault(req.params.accountId, req.body);
    res.status(201).json(card);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get vault cards
router.get('/accounts/:accountId/cards', async (req, res) => {
  try {
    const limit = req.query.limit || 100;
    const offset = req.query.offset || 0;
    const cards = await VaultIntegrationService.getVaultCards(req.params.accountId, limit, offset);
    res.json(cards);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get vault value history
router.get('/accounts/:accountId/value-history', async (req, res) => {
  try {
    const days = req.query.days || 30;
    const history = await VaultIntegrationService.getVaultValueHistory(req.params.accountId, days);
    res.json(history);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get vault statistics
router.get('/accounts/:accountId/stats', async (req, res) => {
  try {
    const stats = await VaultIntegrationService.getVaultStats(req.params.accountId);
    res.json(stats);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Create send to vault request
router.post('/send-to-vault', authenticate, async (req, res) => {
  try {
    const request = await VaultIntegrationService.createSendToVaultRequest(req.user.id, req.body);
    res.status(201).json(request);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get send to vault request
router.get('/send-to-vault/:requestId', async (req, res) => {
  try {
    const request = await VaultIntegrationService.getSendToVaultRequest(req.params.requestId);
    if (!request) {
      return res.status(404).json({ error: 'Send to vault request not found' });
    }
    res.json(request);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get user send to vault requests
router.get('/user/send-to-vault', authenticate, async (req, res) => {
  try {
    const requests = await VaultIntegrationService.getUserSendToVaultRequests(req.user.id);
    res.json(requests);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update send to vault request status
router.put('/send-to-vault/:requestId/status', authenticate, async (req, res) => {
  try {
    const request = await VaultIntegrationService.updateSendToVaultStatus(
      req.params.requestId,
      req.body.status,
      req.body.trackingNumber
    );
    res.json(request);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Remove card from vault
router.delete('/cards/:cardId', authenticate, async (req, res) => {
  try {
    await VaultIntegrationService.removeCardFromVault(req.params.cardId);
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get vault providers
router.get('/providers', async (req, res) => {
  try {
    const providers = await VaultIntegrationService.getVaultProviders();
    res.json(providers);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get total vault value
router.get('/user/total-value', authenticate, async (req, res) => {
  try {
    const totalValue = await VaultIntegrationService.getTotalVaultValue(req.user.id);
    res.json({ totalValue });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
