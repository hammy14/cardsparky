-- Tasks 1263-1287: Custom Registries, Card Shows, Shops, Virtual Packs, Grading & Insurance Integration

-- ============================================================================
-- CUSTOM REGISTRY TABLES (Tasks 1263-1264)
-- ============================================================================

CREATE TABLE IF NOT EXISTS custom_registries (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  sport VARCHAR(100),
  set_name VARCHAR(255),
  year_start INT,
  year_end INT,
  is_public BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_user_id (user_id),
  INDEX idx_is_public (is_public)
);

CREATE TABLE IF NOT EXISTS registry_entries (
  id VARCHAR(36) PRIMARY KEY,
  registry_id VARCHAR(36) NOT NULL,
  card_id VARCHAR(36),
  player_name VARCHAR(255) NOT NULL,
  card_number VARCHAR(50),
  year INT,
  set_name VARCHAR(255),
  grade VARCHAR(50),
  quantity INT DEFAULT 1,
  notes TEXT,
  added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (registry_id) REFERENCES custom_registries(id) ON DELETE CASCADE,
  INDEX idx_registry_id (registry_id)
);

CREATE TABLE IF NOT EXISTS registry_shares (
  id VARCHAR(36) PRIMARY KEY,
  registry_id VARCHAR(36) NOT NULL,
  shared_with_user_id VARCHAR(36) NOT NULL,
  access_level VARCHAR(50) DEFAULT 'view',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (registry_id) REFERENCES custom_registries(id) ON DELETE CASCADE,
  FOREIGN KEY (shared_with_user_id) REFERENCES users(id),
  INDEX idx_registry_id (registry_id),
  INDEX idx_shared_with_user_id (shared_with_user_id)
);

CREATE TABLE IF NOT EXISTS registry_public_links (
  id VARCHAR(36) PRIMARY KEY,
  registry_id VARCHAR(36) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP,
  FOREIGN KEY (registry_id) REFERENCES custom_registries(id) ON DELETE CASCADE,
  INDEX idx_registry_id (registry_id),
  INDEX idx_expires_at (expires_at)
);

-- ============================================================================
-- CARD SHOW TABLES (Tasks 1268-1275)
-- ============================================================================

CREATE TABLE IF NOT EXISTS card_shows (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  location VARCHAR(255),
  city VARCHAR(100),
  state VARCHAR(50),
  zip_code VARCHAR(20),
  start_date DATETIME NOT NULL,
  end_date DATETIME,
  website VARCHAR(255),
  phone VARCHAR(20),
  email VARCHAR(255),
  admission_fee DECIMAL(10, 2) DEFAULT 0,
  vendor_count INT DEFAULT 0,
  is_featured BOOLEAN DEFAULT FALSE,
  created_by VARCHAR(36),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_start_date (start_date),
  INDEX idx_city_state (city, state),
  INDEX idx_is_featured (is_featured)
);

CREATE TABLE IF NOT EXISTS user_show_submissions (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  location VARCHAR(255),
  city VARCHAR(100),
  state VARCHAR(50),
  zip_code VARCHAR(20),
  start_date DATETIME NOT NULL,
  end_date DATETIME,
  website VARCHAR(255),
  phone VARCHAR(20),
  email VARCHAR(255),
  admission_fee DECIMAL(10, 2) DEFAULT 0,
  vendor_count INT DEFAULT 0,
  status VARCHAR(50) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_user_id (user_id),
  INDEX idx_status (status)
);

CREATE TABLE IF NOT EXISTS show_attendance (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  show_id VARCHAR(36) NOT NULL,
  attended_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (show_id) REFERENCES card_shows(id) ON DELETE CASCADE,
  UNIQUE KEY unique_attendance (user_id, show_id),
  INDEX idx_user_id (user_id),
  INDEX idx_show_id (show_id)
);

CREATE TABLE IF NOT EXISTS show_notifications (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  show_id VARCHAR(36) NOT NULL,
  notification_type VARCHAR(50) DEFAULT 'reminder',
  is_sent BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (show_id) REFERENCES card_shows(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id),
  INDEX idx_show_id (show_id),
  INDEX idx_is_sent (is_sent)
);

