-- eBay Tasks 884-887 Database Tables Migration
-- Market Intelligence, Valuation, Trends, and Competitor Monitoring

-- ============================================================================
-- MARKET DATA TABLE (Task 884)
-- ============================================================================
CREATE TABLE IF NOT EXISTS ebay_market_data (
  id INT AUTO_INCREMENT PRIMARY KEY,
  search_term VARCHAR(255) NOT NULL,
  item_id VARCHAR(255),
  title VARCHAR(500),
  price DECIMAL(10, 2),
  item_condition VARCHAR(50),
  seller_id VARCHAR(255),
  listing_date TIMESTAMP NULL,
  sold_date TIMESTAMP NULL,
  sold_price DECIMAL(10, 2),
  demand_level VARCHAR(50),
  view_count INT DEFAULT 0,
  watch_count INT DEFAULT 0,
  sold_count INT DEFAULT 0,
  collected_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_search_term (search_term),
  INDEX idx_item_id (item_id),
  INDEX idx_collected_at (collected_at),
  INDEX idx_demand_level (demand_level)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- CARD VALUATIONS TABLE (Task 885)
-- ============================================================================
CREATE TABLE IF NOT EXISTS card_valuations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  card_id VARCHAR(255) UNIQUE NOT NULL,
  card_name VARCHAR(500) NOT NULL,
  item_condition VARCHAR(50),
  rarity VARCHAR(50),
  fair_market_value DECIMAL(10, 2),
  low_estimate DECIMAL(10, 2),
  high_estimate DECIMAL(10, 2),
  base_price DECIMAL(10, 2),
  condition_multiplier DECIMAL(5, 2),
  rarity_multiplier DECIMAL(5, 2),
  demand_factor DECIMAL(5, 2),
  demand_level VARCHAR(50),
  trend VARCHAR(50),
  confidence DECIMAL(5, 2),
  last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_card_id (card_id),
  INDEX idx_card_name (card_name),
  INDEX idx_item_condition (item_condition),
  INDEX idx_rarity (rarity),
  INDEX idx_trend (trend)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- VALUATION HISTORY TABLE (Task 885)
-- ============================================================================
CREATE TABLE IF NOT EXISTS card_valuation_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  card_id VARCHAR(255) NOT NULL,
  fair_market_value DECIMAL(10, 2),
  low_estimate DECIMAL(10, 2),
  high_estimate DECIMAL(10, 2),
  trend VARCHAR(50),
  confidence DECIMAL(5, 2),
  valuated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (card_id) REFERENCES card_valuations(card_id),
  INDEX idx_card_id (card_id),
  INDEX idx_valuated_at (valuated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- MARKET TRENDS TABLE (Task 886)
-- ============================================================================
CREATE TABLE IF NOT EXISTS market_trends (
  id INT AUTO_INCREMENT PRIMARY KEY,
  trend_type VARCHAR(50) NOT NULL,
  card_name VARCHAR(500),
  category VARCHAR(255),
  trend_score DECIMAL(5, 2),
  price_change DECIMAL(10, 2),
  volume_change DECIMAL(10, 2),
  demand_level VARCHAR(50),
  trend_direction VARCHAR(50),
  item_count INT DEFAULT 0,
  average_price DECIMAL(10, 2),
  period_start DATE,
  period_end DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_trend_type (trend_type),
  INDEX idx_card_name (card_name),
  INDEX idx_category (category),
  INDEX idx_period (period_start, period_end),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- SEASONAL PATTERNS TABLE (Task 886)
-- ============================================================================
CREATE TABLE IF NOT EXISTS seasonal_patterns (
  id INT AUTO_INCREMENT PRIMARY KEY,
  month VARCHAR(20) NOT NULL,
  average_price DECIMAL(10, 2),
  volume INT DEFAULT 0,
  demand_level VARCHAR(50),
  item_count INT DEFAULT 0,
  year INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_month (month),
  INDEX idx_year (year),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- DEMAND FORECAST TABLE (Task 886)
-- ============================================================================
CREATE TABLE IF NOT EXISTS demand_forecast (
  id INT AUTO_INCREMENT PRIMARY KEY,
  forecast_period INT,
  predicted_demand_level VARCHAR(50),
  confidence DECIMAL(5, 2),
  very_high_percentage DECIMAL(5, 2),
  high_percentage DECIMAL(5, 2),
  medium_percentage DECIMAL(5, 2),
  low_percentage DECIMAL(5, 2),
  forecast_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_forecast_date (forecast_date),
  INDEX idx_predicted_demand (predicted_demand_level)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- COMPETITOR MONITORING TABLE (Task 887)
-- ============================================================================
CREATE TABLE IF NOT EXISTS competitor_monitoring (
  id INT AUTO_INCREMENT PRIMARY KEY,
  competitor_seller_id VARCHAR(255) NOT NULL,
  competitor_name VARCHAR(255),
  category VARCHAR(255),
  listing_count INT DEFAULT 0,
  average_price DECIMAL(10, 2),
  min_price DECIMAL(10, 2),
  max_price DECIMAL(10, 2),
  last_checked TIMESTAMP NULL,
  added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  active BOOLEAN DEFAULT TRUE,
  INDEX idx_competitor_id (competitor_seller_id),
  INDEX idx_active (active),
  INDEX idx_last_checked (last_checked)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- COMPETITOR LISTINGS TABLE (Task 887)
-- ============================================================================
CREATE TABLE IF NOT EXISTS competitor_listings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  item_id VARCHAR(255) UNIQUE NOT NULL,
  competitor_seller_id VARCHAR(255) NOT NULL,
  title VARCHAR(500),
  price DECIMAL(10, 2),
  previous_price DECIMAL(10, 2),
  quantity INT DEFAULT 1,
  item_condition VARCHAR(50),
  listing_date TIMESTAMP NULL,
  last_checked TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (competitor_seller_id) REFERENCES competitor_monitoring(competitor_seller_id),
  INDEX idx_item_id (item_id),
  INDEX idx_competitor_id (competitor_seller_id),
  INDEX idx_last_checked (last_checked)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- COMPETITOR PRICE HISTORY TABLE (Task 887)
-- ============================================================================
CREATE TABLE IF NOT EXISTS competitor_price_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  item_id VARCHAR(255) NOT NULL,
  competitor_seller_id VARCHAR(255) NOT NULL,
  price DECIMAL(10, 2),
  price_change DECIMAL(10, 2),
  percent_change DECIMAL(5, 2),
  change_type VARCHAR(50),
  recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (item_id) REFERENCES competitor_listings(item_id),
  FOREIGN KEY (competitor_seller_id) REFERENCES competitor_monitoring(competitor_seller_id),
  INDEX idx_item_id (item_id),
  INDEX idx_competitor_id (competitor_seller_id),
  INDEX idx_recorded_at (recorded_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- PRICE ALERTS TABLE (Task 887)
-- ============================================================================
CREATE TABLE IF NOT EXISTS price_alerts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  alert_id VARCHAR(255) UNIQUE NOT NULL,
  competitor_seller_id VARCHAR(255) NOT NULL,
  item_id VARCHAR(255),
  title VARCHAR(500),
  price_change DECIMAL(10, 2),
  percent_change DECIMAL(5, 2),
  alert_type VARCHAR(50),
  acknowledged BOOLEAN DEFAULT FALSE,
  acknowledged_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (competitor_seller_id) REFERENCES competitor_monitoring(competitor_seller_id),
  INDEX idx_alert_id (alert_id),
  INDEX idx_competitor_id (competitor_seller_id),
  INDEX idx_acknowledged (acknowledged),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- COMPETITIVE ANALYSIS TABLE (Task 887)
-- ============================================================================
CREATE TABLE IF NOT EXISTS competitive_analysis (
  id INT AUTO_INCREMENT PRIMARY KEY,
  analysis_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  total_competitors INT DEFAULT 0,
  average_competitor_price DECIMAL(10, 2),
  market_position VARCHAR(255),
  price_leader VARCHAR(255),
  recommendations LONGTEXT,
  INDEX idx_analysis_date (analysis_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- MARKET RESEARCH LOG TABLE (Task 884)
-- ============================================================================
CREATE TABLE IF NOT EXISTS market_research_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  operation VARCHAR(50),
  search_term VARCHAR(255),
  status VARCHAR(50),
  details LONGTEXT,
  logged_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_operation (operation),
  INDEX idx_search_term (search_term),
  INDEX idx_status (status),
  INDEX idx_logged_at (logged_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- VALUATION LOG TABLE (Task 885)
-- ============================================================================
CREATE TABLE IF NOT EXISTS valuation_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  operation VARCHAR(50),
  card_id VARCHAR(255),
  status VARCHAR(50),
  details LONGTEXT,
  logged_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_operation (operation),
  INDEX idx_card_id (card_id),
  INDEX idx_status (status),
  INDEX idx_logged_at (logged_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- TREND ANALYSIS LOG TABLE (Task 886)
-- ============================================================================
CREATE TABLE IF NOT EXISTS trend_analysis_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  operation VARCHAR(50),
  analysis_type VARCHAR(50),
  status VARCHAR(50),
  details LONGTEXT,
  logged_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_operation (operation),
  INDEX idx_analysis_type (analysis_type),
  INDEX idx_status (status),
  INDEX idx_logged_at (logged_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- COMPETITOR MONITORING LOG TABLE (Task 887)
-- ============================================================================
CREATE TABLE IF NOT EXISTS competitor_monitoring_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  operation VARCHAR(50),
  competitor_seller_id VARCHAR(255),
  status VARCHAR(50),
  details LONGTEXT,
  logged_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_operation (operation),
  INDEX idx_competitor_id (competitor_seller_id),
  INDEX idx_status (status),
  INDEX idx_logged_at (logged_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
