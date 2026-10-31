/**
 * Email Marketing Automation Service
 * Task 1322: Email marketing automation
 */

class EmailMarketingService {
  constructor() {
    this.campaigns = new Map();
    this.subscribers = new Map();
    this.templates = new Map();
    this.automations = new Map();
    this.analytics = new Map();
  }

  /**
   * Subscribe user to email list
   */
  async subscribeUser(email, options = {}) {
    if (!this._validateEmail(email)) {
      throw new Error('Invalid email address');
    }

    const subscriber = {
      email,
      subscribedAt: new Date().toISOString(),
      status: 'active',
      preferences: {
        marketing: options.marketing !== false,
        promotions: options.promotions !== false,
        newsletter: options.newsletter !== false,
        productUpdates: options.productUpdates !== false
      },
      tags: options.tags || [],
      metadata: options.metadata || {}
    };

    this.subscribers.set(email, subscriber);

    // Send confirmation email
    await this._sendConfirmationEmail(email);

    return subscriber;
  }

  /**
   * Unsubscribe user
   */
  async unsubscribeUser(email) {
    const subscriber = this.subscribers.get(email);
    if (subscriber) {
      subscriber.status = 'unsubscribed';
      subscriber.unsubscribedAt = new Date().toISOString();
      this.subscribers.set(email, subscriber);
    }
    return subscriber;
  }

  /**
   * Update subscriber preferences
   */
  updateSubscriberPreferences(email, preferences) {
    const subscriber = this.subscribers.get(email);
    if (!subscriber) {
      throw new Error('Subscriber not found');
    }

    subscriber.preferences = {
      ...subscriber.preferences,
      ...preferences
    };

    this.subscribers.set(email, subscriber);
    return subscriber;
  }

