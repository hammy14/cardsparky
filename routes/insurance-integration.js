/**
 * Insurance Integration Routes
 * Handles collectibles insurance partnerships, quotes, coverage options, and claims
 * Tasks: 1285-1287
 */

const express = require('express');
const router = express.Router();
const InsuranceIntegrationService = require('../src/services/insuranceIntegrationService');
const { authenticate } = require('../middleware/auth');

// Get insurance partners
router.get('/partners', async (req, res) => {
  try {
    const partners = await InsuranceIntegrationService.getInsurancePartners();
    res.json(partners);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get insurance partner by ID
router.get('/partners/:partnerId', async (req, res) => {
  try {
    const partner = await InsuranceIntegrationService.getInsurancePartner(req.params.partnerId);
    if (!partner) {
      return res.status(404).json({ error: 'Partner not found' });
    }
    res.json(partner);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Create quote
router.post('/quotes', authenticate, async (req, res) => {
  try {
    const quote = await InsuranceIntegrationService.createQuote(req.user.id, req.body);
    res.status(201).json(quote);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get quote
router.get('/quotes/:quoteId', async (req, res) => {
  try {
    const quote = await InsuranceIntegrationService.getQuote(req.params.quoteId);
    if (!quote) {
      return res.status(404).json({ error: 'Quote not found' });
    }
    res.json(quote);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get user quotes
router.get('/user/quotes', authenticate, async (req, res) => {
  try {
    const limit = req.query.limit || 50;
    const offset = req.query.offset || 0;
    const quotes = await InsuranceIntegrationService.getUserQuotes(req.user.id, limit, offset);
    res.json(quotes);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Accept quote and create policy
router.post('/quotes/:quoteId/accept', authenticate, async (req, res) => {
  try {
    const policy = await InsuranceIntegrationService.acceptQuote(req.params.quoteId);
    res.status(201).json(policy);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get policy
router.get('/policies/:policyId', async (req, res) => {
  try {
    const policy = await InsuranceIntegrationService.getPolicy(req.params.policyId);
    if (!policy) {
      return res.status(404).json({ error: 'Policy not found' });
    }
    res.json(policy);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get user policies
router.get('/user/policies', authenticate, async (req, res) => {
  try {
    const limit = req.query.limit || 50;
    const offset = req.query.offset || 0;
    const policies = await InsuranceIntegrationService.getUserPolicies(req.user.id, limit, offset);
    res.json(policies);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get coverage options
router.get('/coverage-options/:partnerId', async (req, res) => {
  try {
    const options = await InsuranceIntegrationService.getCoverageOptions(req.params.partnerId);
    res.json(options);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get all coverage options
router.get('/coverage-options', async (req, res) => {
  try {
    const options = await InsuranceIntegrationService.getAllCoverageOptions();
    res.json(options);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Add coverage to policy
router.post('/policies/:policyId/coverage', authenticate, async (req, res) => {
  try {
    const coverage = await InsuranceIntegrationService.addCoverageToPolicy(
      req.params.policyId,
      req.body.coverageOptionId
    );
    res.status(201).json(coverage);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get policy coverages
router.get('/policies/:policyId/coverage', async (req, res) => {
  try {
    const coverages = await InsuranceIntegrationService.getPolicyCoverages(req.params.policyId);
    res.json(coverages);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Create claim
router.post('/claims', authenticate, async (req, res) => {
  try {
    const claim = await InsuranceIntegrationService.createClaim(req.user.id, req.body);
    res.status(201).json(claim);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get claim
router.get('/claims/:claimId', async (req, res) => {
  try {
    const claim = await InsuranceIntegrationService.getClaim(req.params.claimId);
    if (!claim) {
      return res.status(404).json({ error: 'Claim not found' });
    }
    res.json(claim);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get user claims
router.get('/user/claims', authenticate, async (req, res) => {
  try {
    const limit = req.query.limit || 50;
    const offset = req.query.offset || 0;
    const claims = await InsuranceIntegrationService.getUserClaims(req.user.id, limit, offset);
    res.json(claims);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update claim status
router.put('/claims/:claimId/status', authenticate, async (req, res) => {
  try {
    const claim = await InsuranceIntegrationService.updateClaimStatus(
      req.params.claimId,
      req.body.status,
      req.body.notes
    );
    res.json(claim);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Add claim document
router.post('/claims/:claimId/documents', authenticate, async (req, res) => {
  try {
    const document = await InsuranceIntegrationService.addClaimDocument(req.params.claimId, req.body);
    res.status(201).json(document);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get claim documents
router.get('/claims/:claimId/documents', async (req, res) => {
  try {
    const documents = await InsuranceIntegrationService.getClaimDocuments(req.params.claimId);
    res.json(documents);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update policy collection value
router.put('/policies/:policyId/collection-value', authenticate, async (req, res) => {
  try {
    const policy = await InsuranceIntegrationService.updatePolicyCollectionValue(
      req.params.policyId,
      req.body.newValue
    );
    res.json(policy);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Renew policy
router.post('/policies/:policyId/renew', authenticate, async (req, res) => {
  try {
    const newPolicy = await InsuranceIntegrationService.renewPolicy(req.params.policyId);
    res.status(201).json(newPolicy);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