-- ============================================================================
-- CARD SHOP TABLES (Tasks 1272-1274)
-- ============================================================================

CREATE TABLE IF NOT EXISTS card_shops (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  address VARCHAR(255),
  city VARCHAR(100),
  state VARCHAR(50),
  zip_code VARCHAR(20),
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  phone VARCHAR(20),
  email VARCHAR(255),
  website VARCHAR(255),
  hours TEXT,
  specialties TEXT,
  rating DECIMAL(3, 2) DEFAULT 0,
  review_count INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_city_state (city, state),
  INDEX idx_rating (rating),
  INDEX idx_coordinates (latitude, longitude)
);

CREATE TABLE IF NOT EXISTS shop_reviews (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  shop_id VARCHAR(36) NOT NULL,
  rating INT NOT NULL,
  title VARCHAR(255),
  comment TEXT,
  inventory_quality INT,
  staff_knowledge INT,
  pricing INT,
  cleanliness INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (shop_id) REFERENCES card_shops(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id),
  INDEX idx_shop_id (shop_id),
  INDEX idx_rating (rating)
);

-- ============================================================================
-- VIRTUAL PACK TABLES (Tasks 1276-1280)
-- ============================================================================

CREATE TABLE IF NOT EXISTS virtual_packs (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  product_line VARCHAR(255),
  year INT,
  price DECIMAL(10, 2),
  card_count INT DEFAULT 5,
  rarity_distribution JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_year (year)
);

