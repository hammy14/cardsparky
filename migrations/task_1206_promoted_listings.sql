-- Task 1206: Promoted Listings System
-- Creates tables for listing promotion and visibility management

CREATE TABLE IF NOT EXISTS promoted_listings (
  id INT PRIMARY KEY AUTO_INCREMENT,
  listing_id INT NOT NULL,
  seller_id INT NOT NULL,
  promotion_type ENUM('featured', 'highlighted', 'top_placement', 'category_featured', 'homepage_featured') DEFAULT 'featured',
  promotion_status ENUM('active', 'paused', 'expired', 'cancelled') DEFAULT 'active',
  start_date TIMESTAMP NOT NULL,
  end_date TIMESTAMP NOT NULL,
  promotion_cost DECIMAL(10, 2) NOT NULL,
  payment_status ENUM('pending', 'completed', 'refunded') DEFAULT 'pending',
  visibility_boost_percentage INT DEFAULT 50,
  click_through_rate DECIMAL(5, 2) DEFAULT 0,
  impressions INT DEFAULT 0,
  clicks INT DEFAULT 0,
  conversions INT DEFAULT 0,
  roi DECIMAL(5, 2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (seller_id) REFERENCES seller_metrics(seller_id) ON DELETE CASCADE,
  INDEX idx_seller_id (seller_id),
  INDEX idx_promotion_status (promotion_status),
  INDEX idx_start_date (start_date),
  INDEX idx_end_date (end_date)
);

CREATE TABLE IF NOT EXISTS promotion_packages (
  id INT PRIMARY KEY AUTO_INCREMENT,
  package_name VARCHAR(100) NOT NULL UNIQUE,
  package_type ENUM('basic', 'standard', 'premium', 'elite') DEFAULT 'standard',
  description TEXT,
  duration_days INT NOT NULL,
  cost DECIMAL(10, 2) NOT NULL,
  visibility_boost_percentage INT DEFAULT 50,
  placement_priority INT DEFAULT 5,
  max_listings_per_month INT,
  features JSON,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_package_type (package_type),
  INDEX idx_is_active (is_active)
);

CREATE TABLE IF NOT EXISTS promotion_analytics (
  id INT PRIMARY KEY AUTO_INCREMENT,
  promoted_listing_id INT NOT NULL,
  seller_id INT NOT NULL,
  analytics_date DATE NOT NULL,
  daily_impressions INT DEFAULT 0,
  daily_clicks INT DEFAULT 0,
  daily_conversions INT DEFAULT 0,
  daily_revenue DECIMAL(12, 2) DEFAULT 0,
  ctr DECIMAL(5, 2) DEFAULT 0,
  conversion_rate DECIMAL(5, 2) DEFAULT 0,
  average_position INT DEFAULT 0,
  recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (promoted_listing_id) REFERENCES promoted_listings(id) ON DELETE CASCADE,
  FOREIGN KEY (seller_id) REFERENCES seller_metrics(seller_id) ON DELETE CASCADE,
  INDEX idx_seller_id (seller_id),
  INDEX idx_analytics_date (analytics_date),
  UNIQUE KEY unique_listing_date (promoted_listing_id, analytics_date)
);

CREATE TABLE IF NOT EXISTS promotion_campaigns (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  campaign_name VARCHAR(255) NOT NULL,
  campaign_description TEXT,
  campaign_status ENUM('draft', 'active', 'paused', 'completed', 'cancelled') DEFAULT 'draft',
  start_date TIMESTAMP,
  end_date TIMESTAMP,
  budget DECIMAL(12, 2),
  spent DECIMAL(12, 2) DEFAULT 0,
  target_audience JSON,
  promoted_listings_count INT DEFAULT 0,
  total_impressions INT DEFAULT 0,
  total_clicks INT DEFAULT 0,
  total_conversions INT DEFAULT 0,
  total_revenue DECIMAL(12, 2) DEFAULT 0,
  roi DECIMAL(5, 2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (seller_id) REFERENCES seller_metrics(seller_id) ON DELETE CASCADE,
  INDEX idx_seller_id (seller_id),
  INDEX idx_campaign_status (campaign_status)
);

CREATE TABLE IF NOT EXISTS promotion_history (
  id INT PRIMARY KEY AUTO_INCREMENT,
  promoted_listing_id INT NOT NULL,
  seller_id INT NOT NULL,
  action VARCHAR(100) NOT NULL,
  action_details JSON,
  action_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (promoted_listing_id) REFERENCES promoted_listings(id) ON DELETE CASCADE,
  FOREIGN KEY (seller_id) REFERENCES seller_metrics(seller_id) ON DELETE CASCADE,
  INDEX idx_seller_id (seller_id),
  INDEX idx_action_date (action_date)
);
