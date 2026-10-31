-- Tasks 1288-1299: Live Breaks, Vault Integration, Developer API

-- ============================================================================
-- LIVE BREAK TABLES (Tasks 1289-1293)
-- ============================================================================

CREATE TABLE IF NOT EXISTS live_breaks (
  id VARCHAR(36) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  platform VARCHAR(50),
  stream_url VARCHAR(255),
  streamer_name VARCHAR(255),
  product_line VARCHAR(255),
  break_type VARCHAR(50) DEFAULT 'random',
  price_per_spot DECIMAL(10, 2),
  total_spots INT,
  available_spots INT,
  start_time DATETIME,
  end_time DATETIME,
  status VARCHAR(50) DEFAULT 'scheduled',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_platform (platform),
  INDEX idx_status (status),
  INDEX idx_start_time (start_time)
);

CREATE TABLE IF NOT EXISTS break_spots (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  break_id VARCHAR(36) NOT NULL,
  spot_number INT,
  purchased_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (break_id) REFERENCES live_breaks(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id),
  INDEX idx_break_id (break_id)
);

CREATE TABLE IF NOT EXISTS break_alerts (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  break_id VARCHAR(36) NOT NULL,
  alert_type VARCHAR(50) DEFAULT 'reminder',
  is_sent BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (break_id) REFERENCES live_breaks(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id),
  INDEX idx_is_sent (is_sent)
);

CREATE TABLE IF NOT EXISTS break_results (
  id VARCHAR(36) PRIMARY KEY,
  break_id VARCHAR(36) NOT NULL,
  spot_number INT,
  card_pulled VARCHAR(255),
  card_grade VARCHAR(50),
  card_value DECIMAL(10, 2),
  winner_user_id VARCHAR(36),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (break_id) REFERENCES live_breaks(id) ON DELETE CASCADE,
  FOREIGN KEY (winner_user_id) REFERENCES users(id),
  INDEX idx_break_id (break_id),
  INDEX idx_winner_user_id (winner_user_id)
);

-- ============================================================================
-- VAULT INTEGRATION TABLES (Tasks 1294-1297)
-- ============================================================================

CREATE TABLE IF NOT EXISTS vault_accounts (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  vault_provider VARCHAR(100),
  account_number VARCHAR(255),
  account_holder VARCHAR(255),
  total_value DECIMAL(15, 2) DEFAULT 0,
  card_count INT DEFAULT 0,
  status VARCHAR(50) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_user_id (user_id),
  INDEX idx_vault_provider (vault_provider)
);

CREATE TABLE IF NOT EXISTS vault_cards (
  id VARCHAR(36) PRIMARY KEY,
  account_id VARCHAR(36) NOT NULL,
  card_number VARCHAR(50),
  player_name VARCHAR(255),
  year INT,
  set_name VARCHAR(255),
  grade VARCHAR(50),
  estimated_value DECIMAL(10, 2),
  added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (account_id) REFERENCES vault_accounts(id) ON DELETE CASCADE,
  INDEX idx_account_id (account_id),
  INDEX idx_added_at (added_at)
);

CREATE TABLE IF NOT EXISTS send_to_vault_requests (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  vault_account_id VARCHAR(36) NOT NULL,
  card_ids JSON,
  total_value DECIMAL(15, 2),
  status VARCHAR(50) DEFAULT 'pending',
  tracking_number VARCHAR(255),
  shipping_address TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (vault_account_id) REFERENCES vault_accounts(id),
  INDEX idx_user_id (user_id),
  INDEX idx_status (status)
);

-- ============================================================================
-- DEVELOPER API TABLES (Tasks 1298-1299)
-- ============================================================================

CREATE TABLE IF NOT EXISTS api_endpoints (
  id VARCHAR(36) PRIMARY KEY,
  path VARCHAR(255) NOT NULL,
  method VARCHAR(10),
  description TEXT,
  parameters JSON,
  response_schema JSON,
  rate_limit INT DEFAULT 100,
  authentication_required BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_endpoint (path, method),
  INDEX idx_path (path)
);