CREATE TABLE IF NOT EXISTS pack_rips (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  pack_id VARCHAR(36) NOT NULL,
  cards JSON NOT NULL,
  total_value DECIMAL(10, 2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (pack_id) REFERENCES virtual_packs(id),
  INDEX idx_user_id (user_id),
  INDEX idx_pack_id (pack_id),
  INDEX idx_total_value (total_value)
);

CREATE TABLE IF NOT EXISTS saved_pack_rips (
  id VARCHAR(36) PRIMARY KEY,
  rip_id VARCHAR(36) NOT NULL,
  user_id VARCHAR(36) NOT NULL,
  title VARCHAR(255),
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (rip_id) REFERENCES pack_rips(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_user_id (user_id),
  INDEX idx_rip_id (rip_id)
);

CREATE TABLE IF NOT EXISTS pack_rip_shares (
  id VARCHAR(36) PRIMARY KEY,
  rip_id VARCHAR(36) NOT NULL,
  user_id VARCHAR(36) NOT NULL,
  platform VARCHAR(50),
  shared_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (rip_id) REFERENCES pack_rips(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_rip_id (rip_id),
  INDEX idx_user_id (user_id)
);

CREATE TABLE IF NOT EXISTS pack_leaderboard (
  id VARCHAR(36) PRIMARY KEY,
  rip_id VARCHAR(36) NOT NULL,
  user_id VARCHAR(36) NOT NULL,
  pack_id VARCHAR(36) NOT NULL,
  total_value DECIMAL(10, 2),
  rank INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (rip_id) REFERENCES pack_rips(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (pack_id) REFERENCES virtual_packs(id),
  INDEX idx_pack_id (pack_id),
  INDEX idx_rank (rank),
  INDEX idx_total_value (total_value)
);

-- ============================================================================
-- GRADING INTEGRATION TABLES (Tasks 1281-1284)
-- ============================================================================

CREATE TABLE IF NOT EXISTS grading_submissions (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  grading_company VARCHAR(100),
  card_count INT,
  service_level VARCHAR(50),
  total_cost DECIMAL(10, 2),
  status VARCHAR(50) DEFAULT 'pending',
  tracking_number VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_user_id (user_id),
  INDEX idx_status (status),
  INDEX idx_tracking_number (tracking_number)
);

CREATE TABLE IF NOT EXISTS submission_cards (
  id VARCHAR(36) PRIMARY KEY,
  submission_id VARCHAR(36) NOT NULL,
  card_number VARCHAR(50),
  player_name VARCHAR(255),
  year INT,
  set_name VARCHAR(255),
  condition VARCHAR(50),
  notes TEXT,
  added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (submission_id) REFERENCES grading_submissions(id) ON DELETE CASCADE,
  INDEX idx_submission_id (submission_id)
);

CREATE TABLE IF NOT EXISTS submission_tracking (
  id VARCHAR(36) PRIMARY KEY,
  submission_id VARCHAR(36) NOT NULL,
  status VARCHAR(50),
  tracking_number VARCHAR(100),
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (submission_id) REFERENCES grading_submissions(id) ON DELETE CASCADE,
  INDEX idx_submission_id (submission_id),
  INDEX idx_updated_at (updated_at)
);

CREATE TABLE IF NOT EXISTS grading_partnership_pricing (
  id VARCHAR(36) PRIMARY KEY,
  grading_company VARCHAR(100),
  service_level VARCHAR(50),
  cost_per_card DECIMAL(10, 2),
  estimated_turnaround_days INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_pricing (grading_company, service_level),
  INDEX idx_grading_company (grading_company)
);

CREATE TABLE IF NOT EXISTS grade_and_list_orders (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  grading_company VARCHAR(100),
  card_count INT,
  service_level VARCHAR(50),
  listing_platform VARCHAR(100),
  reserve_price DECIMAL(10, 2),
  listing_url VARCHAR(255),
  status VARCHAR(50) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_user_id (user_id),
  INDEX idx_status (status)
);

CREATE TABLE IF NOT EXISTS grade_and_list_cards (
  id VARCHAR(36) PRIMARY KEY,
  order_id VARCHAR(36) NOT NULL,
  card_number VARCHAR(50),
  player_name VARCHAR(255),
  year INT,
  set_name VARCHAR(255),
  condition VARCHAR(50),
  estimated_grade VARCHAR(50),
  listing_title VARCHAR(255),
  added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES grade_and_list_orders(id) ON DELETE CASCADE,
  INDEX idx_order_id (order_id)
);

-- ============================================================================
-- INSURANCE INTEGRATION TABLES (Tasks 1285-1287)
-- ============================================================================

CREATE TABLE IF NOT EXISTS insurance_partners (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  website VARCHAR(255),
  phone VARCHAR(20),
  email VARCHAR(255),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_is_active (is_active)
);

CREATE TABLE IF NOT EXISTS insurance_quotes (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  partner_id VARCHAR(36) NOT NULL,
  collection_value DECIMAL(15, 2),
  coverage_type VARCHAR(100),
  deductible DECIMAL(10, 2),
  annual_premium DECIMAL(10, 2),
  estimated_premium DECIMAL(10, 2),
  status VARCHAR(50) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (partner_id) REFERENCES insurance_partners(id),
  INDEX idx_user_id (user_id),
  INDEX idx_status (status)
);

CREATE TABLE IF NOT EXISTS insurance_policies (
  id VARCHAR(36) PRIMARY KEY,
  quote_id VARCHAR(36),
  user_id VARCHAR(36) NOT NULL,
  partner_id VARCHAR(36) NOT NULL,
  collection_value DECIMAL(15, 2),
  coverage_type VARCHAR(100),
  deductible DECIMAL(10, 2),
  annual_premium DECIMAL(10, 2),
  status VARCHAR(50) DEFAULT 'active',
  start_date DATETIME,
  end_date DATETIME,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (partner_id) REFERENCES insurance_partners(id),
  INDEX idx_user_id (user_id),
  INDEX idx_status (status),
  INDEX idx_end_date (end_date)
);

CREATE TABLE IF NOT EXISTS insurance_coverage_options (
  id VARCHAR(36) PRIMARY KEY,
  partner_id VARCHAR(36) NOT NULL,
  name VARCHAR(255),
  description TEXT,
  coverage_limit DECIMAL(15, 2),
  additional_cost DECIMAL(10, 2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (partner_id) REFERENCES insurance_partners(id),
  INDEX idx_partner_id (partner_id)
);

CREATE TABLE IF NOT EXISTS policy_coverages (
  id VARCHAR(36) PRIMARY KEY,
  policy_id VARCHAR(36) NOT NULL,
  coverage_option_id VARCHAR(36) NOT NULL,
  added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (policy_id) REFERENCES insurance_policies(id) ON DELETE CASCADE,
  FOREIGN KEY (coverage_option_id) REFERENCES insurance_coverage_options(id),
  INDEX idx_policy_id (policy_id)
);

CREATE TABLE IF NOT EXISTS insurance_claims (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  policy_id VARCHAR(36) NOT NULL,
  claim_type VARCHAR(100),
  claim_amount DECIMAL(15, 2),
  description TEXT,
  incident_date DATETIME,
  status VARCHAR(50) DEFAULT 'submitted',
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (policy_id) REFERENCES insurance_policies(id),
  INDEX idx_user_id (user_id),
  INDEX idx_status (status)
);

CREATE TABLE IF NOT EXISTS claim_documents (
  id VARCHAR(36) PRIMARY KEY,
  claim_id VARCHAR(36) NOT NULL,
  document_type VARCHAR(100),
  file_url VARCHAR(255),
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (claim_id) REFERENCES insurance_claims(id) ON DELETE CASCADE,
  INDEX idx_claim_id (claim_id)
);

-- ============================================================================
-- INSERT SAMPLE DATA
-- ============================================================================

-- Sample Insurance Partners
INSERT IGNORE INTO insurance_partners (id, name, description, website, phone, email, is_active)
VALUES 
  ('partner-001', 'Collectibles Insurance Co', 'Leading collectibles insurance provider', 'https://collectibles-insurance.com', '1-800-COLLECT', 'info@collectibles-insurance.com', TRUE),
  ('partner-002', 'Trading Card Guard', 'Specialized trading card insurance', 'https://tradingcardguard.com', '1-800-CARDS', 'support@tradingcardguard.com', TRUE),
  ('partner-003', 'Vault Protect', 'Vault and storage insurance', 'https://vaultprotect.com', '1-800-VAULT', 'help@vaultprotect.com', TRUE);

-- Sample Grading Partnership Pricing
INSERT IGNORE INTO grading_partnership_pricing (id, grading_company, service_level, cost_per_card, estimated_turnaround_days)
VALUES 
  ('pricing-001', 'PSA', 'standard', 15.00, 30),
  ('pricing-002', 'PSA', 'express', 25.00, 14),
  ('pricing-003', 'PSA', 'rush', 50.00, 7),
  ('pricing-004', 'BGS', 'standard', 18.00, 30),
  ('pricing-005', 'BGS', 'express', 28.00, 14),
  ('pricing-006', 'BGS', 'rush', 55.00, 7),
  ('pricing-007', 'SGC', 'standard', 20.00, 30),
  ('pricing-008', 'SGC', 'express', 30.00, 14),
  ('pricing-009', 'SGC', 'rush', 60.00, 7),
  ('pricing-010', 'CGC', 'standard', 17.00, 30),
  ('pricing-011', 'CGC', 'express', 27.00, 14),
  ('pricing-012', 'CGC', 'rush', 52.00, 7);

-- Sample Insurance Coverage Options
INSERT IGNORE INTO insurance_coverage_options (id, partner_id, name, description, coverage_limit, additional_cost)
VALUES 
  ('coverage-001', 'partner-001', 'All Risk Coverage', 'Covers all types of damage and loss', 999999.99, 0.00),
  ('coverage-002', 'partner-001', 'Theft Protection', 'Additional theft coverage', 999999.99, 50.00),
  ('coverage-003', 'partner-001', 'Transit Coverage', 'Coverage during shipping', 999999.99, 25.00),
  ('coverage-004', 'partner-002', 'Grading Damage', 'Coverage for grading damage', 999999.99, 35.00),
  ('coverage-005', 'partner-002', 'Authentication', 'Authentication failure coverage', 999999.99, 40.00),
  ('coverage-006', 'partner-003', 'Vault Storage', 'Vault storage coverage', 999999.99, 0.00),
  ('coverage-007', 'partner-003', 'Climate Control', 'Climate control failure coverage', 999999.99, 30.00);
