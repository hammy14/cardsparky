/**
 * Mobile Service
 * Handles mobile-specific operations and offline sync
 * Task 1317: Database & Routes
 */

import { openDB } from 'idb';

const DB_NAME = 'cardsparky-mobile';
const DB_VERSION = 1;

class MobileService {
  constructor() {
    this.db = null;
    this.initDB();
  }

  /**
   * Initialize IndexedDB for offline support
   */
  async initDB() {
    try {
      this.db = await openDB(DB_NAME, DB_VERSION, {
        upgrade(db) {
          // Cards store
          if (!db.objectStoreNames.contains('cards')) {
            const cardStore = db.createObjectStore('cards', { keyPath: 'id' });
            cardStore.createIndex('userId', 'userId');
            cardStore.createIndex('sport', 'sport');
            cardStore.createIndex('synced', 'synced');
          }

          // Wishlist store
          if (!db.objectStoreNames.contains('wishlist')) {
            const wishlistStore = db.createObjectStore('wishlist', { keyPath: 'id' });
            wishlistStore.createIndex('userId', 'userId');
            wishlistStore.createIndex('synced', 'synced');
          }

          // Shopping cart store
          if (!db.objectStoreNames.contains('cart')) {
            const cartStore = db.createObjectStore('cart', { keyPath: 'id' });
            cartStore.createIndex('userId', 'userId');
          }

          // Scanned cards store
          if (!db.objectStoreNames.contains('scanned-cards')) {
            const scannedStore = db.createObjectStore('scanned-cards', { keyPath: 'id', autoIncrement: true });
            scannedStore.createIndex('timestamp', 'timestamp');
            scannedStore.createIndex('synced', 'synced');
          }

          // Sync queue store
          if (!db.objectStoreNames.contains('sync-queue')) {
            db.createObjectStore('sync-queue', { keyPath: 'id', autoIncrement: true });
          }

          // Cache store
          if (!db.objectStoreNames.contains('cache')) {
            const cacheStore = db.createObjectStore('cache', { keyPath: 'key' });
            cacheStore.createIndex('expiry', 'expiry');
          }
        }
      });

      console.log('[MobileService] IndexedDB initialized');
    } catch (error) {
      console.error('[MobileService] Error initializing IndexedDB:', error);
    }
  }

  /**
   * Save card to local storage
   */
  async saveCard(card) {
    try {
      if (!this.db) await this.initDB();
      
      const cardData = {
        ...card,
        synced: false,
        localTimestamp: Date.now()
      };

      await this.db.put('cards', cardData);
      
      // Add to sync queue
      await this.addToSyncQueue('card', 'create', cardData);
      
      return cardData;
    } catch (error) {
      console.error('[MobileService] Error saving card:', error);
      throw error;
    }
  }

  /**
   * Get all cards for user
   */
  async getCards(userId) {
    try {
      if (!this.db) await this.initDB();
      return await this.db.getAllFromIndex('cards', 'userId', userId);
    } catch (error) {
      console.error('[MobileService] Error getting cards:', error);
      return [];
    }
  }

  /**
   * Update card
   */
  async updateCard(card) {
    try {
      if (!this.db) await this.initDB();
      
      const cardData = {
        ...card,
        synced: false,
        localTimestamp: Date.now()
      };

      await this.db.put('cards', cardData);
      await this.addToSyncQueue('card', 'update', cardData);
      
      return cardData;
    } catch (error) {
      console.error('[MobileService] Error updating card:', error);
      throw error;
    }
  }

  /**
   * Delete card
   */
  async deleteCard(cardId) {
    try {
      if (!this.db) await this.initDB();
      
      await this.db.delete('cards', cardId);
      await this.addToSyncQueue('card', 'delete', { id: cardId });
    } catch (error) {
      console.error('[MobileService] Error deleting card:', error);
      throw error;
    }
  }

  /**
   * Save scanned card
   */
  async saveScannedCard(scanData) {
    try {
      if (!this.db) await this.initDB();
      
      const scannedCard = {
        ...scanData,
        timestamp: Date.now(),
        synced: false
      };

      const id = await this.db.add('scanned-cards', scannedCard);
      await this.addToSyncQueue('scanned-card', 'create', { ...scannedCard, id });
      
      return { ...scannedCard, id };
    } catch (error) {
      console.error('[MobileService] Error saving scanned card:', error);
      throw error;
    }
  }

  /**
   * Get scanned cards
   */
  async getScannedCards() {
    try {
      if (!this.db) await this.initDB();
      return await this.db.getAll('scanned-cards');
    } catch (error) {
      console.error('[MobileService] Error getting scanned cards:', error);
      return [];
    }
  }

  /**
   * Add item to wishlist
   */
  async addToWishlist(item) {
    try {
      if (!this.db) await this.initDB();
      
      const wishlistItem = {
        ...item,
        synced: false,
        dateAdded: Date.now()
      };

      await this.db.put('wishlist', wishlistItem);
      await this.addToSyncQueue('wishlist', 'create', wishlistItem);
      
      return wishlistItem;
    } catch (error) {
      console.error('[MobileService] Error adding to wishlist:', error);
      throw error;
    }
  }

  /**
   * Get wishlist items
   */
  async getWishlist(userId) {
    try {
      if (!this.db) await this.initDB();
      return await this.db.getAllFromIndex('wishlist', 'userId', userId);
    } catch (error) {
      console.error('[MobileService] Error getting wishlist:', error);
      return [];
    }
  }