CREATE TABLE IF NOT EXISTS developer_api_keys (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  name VARCHAR(255),
  api_key VARCHAR(255) UNIQUE NOT NULL,
  secret_key VARCHAR(255),
  rate_limit INT DEFAULT 1000,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_user_id (user_id),
  INDEX idx_api_key (api_key),
  INDEX idx_is_active (is_active)
);

CREATE TABLE IF NOT EXISTS api_documentation (
  id VARCHAR(36) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  content LONGTEXT,
  category VARCHAR(100),
  version VARCHAR(50) DEFAULT '1.0.0',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_category (category),
  INDEX idx_version (version)
);

CREATE TABLE IF NOT EXISTS api_sandboxes (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  name VARCHAR(255),
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_user_id (user_id)
);

CREATE TABLE IF NOT EXISTS api_calls (
  id VARCHAR(36) PRIMARY KEY,
  api_key_id VARCHAR(36) NOT NULL,
  endpoint VARCHAR(255),
  method VARCHAR(10),
  status_code INT,
  response_time_ms INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (api_key_id) REFERENCES developer_api_keys(id),
  INDEX idx_api_key_id (api_key_id),
  INDEX idx_created_at (created_at),
  INDEX idx_endpoint (endpoint)
);

-- ============================================================================
-- INSERT SAMPLE DATA
-- ============================================================================

-- Sample Live Breaks
INSERT IGNORE INTO live_breaks (id, title, description, platform, stream_url, streamer_name, product_line, break_type, price_per_spot, total_spots, available_spots, start_time, status)
VALUES 
  ('break-001', 'Whatnot Live Break - 2024 Topps', 'Live break of 2024 Topps Baseball', 'whatnot', 'https://whatnot.com/live/break-001', 'CardBreaker123', '2024 Topps Baseball', 'random', 25.00, 20, 20, DATE_ADD(NOW(), INTERVAL 1 HOUR), 'scheduled'),
  ('break-002', 'Fanatics Live Break - Pokemon', 'Live break of Pokemon Booster Box', 'fanatics', 'https://fanatics.com/live/break-002', 'BreakMaster', 'Pokemon Booster Box', 'team', 50.00, 10, 10, DATE_ADD(NOW(), INTERVAL 2 HOUR), 'scheduled'),
  ('break-003', 'Whatnot Live Break - Vintage', 'Vintage card break', 'whatnot', 'https://whatnot.com/live/break-003', 'VintageCollector', 'Vintage Baseball', 'random', 100.00, 5, 5, DATE_ADD(NOW(), INTERVAL 3 HOUR), 'scheduled');

-- Sample API Endpoints
INSERT IGNORE INTO api_endpoints (id, path, method, description, rate_limit, authentication_required)
VALUES 
  ('ep-001', '/api/v1/cards', 'GET', 'Get cards from catalog', 100, TRUE),
  ('ep-002', '/api/v1/cards/:id', 'GET', 'Get card by ID', 100, TRUE),
  ('ep-003', '/api/v1/collections', 'GET', 'Get user collections', 50, TRUE),
  ('ep-004', '/api/v1/collections', 'POST', 'Create new collection', 50, TRUE),
  ('ep-005', '/api/v1/pricing', 'GET', 'Get pricing data', 200, FALSE),
  ('ep-006', '/api/v1/search', 'GET', 'Search cards', 100, FALSE);

-- Sample API Documentation
INSERT IGNORE INTO api_documentation (id, title, description, content, category, version)
VALUES 
  ('doc-001', 'Getting Started', 'Introduction to CardSparky API', 'Welcome to the CardSparky API...', 'Getting Started', '1.0.0'),
  ('doc-002', 'Authentication', 'How to authenticate with the API', 'All API requests require authentication...', 'Authentication', '1.0.0'),
  ('doc-003', 'Cards Endpoint', 'Reference for the cards endpoint', 'The cards endpoint allows you to...', 'Endpoints', '1.0.0'),
  ('doc-004', 'Collections Endpoint', 'Reference for the collections endpoint', 'The collections endpoint allows you to...', 'Endpoints', '1.0.0'),
  ('doc-005', 'Error Handling', 'How to handle API errors', 'The API returns standard HTTP status codes...', 'Error Handling', '1.0.0');
