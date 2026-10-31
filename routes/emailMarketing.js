/**
 * Email Marketing Routes
 * Task 1322: Email marketing automation routes
 */

import express from 'express';
import emailMarketingService from '../src/services/emailMarketingService.js';

const router = express.Router();

/**
 * POST /api/email/subscribe
 * Subscribe user to email list
 */
router.post('/subscribe', async (req, res) => {
  try {
    const { email, preferences } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const subscriber = await emailMarketingService.subscribeUser(email, preferences);
    res.json({ success: true, subscriber });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/email/unsubscribe
 * Unsubscribe user from email list
 */
router.post('/unsubscribe', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const subscriber = await emailMarketingService.unsubscribeUser(email);
    res.json({ success: true, subscriber });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * PUT /api/email/preferences
 * Update subscriber preferences
 */
router.put('/preferences', async (req, res) => {
  try {
    const { email, preferences } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const subscriber = emailMarketingService.updateSubscriberPreferences(email, preferences);
    res.json({ success: true, subscriber });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/email/templates
 * Create email template
 */
router.post('/templates', async (req, res) => {
  try {
    const { name, subject, htmlContent, textContent, variables } = req.body;

    if (!name || !subject) {
      return res.status(400).json({ error: 'Name and subject are required' });
    }

    const template = emailMarketingService.createTemplate(`template_${Date.now()}`, {
      name,
      subject,
      htmlContent,
      textContent,
      variables
    });

    res.json({ success: true, template });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/email/templates/:templateId
 * Get email template
 */
router.get('/templates/:templateId', (req, res) => {
  try {
    const template = emailMarketingService.getTemplate(req.params.templateId);

    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }

    res.json({ success: true, template });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/email/campaigns
 * Create email campaign
 */
router.post('/campaigns', async (req, res) => {
  try {
    const { name, subject, templateId, recipientSegment } = req.body;

    if (!name || !subject || !templateId) {
      return res.status(400).json({ error: 'Name, subject, and templateId are required' });
    }

    const campaign = emailMarketingService.createCampaign(`campaign_${Date.now()}`, {
      name,
      subject,
      templateId,
      recipientSegment
    });

    res.json({ success: true, campaign });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/email/campaigns
 * Get all campaigns
 */
router.get('/campaigns', (req, res) => {
  try {
    const campaigns = emailMarketingService.getAllCampaigns();
    res.json({ success: true, campaigns });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/email/campaigns/:campaignId/schedule
 * Schedule campaign
 */
router.post('/campaigns/:campaignId/schedule', async (req, res) => {
  try {
    const { scheduledFor } = req.body;

    if (!scheduledFor) {
      return res.status(400).json({ error: 'scheduledFor is required' });
    }

    const campaign = emailMarketingService.scheduleCampaign(req.params.campaignId, scheduledFor);
    res.json({ success: true, campaign });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/email/campaigns/:campaignId/send
 * Send campaign
 */
router.post('/campaigns/:campaignId/send', async (req, res) => {
  try {
    const result = await emailMarketingService.sendCampaign(req.params.campaignId);
    res.json({ success: true, result });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/email/campaigns/:campaignId/analytics
 * Get campaign analytics
 */
router.get('/campaigns/:campaignId/analytics', (req, res) => {
  try {
    const analytics = emailMarketingService.getCampaignAnalytics(req.params.campaignId);
    res.json({ success: true, analytics });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/email/automations
 * Create automation workflow
 */
router.post('/automations', async (req, res) => {
  try {
    const { name, trigger, actions } = req.body;

    if (!name || !trigger) {
      return res.status(400).json({ error: 'Name and trigger are required' });
    }

    const automation = emailMarketingService.createAutomation(`automation_${Date.now()}`, {
      name,
      trigger,
      actions
    });

    res.json({ success: true, automation });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/email/automations/:automationId/trigger
 * Trigger automation
 */
router.post('/automations/:automationId/trigger', async (req, res) => {
  try {
    const { userData } = req.body;

    if (!userData) {
      return res.status(400).json({ error: 'userData is required' });
    }

    const result = await emailMarketingService.triggerAutomation(req.params.automationId, userData);
    res.json({ success: true, result });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/email/subscribers
 * Get all subscribers
 */
router.get('/subscribers', (req, res) => {
  try {
    const subscribers = emailMarketingService.getAllSubscribers();
    res.json({ success: true, subscribers });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/email/subscribers/count
 * Get subscriber count
 */
router.get('/subscribers/count', (req, res) => {
  try {
    const count = emailMarketingService.getSubscriberCount();
    res.json({ success: true, count });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/email/track/open
 * Track email open
 */
router.post('/track/open', (req, res) => {
  try {
    const { trackingId } = req.body;

    if (!trackingId) {
      return res.status(400).json({ error: 'trackingId is required' });
    }

    const record = emailMarketingService.trackEmailOpen(trackingId);
    res.json({ success: true, record });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/email/track/click
 * Track link click
 */
router.post('/track/click', (req, res) => {
  try {
    const { trackingId, linkUrl } = req.body;

    if (!trackingId || !linkUrl) {
      return res.status(400).json({ error: 'trackingId and linkUrl are required' });
    }

    const record = emailMarketingService.trackLinkClick(trackingId, linkUrl);
    res.json({ success: true, record });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