  /**
   * Remove from wishlist
   */
  async removeFromWishlist(itemId) {
    try {
      if (!this.db) await this.initDB();
      
      await this.db.delete('wishlist', itemId);
      await this.addToSyncQueue('wishlist', 'delete', { id: itemId });
    } catch (error) {
      console.error('[MobileService] Error removing from wishlist:', error);
      throw error;
    }
  }

  /**
   * Add item to cart
   */
  async addToCart(item) {
    try {
      if (!this.db) await this.initDB();
      
      const cartItem = {
        ...item,
        addedAt: Date.now()
      };

      await this.db.put('cart', cartItem);
      return cartItem;
    } catch (error) {
      console.error('[MobileService] Error adding to cart:', error);
      throw error;
    }
  }

  /**
   * Get cart items
   */
  async getCart(userId) {
    try {
      if (!this.db) await this.initDB();
      return await this.db.getAllFromIndex('cart', 'userId', userId);
    } catch (error) {
      console.error('[MobileService] Error getting cart:', error);
      return [];
    }
  }

  /**
   * Clear cart
   */
  async clearCart() {
    try {
      if (!this.db) await this.initDB();
      await this.db.clear('cart');
    } catch (error) {
      console.error('[MobileService] Error clearing cart:', error);
      throw error;
    }
  }

  /**
   * Add to sync queue
   */
  async addToSyncQueue(type, action, data) {
    try {
      if (!this.db) await this.initDB();
      
      await this.db.add('sync-queue', {
        type,
        action,
        data,
        timestamp: Date.now(),
        synced: false
      });
    } catch (error) {
      console.error('[MobileService] Error adding to sync queue:', error);
    }
  }

  /**
   * Get sync queue
   */
  async getSyncQueue() {
    try {
      if (!this.db) await this.initDB();
      return await this.db.getAll('sync-queue');
    } catch (error) {
      console.error('[MobileService] Error getting sync queue:', error);
      return [];
    }
  }

  /**
   * Mark sync item as synced
   */
  async markSynced(queueId) {
    try {
      if (!this.db) await this.initDB();
      await this.db.delete('sync-queue', queueId);
    } catch (error) {
      console.error('[MobileService] Error marking as synced:', error);
    }
  }

  /**
   * Cache data
   */
  async cacheData(key, data, ttl = 3600000) {
    try {
      if (!this.db) await this.initDB();
      
      await this.db.put('cache', {
        key,
        data,
        expiry: Date.now() + ttl
      });
    } catch (error) {
      console.error('[MobileService] Error caching data:', error);
    }
  }

  /**
   * Get cached data
   */
  async getCachedData(key) {
    try {
      if (!this.db) await this.initDB();
      
      const cached = await this.db.get('cache', key);
      
      if (!cached) return null;
      
      // Check if expired
      if (cached.expiry < Date.now()) {
        await this.db.delete('cache', key);
        return null;
      }
      
      return cached.data;
    } catch (error) {
      console.error('[MobileService] Error getting cached data:', error);
      return null;
    }
  }

  /**
   * Clear expired cache
   */
  async clearExpiredCache() {
    try {
      if (!this.db) await this.initDB();
      
      const allCache = await this.db.getAll('cache');
      const now = Date.now();
      
      for (const item of allCache) {
        if (item.expiry < now) {
          await this.db.delete('cache', item.key);
        }
      }
    } catch (error) {
      console.error('[MobileService] Error clearing expired cache:', error);
    }
  }

  /**
   * Sync data with server
   */
  async syncWithServer(userId) {
    try {
      const queue = await this.getSyncQueue();
      
      if (queue.length === 0) {
        console.log('[MobileService] No items to sync');
        return { success: true, synced: 0 };
      }

      let synced = 0;

      for (const item of queue) {
        try {
          const response = await fetch(`/api/mobile/sync`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              userId,
              type: item.type,
              action: item.action,
              data: item.data
            })
          });

          if (response.ok) {
            await this.markSynced(item.id);
            synced++;
          }
        } catch (error) {
          console.error('[MobileService] Error syncing item:', error);
        }
      }

      console.log(`[MobileService] Synced ${synced} items`);
      return { success: true, synced };
    } catch (error) {
      console.error('[MobileService] Error syncing with server:', error);
      return { success: false, synced: 0 };
    }
  }

  /**
   * Check if online
   */
  static isOnline() {
    return navigator.onLine;
  }

  /**
   * Register for online/offline events
   */
  static registerNetworkListener(onOnline, onOffline) {
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }

  /**
   * Get device info
   */
  static getDeviceInfo() {
    return {
      userAgent: navigator.userAgent,
      platform: navigator.platform,
      language: navigator.language,
      onLine: navigator.onLine,
      storage: {
        localStorage: typeof localStorage !== 'undefined',
        sessionStorage: typeof sessionStorage !== 'undefined',
        indexedDB: typeof indexedDB !== 'undefined'
      },
      features: {
        camera: 'mediaDevices' in navigator,
        geolocation: 'geolocation' in navigator,
        notification: 'Notification' in window,
        serviceWorker: 'serviceWorker' in navigator,
        vibration: 'vibrate' in navigator
      }
    };
  }

  /**
   * Request notification permission
   */
  static async requestNotificationPermission() {
    if (!('Notification' in window)) {
      return false;
    }

    if (Notification.permission === 'granted') {
      return true;
    }

    if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    }

    return false;
  }

  /**
   * Send notification
   */
  static sendNotification(title, options = {}) {
    if ('Notification' in window && Notification.permission === 'granted') {
      return new Notification(title, {
        icon: '/icons/icon-192x192.png',
        badge: '/icons/icon-96x96.png',
        ...options
      });
    }
  }
}

export default MobileService;
