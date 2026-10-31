-- Developer API Database Migrations
-- Tasks 1300-1305: Pricing, Catalog, Collection, Affiliate, Documentation, Sandbox

-- ============ PRICING DATA TABLES (Task 1300) ============

-- Card Pricing Table
CREATE TABLE IF NOT EXISTS card_pricing (
  id INT PRIMARY KEY AUTO_INCREMENT,
  card_id INT NOT NULL,
  current_price DECIMAL(10, 2),
  market_value DECIMAL(10, 2),
  price_history JSON,
  trend VARCHAR(50),
  last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  UNIQUE KEY unique_card (card_id),
  INDEX idx_card_id (card_id),
  FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE CASCADE
);

-- Price History Table
CREATE TABLE IF NOT EXISTS price_history (
  id INT PRIMARY KEY AUTO_INCREMENT,
  card_id INT NOT NULL,
  date DATE NOT NULL,
  price DECIMAL(10, 2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  UNIQUE KEY unique_price_history (card_id, date),
  INDEX idx_card_id (card_id),
  INDEX idx_date (date),
  FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE CASCADE
);

-- ============ CATALOG/SEARCH TABLES (Task 1301) ============

-- Search Index Table
CREATE TABLE IF NOT EXISTS search_index (
  id INT PRIMARY KEY AUTO_INCREMENT,
  card_id INT NOT NULL,
  search_text TEXT,
  indexed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  UNIQUE KEY unique_card (card_id),
  FULLTEXT INDEX ft_search_text (search_text),
  FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE CASCADE
);

-- ============ COLLECTION MANAGEMENT TABLES (Task 1302) ============

-- User Collection Table
CREATE TABLE IF NOT EXISTS user_collection (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  card_id INT NOT NULL,
  quantity INT DEFAULT 1,
  purchase_price DECIMAL(10, 2),
  current_value DECIMAL(10, 2),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_user_id (user_id),
  INDEX idx_card_id (card_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE CASCADE
);

-- ============ AFFILIATE PROGRAM TABLES (Task 1303) ============

-- Affiliate Programs Table
CREATE TABLE IF NOT EXISTS affiliate_programs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  program_name VARCHAR(255) NOT NULL,
  description TEXT,
  commission_rate DECIMAL(5, 2),
  min_payout DECIMAL(10, 2),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_is_active (is_active)
);

-- Affiliate Stats Table
CREATE TABLE IF NOT EXISTS affiliate_stats (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  total_referrals INT DEFAULT 0,
  successful_referrals INT DEFAULT 0,
  total_commission DECIMAL(10, 2) DEFAULT 0,
  pending_commission DECIMAL(10, 2) DEFAULT 0,
  paid_commission DECIMAL(10, 2) DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  UNIQUE KEY unique_user (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Affiliate Referrals Table
CREATE TABLE IF NOT EXISTS affiliate_referrals (
  id INT PRIMARY KEY AUTO_INCREMENT,
  affiliate_id INT NOT NULL,
  referred_user_id INT NOT NULL,
  commission DECIMAL(10, 2),
  status ENUM('pending', 'approved', 'paid', 'rejected') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_affiliate_id (affiliate_id),
  INDEX idx_referred_user_id (referred_user_id),
  INDEX idx_status (status),
  FOREIGN KEY (affiliate_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (referred_user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ============ DOCUMENTATION TABLES (Task 1304) ============

-- API Documentation Table
CREATE TABLE IF NOT EXISTS api_documentation (
  id INT PRIMARY KEY AUTO_INCREMENT,
  section VARCHAR(100),
  endpoint VARCHAR(255),
  method VARCHAR(10),
  description TEXT,
  parameters JSON,
  response_example JSON,
  error_codes JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  UNIQUE KEY unique_endpoint (endpoint, method),
  INDEX idx_section (section)
);

-- ============ SANDBOX TABLES (Task 1305) ============

-- API Sandbox Sessions Table
CREATE TABLE IF NOT EXISTS api_sandbox_sessions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  sandbox_key VARCHAR(255) UNIQUE NOT NULL,
  status ENUM('active', 'inactive', 'expired') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP,
  
  INDEX idx_user_id (user_id),
  INDEX idx_sandbox_key (sandbox_key),
  INDEX idx_status (status),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Sandbox Test Logs Table
CREATE TABLE IF NOT EXISTS sandbox_test_logs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  sandbox_key VARCHAR(255) NOT NULL,
  endpoint VARCHAR(255),
  method VARCHAR(10),
  params JSON,
  response JSON,
  status VARCHAR(50),
  response_time INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_sandbox_key (sandbox_key),
  INDEX idx_endpoint (endpoint),
  INDEX idx_created_at (created_at),
  FOREIGN KEY (sandbox_key) REFERENCES api_sandbox_sessions(sandbox_key) ON DELETE CASCADE
);

-- ============ API USAGE TRACKING TABLES ============

-- API Usage Logs Table
CREATE TABLE IF NOT EXISTS api_usage_logs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  endpoint VARCHAR(255),
  method VARCHAR(10),
  status INT,
  response_time INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_user_id (user_id),
  INDEX idx_endpoint (endpoint),
  INDEX idx_status (status),
  INDEX idx_created_at (created_at),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ============ INSERT SAMPLE DATA ============

-- Insert sample affiliate program
INSERT INTO affiliate_programs (program_name, description, commission_rate, min_payout, is_active)
VALUES ('CardSparky Affiliate Program', 'Earn commission on referrals', 10.00, 50.00, true)
ON DUPLICATE KEY UPDATE program_name = program_name;

-- Insert sample API documentation
INSERT INTO api_documentation (section, endpoint, method, description, parameters, response_example)
VALUES 
  ('Pricing', '/api/developer/pricing/:cardId', 'GET', 'Get pricing data for a card', '{"cardId": "integer"}', '{"id": 1, "current_price": 100.00}'),
  ('Search', '/api/developer/search', 'GET', 'Search catalog', '{"q": "string", "limit": "integer"}', '[{"id": 1, "card_name": "Card"}]'),
  ('Collection', '/api/developer/collection/:userId', 'GET', 'Get user collection', '{"userId": "integer"}', '[{"id": 1, "card_id": 1}]'),
  ('Affiliate', '/api/developer/affiliate/program', 'GET', 'Get affiliate program info', '{}', '{"id": 1, "program_name": "Program"}'),
  ('Sandbox', '/api/developer/sandbox/session', 'POST', 'Create sandbox session', '{"userId": "integer"}', '{"id": 1, "sandboxKey": "key"}')
ON DUPLICATE KEY UPDATE description = description;