  /**
   * Create email template
   */
  createTemplate(templateId, template) {
    const emailTemplate = {
      id: templateId,
      name: template.name,
      subject: template.subject,
      htmlContent: template.htmlContent,
      textContent: template.textContent,
      variables: template.variables || [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.templates.set(templateId, emailTemplate);
    return emailTemplate;
  }

  /**
   * Get template
   */
  getTemplate(templateId) {
    return this.templates.get(templateId);
  }

  /**
   * Create email campaign
   */
  createCampaign(campaignId, campaign) {
    const newCampaign = {
      id: campaignId,
      name: campaign.name,
      subject: campaign.subject,
      templateId: campaign.templateId,
      recipientSegment: campaign.recipientSegment || 'all',
      status: 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      scheduledFor: campaign.scheduledFor || null,
      sentAt: null,
      stats: {
        sent: 0,
        opened: 0,
        clicked: 0,
        bounced: 0,
        unsubscribed: 0
      }
    };

    this.campaigns.set(campaignId, newCampaign);
    return newCampaign;
  }

  /**
   * Schedule campaign
   */
  scheduleCampaign(campaignId, scheduledFor) {
    const campaign = this.campaigns.get(campaignId);
    if (!campaign) {
      throw new Error('Campaign not found');
    }

    campaign.status = 'scheduled';
    campaign.scheduledFor = scheduledFor;
    this.campaigns.set(campaignId, campaign);

    return campaign;
  }

  /**
   * Send campaign
   */
  async sendCampaign(campaignId) {
    const campaign = this.campaigns.get(campaignId);
    if (!campaign) {
      throw new Error('Campaign not found');
    }

    const template = this.templates.get(campaign.templateId);
    if (!template) {
      throw new Error('Template not found');
    }

    // Get recipients based on segment
    const recipients = this._getRecipients(campaign.recipientSegment);

    // Send emails
    let sent = 0;
    for (const email of recipients) {
      try {
        await this._sendEmail(email, template, campaign);
        sent++;
      } catch (error) {
        console.error(`Failed to send email to ${email}:`, error);
      }
    }

    campaign.status = 'sent';
    campaign.sentAt = new Date().toISOString();
    campaign.stats.sent = sent;
    this.campaigns.set(campaignId, campaign);

    return {
      campaignId,
      sent,
      total: recipients.length
    };
  }

  /**
   * Get recipients for segment
   */
  _getRecipients(segment) {
    const recipients = [];

    this.subscribers.forEach((subscriber, email) => {
      if (subscriber.status !== 'active') return;

      if (segment === 'all') {
        recipients.push(email);
      } else if (segment === 'marketing' && subscriber.preferences.marketing) {
        recipients.push(email);
      } else if (segment === 'promotions' && subscriber.preferences.promotions) {
        recipients.push(email);
      } else if (segment === 'newsletter' && subscriber.preferences.newsletter) {
        recipients.push(email);
      } else if (segment === 'productUpdates' && subscriber.preferences.productUpdates) {
        recipients.push(email);
      }
    });

    return recipients;
  }

  /**
   * Send email
   */
  async _sendEmail(email, template, campaign) {
    // In production, this would integrate with email service provider
    // For now, we'll simulate the send
    const emailRecord = {
      to: email,
      subject: campaign.subject,
      templateId: template.id,
      campaignId: campaign.id,
      sentAt: new Date().toISOString(),
      status: 'sent',
      trackingId: this._generateTrackingId()
    };

    // Store email record for analytics
    const analyticsKey = `${campaign.id}_${email}`;
    this.analytics.set(analyticsKey, {
      ...emailRecord,
      opened: false,
      clicked: false,
      links: []
    });

    return emailRecord;
  }

  /**
   * Send confirmation email
   */
  async _sendConfirmationEmail(email) {
    // Simulate sending confirmation email
    return {
      to: email,
      subject: 'Confirm your subscription to CardSparky',
      status: 'sent'
    };
  }

  /**
   * Create automation workflow
   */
  createAutomation(automationId, automation) {
    const newAutomation = {
      id: automationId,
      name: automation.name,
      trigger: automation.trigger, // e.g., 'user_signup', 'abandoned_cart'
      actions: automation.actions || [],
      enabled: automation.enabled !== false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.automations.set(automationId, newAutomation);
    return newAutomation;
  }

  /**
   * Trigger automation
   */
  async triggerAutomation(automationId, userData) {
    const automation = this.automations.get(automationId);
    if (!automation || !automation.enabled) {
      throw new Error('Automation not found or disabled');
    }

    const results = [];

    for (const action of automation.actions) {
      try {
        const result = await this._executeAction(action, userData);
        results.push(result);
      } catch (error) {
        console.error(`Failed to execute action ${action.type}:`, error);
        results.push({ type: action.type, status: 'failed', error: error.message });
      }
    }

    return {
      automationId,
      userData,
      results
    };
  }

  /**
   * Execute automation action
   */
  async _executeAction(action, userData) {
    switch (action.type) {
      case 'send_email':
        return await this._sendAutomationEmail(action, userData);
      case 'add_tag':
        return this._addTag(userData.email, action.tag);
      case 'update_preference':
        return this._updatePreference(userData.email, action.preference, action.value);
      case 'delay':
        return await this._delay(action.duration);
      default:
        throw new Error(`Unknown action type: ${action.type}`);
    }
  }

  /**
   * Send automation email
   */
  async _sendAutomationEmail(action, userData) {
    const template = this.templates.get(action.templateId);
    if (!template) {
      throw new Error('Template not found');
    }

    return {
      type: 'send_email',
      status: 'sent',
      to: userData.email,
      templateId: action.templateId
    };
  }

  /**
   * Add tag to subscriber
   */
  _addTag(email, tag) {
    const subscriber = this.subscribers.get(email);
    if (subscriber && !subscriber.tags.includes(tag)) {
      subscriber.tags.push(tag);
      this.subscribers.set(email, subscriber);
    }

    return {
      type: 'add_tag',
      status: 'success',
      tag
    };
  }

  /**
   * Update subscriber preference
   */
  _updatePreference(email, preference, value) {
    const subscriber = this.subscribers.get(email);
    if (subscriber) {
      subscriber.preferences[preference] = value;
      this.subscribers.set(email, subscriber);
    }

    return {
      type: 'update_preference',
      status: 'success',
      preference,
      value
    };
  }

  /**
   * Delay action
   */
  async _delay(duration) {
    return new Promise(resolve => {
      setTimeout(() => {
        resolve({
          type: 'delay',
          status: 'completed',
          duration
        });
      }, duration);
    });
  }

  /**
   * Track email open
   */
  trackEmailOpen(trackingId) {
    for (const [key, record] of this.analytics.entries()) {
      if (record.trackingId === trackingId) {
        record.opened = true;
        record.openedAt = new Date().toISOString();
        this.analytics.set(key, record);
        return record;
      }
    }
    return null;
  }

  /**
   * Track link click
   */
  trackLinkClick(trackingId, linkUrl) {
    for (const [key, record] of this.analytics.entries()) {
      if (record.trackingId === trackingId) {
        record.clicked = true;
        record.clickedAt = new Date().toISOString();
        record.links.push({
          url: linkUrl,
          clickedAt: new Date().toISOString()
        });
        this.analytics.set(key, record);
        return record;
      }
    }
    return null;
  }

  /**
   * Get campaign analytics
   */
  getCampaignAnalytics(campaignId) {
    const campaign = this.campaigns.get(campaignId);
    if (!campaign) {
      throw new Error('Campaign not found');
    }

    let opened = 0;
    let clicked = 0;

    for (const [key, record] of this.analytics.entries()) {
      if (record.campaignId === campaignId) {
        if (record.opened) opened++;
        if (record.clicked) clicked++;
      }
    }

    return {
      campaignId,
      sent: campaign.stats.sent,
      opened,
      clicked,
      openRate: campaign.stats.sent > 0 ? (opened / campaign.stats.sent * 100).toFixed(2) + '%' : '0%',
      clickRate: campaign.stats.sent > 0 ? (clicked / campaign.stats.sent * 100).toFixed(2) + '%' : '0%'
    };
  }

  /**
   * Validate email address
   */
  _validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Generate tracking ID
   */
  _generateTrackingId() {
    return `track_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get all campaigns
   */
  getAllCampaigns() {
    return Array.from(this.campaigns.values());
  }

  /**
   * Get all subscribers
   */
  getAllSubscribers() {
    return Array.from(this.subscribers.values());
  }

  /**
   * Get subscriber count
   */
  getSubscriberCount() {
    let count = 0;
    this.subscribers.forEach(subscriber => {
      if (subscriber.status === 'active') count++;
    });
    return count;
  }
}

export default new EmailMarketingService();
