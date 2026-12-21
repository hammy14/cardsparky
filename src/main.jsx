import './config/httpAuth'; // install API auth-token fetch interceptor (must be first)
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { loadAffiliateConfig } from './config/affiliate';
import './styles/global.css';
import './styles/mobile.css';

// Load central affiliate tracking IDs from the backend once at startup.
loadAffiliateConfig();

// Register service worker for PWA support
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/serviceWorker.js')
      .then(registration => {
        console.log('[PWA] Service Worker registered:', registration);
      })
      .catch(error => {
        console.warn('[PWA] Service Worker registration failed:', error);
      });
  });
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
