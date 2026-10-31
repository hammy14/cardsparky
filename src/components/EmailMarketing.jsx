/**
 * Email Marketing Component
 * Task 1322: Email marketing automation UI
 */

import React, { useState, useEffect } from 'react';
import emailMarketingService from '../services/emailMarketingService';
import '../styles/emailMarketing.css';

const EmailMarketing = () => {
  const [activeTab, setActiveTab] = useState('campaigns');
  const [campaigns, setCampaigns] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [automations, setAutomations] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    setCampaigns(emailMarketingService.getAllCampaigns());
    setSubscribers(emailMarketingService.getAllSubscribers());
    setTemplates(Array.from(emailMarketingService.templates.values()));
    setAutomations(Array.from(emailMarketingService.automations.values()));
  };

  const handleOpenModal = (type) => {
    setModalType(type);
    setFormData({});
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setFormData({});
  };

  const handleFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleCreateCampaign = async () => {
    setLoading(true);
    try {
      const campaign = emailMarketingService.createCampaign(
        `campaign_${Date.now()}`,
        formData
      );
      setCampaigns([...campaigns, campaign]);
      setMessage('Campaign created successfully');
      handleCloseModal();
    } catch (error) {
      setMessage(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSendCampaign = async (campaignId) => {
    setLoading(true);
    try {
      const result = await emailMarketingService.sendCampaign(campaignId);
      setMessage(`Campaign sent to ${result.sent} recipients`);
      loadData();
    } catch (error) {
      setMessage(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSubscribe = async () => {
    setLoading(true);
    try {
      await emailMarketingService.subscribeUser(formData.email, {
        marketing: formData.marketing,
        promotions: formData.promotions,
        newsletter: formData.newsletter
      });
      setMessage('Subscription successful');
      setSubscribers(emailMarketingService.getAllSubscribers());
      handleCloseModal();
    } catch (error) {
      setMessage(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTemplate = async () => {
    setLoading(true);
    try {
      const template = emailMarketingService.createTemplate(
        `template_${Date.now()}`,
        formData
      );
      setTemplates([...templates, template]);
      setMessage('Template created successfully');
      handleCloseModal();
    } catch (error) {
      setMessage(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAutomation = async () => {
    setLoading(true);
    try {
      const automation = emailMarketingService.createAutomation(
        `automation_${Date.now()}`,
        formData
      );
      setAutomations([...automations, automation]);
      setMessage('Automation created successfully');
      handleCloseModal();
    } catch (error) {
      setMessage(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleGetAnalytics = (campaignId) => {
    const analytics = emailMarketingService.getCampaignAnalytics(campaignId);
    setMessage(`Open Rate: ${analytics.openRate}, Click Rate: ${analytics.clickRate}`);
  };

  const renderCampaignsTab = () => (
    <div className="email-marketing-section">
      <div className="section-header">
        <h2>Email Campaigns</h2>
        <button
          className="btn btn-primary"
          onClick={() => handleOpenModal('campaign')}
        >
          Create Campaign
        </button>
      </div>

      <div className="campaigns-list">
        {campaigns.length === 0 ? (
          <p className="empty-state">No campaigns yet</p>
        ) : (
          campaigns.map(campaign => (
            <div key={campaign.id} className="campaign-card">
              <div className="campaign-header">
                <h3>{campaign.name}</h3>
                <span className={`status status-${campaign.status}`}>
                  {campaign.status}
                </span>
              </div>
              <p className="campaign-subject">Subject: {campaign.subject}</p>
              <div className="campaign-stats">
                <span>Sent: {campaign.stats.sent}</span>
                <span>Opened: {campaign.stats.opened}</span>
                <span>Clicked: {campaign.stats.clicked}</span>
              </div>
              <div className="campaign-actions">
                {campaign.status === 'draft' && (
                  <>
                    <button
                      className="btn btn-sm btn-primary"
                      onClick={() => handleSendCampaign(campaign.id)}
                    >
                      Send
                    </button>
                  </>
                )}
                {campaign.status === 'sent' && (
                  <button
                    className="btn btn-sm btn-secondary"
                    onClick={() => handleGetAnalytics(campaign.id)}
                  >
                    View Analytics
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );

  const renderSubscribersTab = () => (
    <div className="email-marketing-section">
      <div className="section-header">
        <h2>Subscribers</h2>
        <button
          className="btn btn-primary"
          onClick={() => handleOpenModal('subscriber')}
        >
          Add Subscriber
        </button>
      </div>

      <div className="subscribers-list">
        {subscribers.length === 0 ? (
          <p className="empty-state">No subscribers yet</p>
        ) : (
          <table className="subscribers-table">
            <thead>
              <tr>
                <th>Email</th>
                <th>Status</th>
                <th>Subscribed</th>
                <th>Preferences</th>
              </tr>
            </thead>
            <tbody>
              {subscribers.map(subscriber => (
                <tr key={subscriber.email}>
                  <td>{subscriber.email}</td>
                  <td>
                    <span className={`status status-${subscriber.status}`}>
                      {subscriber.status}
                    </span>
                  </td>
                  <td>{new Date(subscriber.subscribedAt).toLocaleDateString()}</td>
                  <td>
                    <div className="preferences">
                      {subscriber.preferences.marketing && <span className="pref-tag">Marketing</span>}
                      {subscriber.preferences.promotions && <span className="pref-tag">Promotions</span>}
                      {subscriber.preferences.newsletter && <span className="pref-tag">Newsletter</span>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="subscriber-stats">
        <p>Total Subscribers: {emailMarketingService.getSubscriberCount()}</p>
      </div>
    </div>
  );

  const renderTemplatesTab = () => (
    <div className="email-marketing-section">
      <div className="section-header">
        <h2>Email Templates</h2>
        <button
          className="btn btn-primary"
          onClick={() => handleOpenModal('template')}
        >
          Create Template
        </button>
      </div>

      <div className="templates-list">
        {templates.length === 0 ? (
          <p className="empty-state">No templates yet</p>
        ) : (
          templates.map(template => (
            <div key={template.id} className="template-card">
              <h3>{template.name}</h3>
              <p className="template-subject">Subject: {template.subject}</p>
              <p className="template-variables">
                Variables: {template.variables.join(', ') || 'None'}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );

  const renderAutomationsTab = () => (
    <div className="email-marketing-section">
      <div className="section-header">
        <h2>Automations</h2>
        <button
          className="btn btn-primary"
          onClick={() => handleOpenModal('automation')}
        >
          Create Automation
        </button>
      </div>

      <div className="automations-list">
        {automations.length === 0 ? (
          <p className="empty-state">No automations yet</p>
        ) : (
          automations.map(automation => (
            <div key={automation.id} className="automation-card">
              <h3>{automation.name}</h3>
              <p className="automation-trigger">Trigger: {automation.trigger}</p>
              <p className="automation-actions">
                Actions: {automation.actions.length}
              </p>
              <span className={`status status-${automation.enabled ? 'active' : 'inactive'}`}>
                {automation.enabled ? 'Enabled' : 'Disabled'}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );

  const renderModal = () => {
    if (!showModal) return null;

    return (
      <div className="modal-overlay" onClick={handleCloseModal}>
        <div className="modal-content" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <h2>
              {modalType === 'campaign' && 'Create Campaign'}
              {modalType === 'subscriber' && 'Add Subscriber'}
              {modalType === 'template' && 'Create Template'}
              {modalType === 'automation' && 'Create Automation'}
            </h2>
            <button className="close-btn" onClick={handleCloseModal}>×</button>
          </div>

          <div className="modal-body">
            {modalType === 'campaign' && (
              <>
                <div className="form-group">
                  <label>Campaign Name</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name || ''}
                    onChange={handleFormChange}
                    placeholder="Enter campaign name"
                  />
                </div>
                <div className="form-group">
                  <label>Subject Line</label>
                  <input
                    type="text"
                    name="subject"
                    value={formData.subject || ''}
                    onChange={handleFormChange}
                    placeholder="Enter subject line"
                  />
                </div>
                <div className="form-group">
                  <label>Template ID</label>
                  <input
                    type="text"
                    name="templateId"
                    value={formData.templateId || ''}
                    onChange={handleFormChange}
                    placeholder="Enter template ID"
                  />
                </div>
              </>
            )}

            {modalType === 'subscriber' && (
              <>
                <div className="form-group">
                  <label>Email Address</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email || ''}
                    onChange={handleFormChange}
                    placeholder="Enter email address"
                  />
                </div>
                <div className="form-group">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      name="marketing"
                      checked={formData.marketing !== false}
                      onChange={handleFormChange}
                    />
                    Marketing Emails
                  </label>
                </div>
                <div className="form-group">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      name="promotions"
                      checked={formData.promotions !== false}
                      onChange={handleFormChange}
                    />
                    Promotional Emails
                  </label>
                </div>
                <div className="form-group">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      name="newsletter"
                      checked={formData.newsletter !== false}
                      onChange={handleFormChange}
                    />
                    Newsletter
                  </label>
                </div>
              </>
            )}

            {modalType === 'template' && (
              <>
                <div className="form-group">
                  <label>Template Name</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name || ''}
                    onChange={handleFormChange}
                    placeholder="Enter template name"
                  />
                </div>
                <div className="form-group">
                  <label>Subject</label>
                  <input
                    type="text"
                    name="subject"
                    value={formData.subject || ''}
                    onChange={handleFormChange}
                    placeholder="Enter subject"
                  />
                </div>
                <div className="form-group">
                  <label>HTML Content</label>
                  <textarea
                    name="htmlContent"
                    value={formData.htmlContent || ''}
                    onChange={handleFormChange}
                    placeholder="Enter HTML content"
                    rows="6"
                  />
                </div>
              </>
            )}

            {modalType === 'automation' && (
              <>
                <div className="form-group">
                  <label>Automation Name</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name || ''}
                    onChange={handleFormChange}
                    placeholder="Enter automation name"
                  />
                </div>
                <div className="form-group">
                  <label>Trigger</label>
                  <select
                    name="trigger"
                    value={formData.trigger || ''}
                    onChange={handleFormChange}
                  >
                    <option value="">Select trigger</option>
                    <option value="user_signup">User Signup</option>
                    <option value="abandoned_cart">Abandoned Cart</option>
                    <option value="purchase">Purchase</option>
                  </select>
                </div>
              </>
            )}
          </div>

          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={handleCloseModal}>
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={() => {
                if (modalType === 'campaign') handleCreateCampaign();
                else if (modalType === 'subscriber') handleSubscribe();
                else if (modalType === 'template') handleCreateTemplate();
                else if (modalType === 'automation') handleCreateAutomation();
              }}
              disabled={loading}
            >
              {loading ? 'Creating...' : 'Create'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="email-marketing-container">
      <div className="email-marketing-header">
        <h1>Email Marketing</h1>
        {message && (
          <div className={`message ${message.includes('Error') ? 'error' : 'success'}`}>
            {message}
          </div>
        )}
      </div>

      <div className="email-marketing-tabs">
        <button
          className={`tab-btn ${activeTab === 'campaigns' ? 'active' : ''}`}
          onClick={() => setActiveTab('campaigns')}
        >
          Campaigns
        </button>
        <button
          className={`tab-btn ${activeTab === 'subscribers' ? 'active' : ''}`}
          onClick={() => setActiveTab('subscribers')}
        >
          Subscribers
        </button>
        <button
          className={`tab-btn ${activeTab === 'templates' ? 'active' : ''}`}
          onClick={() => setActiveTab('templates')}
        >
          Templates
        </button>
        <button
          className={`tab-btn ${activeTab === 'automations' ? 'active' : ''}`}
          onClick={() => setActiveTab('automations')}
        >
          Automations
        </button>
      </div>

      <div className="email-marketing-content">
        {activeTab === 'campaigns' && renderCampaignsTab()}
        {activeTab === 'subscribers' && renderSubscribersTab()}
        {activeTab === 'templates' && renderTemplatesTab()}
        {activeTab === 'automations' && renderAutomationsTab()}
      </div>

      {renderModal()}
    </div>
  );
};

export default EmailMarketing;
