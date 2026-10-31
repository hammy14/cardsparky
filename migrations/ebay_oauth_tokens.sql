-- eBay OAuth Token Storage
-- Persists per-user eBay OAuth tokens (3-legged, "Connect eBay account") and
-- the single app-level client-credentials token (2-legged, admin market data)
-- so both survive server restarts instead of living only in an in-memory Map.
--
-- Run this against the Auth database (same DB that holds `users`), so the
-- foreign key to users.id can be enforced.

-- ============================================================================
-- PER-USER OAUTH TOKENS (3-legged - each CardSparky user's own eBay account)
-- ============================================================================
-- Access/refresh tokens are stored AES-256-GCM encrypted (see
-- src/services/tokenCrypto.js) - never in plaintext - keyed by EBAY_TOKEN_ENCRYPTION_KEY.
CREATE TABLE IF NOT EXISTS ebay_user_tokens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  userId INT NOT NULL,                     -- FK to Auth.users.id (stable, not the spoofable display name)
  ebayUserId VARCHAR(255) DEFAULT NULL,     -- eBay's own identifier for the connected seller, once known
  ebayUsername VARCHAR(255) DEFAULT NULL,
  environment VARCHAR(20) NOT NULL DEFAULT 'PRODUCTION',  -- SANDBOX or PRODUCTION
  accessTokenEnc TEXT NOT NULL,             -- AES-256-GCM ciphertext (base64, iv:tag:data)
  refreshTokenEnc TEXT NOT NULL,
  scope TEXT,
  expiresAt DATETIME NOT NULL,
  refreshExpiresAt DATETIME DEFAULT NULL,
  connectedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  revokedAt DATETIME DEFAULT NULL,
  UNIQUE KEY uniq_user_env (userId, environment),
  INDEX idx_userId (userId),
  CONSTRAINT fk_ebay_user_tokens_user FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- APP-LEVEL TOKEN (2-legged client credentials - admin market data, not tied
-- to any individual user's eBay account)
-- ============================================================================
CREATE TABLE IF NOT EXISTS ebay_app_tokens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  environment VARCHAR(20) NOT NULL DEFAULT 'PRODUCTION',
  accessTokenEnc TEXT NOT NULL,
  scope TEXT,
  expiresAt DATETIME NOT NULL,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_environment (environment)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- OAUTH STATE (short-lived, prevents CSRF on the 3-legged authorize redirect;
-- also carries which CardSparky user initiated the connect flow across the
-- redirect to eBay and back)
-- ============================================================================
CREATE TABLE IF NOT EXISTS ebay_oauth_states (
  state VARCHAR(64) PRIMARY KEY,
  userId INT NOT NULL,
  environment VARCHAR(20) NOT NULL DEFAULT 'PRODUCTION',
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_createdAt (createdAt),
  CONSTRAINT fk_ebay_oauth_states_user FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
