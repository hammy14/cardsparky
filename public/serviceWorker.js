/**
 * Service Worker for CardSparky PWA
 * Handles offline support, caching, and push notifications
 * Task 1317: PWA Capabilities
 */

const CACHE_NAME = 'cardsparky-v2';
const RUNTIME_CACHE = 'cardsparky-runtime-v2';
// NOTE: the HTML shell ('/', '/index.html') is intentionally NOT in this list.
// It references hashed asset filenames (e.g. /assets/index-BIF_IpLm.js) that
// change on every deploy, so it must always be fetched network-first (see the
// fetch handler below). Precaching + serving it cache-first would strand
// visitors on old asset hashes that no longer exist on the server, causing
// NS_ERROR_CORRUPTED_CONTENT / MIME-type errors once those files are removed.
const STATIC_ASSETS = [
  '/manifest.json',
  '/styles/global.css',
  '/styles/mobile.css'
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
  console.log('[ServiceWorker] Installing...');
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[ServiceWorker] Caching static assets');
        return cache.addAll(STATIC_ASSETS);
      })
      .then(() => self.skipWaiting())
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('[ServiceWorker] Activating...');
  
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== CACHE_NAME && cacheName !== RUNTIME_CACHE) {
              console.log('[ServiceWorker] Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => self.clients.claim())
  );
});

// Fetch event - serve from cache, fallback to network
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }

  // Skip cross-origin requests
  if (url.origin !== location.origin) {
    return;
  }

  // HTML navigations (the app shell) - always network first. The shell
  // references hashed asset filenames that change on every deploy, so a
  // cache-first strategy here would keep serving stale references to
  // assets that no longer exist on the server. Fall back to cache only
  // when the network is unavailable (offline support).
  if (request.mode === 'navigate' || request.destination === 'document') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const cache = caches.open(RUNTIME_CACHE);
            cache.then((c) => c.put(request, response.clone()));
          }
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match('/offline.html')))
    );
    return;
  }

  // API requests - network first, fallback to cache
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Cache successful responses
          if (response.ok) {
            const cache = caches.open(RUNTIME_CACHE);
            cache.then((c) => c.put(request, response.clone()));
          }
          return response;
        })
        .catch(() => {
          // Return cached response if network fails
          return caches.match(request)
            .then((response) => {
              if (response) {
                return response;
              }
              // Return offline page if available
              return caches.match('/offline.html');
            });
        })
    );
    return;
  }

  // Static assets - cache first, fallback to network
  event.respondWith(
    caches.match(request)
      .then((response) => {
        if (response) {
          return response;
        }

        return fetch(request)
          .then((response) => {
            // Cache successful responses
            if (response.ok && request.method === 'GET') {
              const cache = caches.open(RUNTIME_CACHE);
              cache.then((c) => c.put(request, response.clone()));
            }
            return response;
          })
          .catch(() => {
            // Return offline page if available
            if (request.destination === 'document') {
              return caches.match('/offline.html');
            }
            return null;
          });
      })
  );
});

// Background sync for offline actions
self.addEventListener('sync', (event) => {
  console.log('[ServiceWorker] Background sync:', event.tag);

  if (event.tag === 'sync-cards') {
    event.waitUntil(syncCards());
  } else if (event.tag === 'sync-wishlist') {
    event.waitUntil(syncWishlist());
  } else if (event.tag === 'sync-cart') {
    event.waitUntil(syncCart());
  }
});

// Sync cards data
async function syncCards() {
  try {
    const db = await openIndexedDB();
    const pendingCards = await getPendingCards(db);

    for (const card of pendingCards) {
      const response = await fetch('/api/cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(card)
      });

      if (response.ok) {
        await markCardSynced(db, card.id);
      }
    }

    notifyClients('Cards synced successfully');
  } catch (error) {
    console.error('[ServiceWorker] Sync cards error:', error);
    throw error;
  }
}

// Sync wishlist
async function syncWishlist() {
  try {
    const db = await openIndexedDB();
    const pendingWishlist = await getPendingWishlist(db);

    for (const item of pendingWishlist) {
      const response = await fetch('/api/wishlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item)
      });

      if (response.ok) {
        await markWishlistSynced(db, item.id);
      }
    }

    notifyClients('Wishlist synced successfully');
  } catch (error) {
    console.error('[ServiceWorker] Sync wishlist error:', error);
    throw error;
  }
}

