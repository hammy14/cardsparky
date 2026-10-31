/**
 * Browser Extension Service
 * Task 1325: Browser extension enhancements
 */

class ExtensionService {
  constructor() {
    this.extensionId = null;
    this.isExtensionContext = false;
    this.messageHandlers = new Map();
    this.contentScripts = new Map();
    this.permissions = [];
    this.storage = new Map();
  }

  /**
   * Initialize extension service
   */
  initialize() {
    this.isExtensionContext = typeof chrome !== 'undefined' && chrome.runtime;

    if (this.isExtensionContext) {
      this.extensionId = chrome.runtime.id;
      this._setupMessageListeners();
      this._setupStorageSync();
    }
  }

  /**
   * Setup message listeners
   */
  _setupMessageListeners() {
    if (!this.isExtensionContext) return;

    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      const handler = this.messageHandlers.get(request.type);
      if (handler) {
        try {
          const response = handler(request.data, sender);
          if (response instanceof Promise) {
            response.then(sendResponse).catch(error => {
              sendResponse({ error: error.message });
            });
            return true; // Keep channel open for async response
          } else {
            sendResponse(response);
          }
        } catch (error) {
          sendResponse({ error: error.message });
        }
      }
    });
  }

  /**
   * Setup storage sync
   */
  _setupStorageSync() {
    if (!this.isExtensionContext) return;

    chrome.storage.onChanged.addListener((changes, areaName) => {
      for (const [key, { oldValue, newValue }] of Object.entries(changes)) {
        this.storage.set(key, newValue);
      }
    });
  }

  /**
   * Register message handler
   */
  registerMessageHandler(type, handler) {
    this.messageHandlers.set(type, handler);
  }

  /**
   * Send message to extension
   */
  async sendMessage(type, data) {
    if (!this.isExtensionContext) {
      throw new Error('Not in extension context');
    }

    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({ type, data }, (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(response);
        }
      });
    });
  }

  /**
   * Send message to content script
   */
  async sendMessageToContentScript(tabId, type, data) {
    if (!this.isExtensionContext) {
      throw new Error('Not in extension context');
    }

    return new Promise((resolve, reject) => {
      chrome.tabs.sendMessage(tabId, { type, data }, (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(response);
        }
      });
    });
  }

  /**
   * Inject content script
   */
  async injectContentScript(tabId, scriptPath) {
    if (!this.isExtensionContext) {
      throw new Error('Not in extension context');
    }

    return new Promise((resolve, reject) => {
      chrome.scripting.executeScript({
        target: { tabId },
        files: [scriptPath]
      }, (results) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(results);
        }
      });
    });
  }

  /**
   * Get storage value
   */
  async getStorageValue(key, area = 'sync') {
    if (!this.isExtensionContext) {
      return this.storage.get(key);
    }

    return new Promise((resolve) => {
      chrome.storage[area].get([key], (result) => {
        resolve(result[key]);
      });
    });
  }

  /**
   * Set storage value
   */
  async setStorageValue(key, value, area = 'sync') {
    this.storage.set(key, value);

    if (!this.isExtensionContext) {
      return true;
    }

    return new Promise((resolve) => {
      chrome.storage[area].set({ [key]: value }, () => {
        resolve(true);
      });
    });
  }

  /**
   * Remove storage value
   */
  async removeStorageValue(key, area = 'sync') {
    this.storage.delete(key);

    if (!this.isExtensionContext) {
      return true;
    }

    return new Promise((resolve) => {
      chrome.storage[area].remove([key], () => {
        resolve(true);
      });
    });
  }

  /**
   * Clear all storage
   */
  async clearStorage(area = 'sync') {
    this.storage.clear();

    if (!this.isExtensionContext) {
      return true;
    }

    return new Promise((resolve) => {
      chrome.storage[area].clear(() => {
        resolve(true);
      });
    });
  }

  /**
   * Request permissions
   */
  async requestPermissions(permissions) {
    if (!this.isExtensionContext) {
      throw new Error('Not in extension context');
    }

    return new Promise((resolve) => {
      chrome.permissions.request({ permissions }, (granted) => {
        if (granted) {
          this.permissions = [...new Set([...this.permissions, ...permissions])];
        }
        resolve(granted);
      });
    });
  }

  /**
   * Check if permission is granted
   */
  async hasPermission(permission) {
    if (!this.isExtensionContext) {
      return false;
    }

    return new Promise((resolve) => {
      chrome.permissions.contains({ permissions: [permission] }, (result) => {
        resolve(result);
      });
    });
  }

  /**
   * Get current tab
   */
  async getCurrentTab() {
    if (!this.isExtensionContext) {
      throw new Error('Not in extension context');
    }

    return new Promise((resolve) => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        resolve(tabs[0]);
      });
    });
  }

  /**
   * Get all tabs
   */
  async getAllTabs() {
    if (!this.isExtensionContext) {
      throw new Error('Not in extension context');
    }

    return new Promise((resolve) => {
      chrome.tabs.query({}, (tabs) => {
        resolve(tabs);
      });
    });
  }

  /**
   * Create tab
   */
  async createTab(url, options = {}) {
    if (!this.isExtensionContext) {
      throw new Error('Not in extension context');
    }

    return new Promise((resolve) => {
      chrome.tabs.create({ url, ...options }, (tab) => {
        resolve(tab);
      });
    });
  }

  /**
   * Update tab
   */
  async updateTab(tabId, updateProperties) {
    if (!this.isExtensionContext) {
      throw new Error('Not in extension context');
    }

    return new Promise((resolve) => {
      chrome.tabs.update(tabId, updateProperties, (tab) => {
        resolve(tab);
      });
    });
  }

  /**
   * Close tab
   */
  async closeTab(tabId) {
    if (!this.isExtensionContext) {
      throw new Error('Not in extension context');
    }

    return new Promise((resolve) => {
      chrome.tabs.remove(tabId, () => {
        resolve(true);
      });
    });
  }

  /**
   * Set badge text
   */
  setBadgeText(text, tabId = null) {
    if (!this.isExtensionContext) return;

    const options = { text };
    if (tabId) options.tabId = tabId;

    chrome.action.setBadgeText(options);
  }

  /**
   * Set badge background color
   */
  setBadgeBackgroundColor(color, tabId = null) {
    if (!this.isExtensionContext) return;

    const options = { color };
    if (tabId) options.tabId = tabId;

    chrome.action.setBadgeBackgroundColor(options);
  }

  /**
   * Show notification
   */
  showNotification(title, options = {}) {
    if (!this.isExtensionContext) {
      console.log(`Notification: ${title}`, options);
      return;
    }

    const notificationOptions = {
      type: options.type || 'basic',
      title,
      message: options.message || '',
      iconUrl: options.iconUrl || '/images/icon-128.png',
      ...options
    };

    chrome.notifications.create(notificationOptions);
  }

  /**
   * Open options page
   */
  openOptionsPage() {
    if (!this.isExtensionContext) return;

    chrome.runtime.openOptionsPage();
  }

  /**
   * Get extension manifest
   */
  getManifest() {
    if (!this.isExtensionContext) {
      throw new Error('Not in extension context');
    }

    return chrome.runtime.getManifest();
  }

  /**
   * Get extension URL
   */
  getExtensionUrl(path = '') {
    if (!this.isExtensionContext) {
      throw new Error('Not in extension context');
    }

    return chrome.runtime.getURL(path);
  }

  /**
   * Register content script
   */
  registerContentScript(scriptId, config) {
    this.contentScripts.set(scriptId, {
      id: scriptId,
      matches: config.matches || [],
      js: config.js || [],
      css: config.css || [],
      runAt: config.runAt || 'document_end'
    });

    return this.contentScripts.get(scriptId);
  }

  /**
   * Get content script
   */
  getContentScript(scriptId) {
    return this.contentScripts.get(scriptId);
  }

  /**
   * Get all content scripts
   */
  getAllContentScripts() {
    return Array.from(this.contentScripts.values());
  }

  /**
   * Check if in extension context
   */
  isInExtensionContext() {
    return this.isExtensionContext;
  }

  /**
   * Get extension ID
   */
  getExtensionId() {
    return this.extensionId;
  }
}

export default new ExtensionService();