// Sync cart
async function syncCart() {
  try {
    const db = await openIndexedDB();
    const pendingCart = await getPendingCart(db);

    if (pendingCart.length > 0) {
      const response = await fetch('/api/cart/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: pendingCart })
      });

      if (response.ok) {
        await clearPendingCart(db);
      }
    }

    notifyClients('Cart synced successfully');
  } catch (error) {
    console.error('[ServiceWorker] Sync cart error:', error);
    throw error;
  }
}

// Push notification event
self.addEventListener('push', (event) => {
  console.log('[ServiceWorker] Push notification received');

  if (!event.data) {
    return;
  }

  let notificationData = {};
  try {
    notificationData = event.data.json();
  } catch (e) {
    notificationData = {
      title: 'CardSparky',
      body: event.data.text()
    };
  }

  const options = {
    icon: '/icons/icon-192x192.png',
    badge: '/icons/icon-96x96.png',
    tag: notificationData.tag || 'cardsparky-notification',
    requireInteraction: notificationData.requireInteraction || false,
    actions: notificationData.actions || [],
    data: notificationData.data || {}
  };

  event.waitUntil(
    self.registration.showNotification(notificationData.title || 'CardSparky', {
      body: notificationData.body,
      ...options
    })
  );
});

// Notification click event
self.addEventListener('notificationclick', (event) => {
  console.log('[ServiceWorker] Notification clicked:', event.notification.tag);

  event.notification.close();

  const urlToOpen = event.notification.data.url || '/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        // Check if app is already open
        for (let i = 0; i < clientList.length; i++) {
          const client = clientList[i];
          if (client.url === urlToOpen && 'focus' in client) {
            return client.focus();
          }
        }
        // Open new window if not already open
        if (clients.openWindow) {
          return clients.openWindow(urlToOpen);
        }
      })
  );
});

// Notification close event
self.addEventListener('notificationclose', (event) => {
  console.log('[ServiceWorker] Notification closed:', event.notification.tag);
});

// Message event - handle messages from clients
self.addEventListener('message', (event) => {
  console.log('[ServiceWorker] Message received:', event.data);

  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (event.data.type === 'CLEAR_CACHE') {
    caches.delete(RUNTIME_CACHE);
  } else if (event.data.type === 'CACHE_URLS') {
    cacheUrls(event.data.urls);
  }
});

// Helper functions
function openIndexedDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('cardsparky', 1);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('pending-cards')) {
        db.createObjectStore('pending-cards', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('pending-wishlist')) {
        db.createObjectStore('pending-wishlist', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('pending-cart')) {
        db.createObjectStore('pending-cart', { keyPath: 'id' });
      }
    };
  });
}

function getPendingCards(db) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('pending-cards', 'readonly');
    const store = transaction.objectStore('pending-cards');
    const request = store.getAll();

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

function getPendingWishlist(db) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('pending-wishlist', 'readonly');
    const store = transaction.objectStore('pending-wishlist');
    const request = store.getAll();

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

function getPendingCart(db) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('pending-cart', 'readonly');
    const store = transaction.objectStore('pending-cart');
    const request = store.getAll();

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

function markCardSynced(db, cardId) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('pending-cards', 'readwrite');
    const store = transaction.objectStore('pending-cards');
    const request = store.delete(cardId);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve();
  });
}

function markWishlistSynced(db, itemId) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('pending-wishlist', 'readwrite');
    const store = transaction.objectStore('pending-wishlist');
    const request = store.delete(itemId);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve();
  });
}

function clearPendingCart(db) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('pending-cart', 'readwrite');
    const store = transaction.objectStore('pending-cart');
    const request = store.clear();

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve();
  });
}

function notifyClients(message) {
  self.clients.matchAll().then((clients) => {
    clients.forEach((client) => {
      client.postMessage({
        type: 'SYNC_COMPLETE',
        message
      });
    });
  });
}

function cacheUrls(urls) {
  caches.open(RUNTIME_CACHE).then((cache) => {
    cache.addAll(urls);
  });
}

console.log('[ServiceWorker] Loaded');
