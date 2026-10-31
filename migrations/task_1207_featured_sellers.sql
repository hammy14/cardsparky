-- Task 1207: Featured Sellers System
-- Creates tables for featured seller program and management

CREATE TABLE IF NOT EXISTS featured_sellers (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL UNIQUE,
  featured_status ENUM('active', 'inactive', 'suspended', 'pending') DEFAULT 'pending',
  feature_start_date TIMESTAMP,
  feature_end_date TIMESTAMP,
  feature_tier ENUM('bronze', 'silver', 'gold', 'platinum') DEFAULT 'bronze',
  feature_cost_monthly DECIMAL(10, 2) DEFAULT 0,
  feature_cost_annual DECIMAL(10, 2),
  auto_renew BOOLEAN DEFAULT TRUE,
  featured_badge_display BOOLEAN DEFAULT TRUE,
  homepage_featured BOOLEAN DEFAULT FALSE,
  category_featured BOOLEAN DEFAULT FALSE,
  search_boost_percentage INT DEFAULT 25,
  seller_profile_boost BOOLEAN DEFAULT FALSE,
  priority_customer_support BOOLEAN DEFAULT FALSE,
  marketing_materials_access BOOLEAN DEFAULT FALSE,
  performance_requirements JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (seller_id) REFERENCES seller_metrics(seller_id) ON DELETE CASCADE,
  INDEX idx_seller_id (seller_id),
  INDEX idx_featured_status (featured_status),
  INDEX idx_feature_tier (feature_tier)
);

CREATE TABLE IF NOT EXISTS featured_seller_tiers (
  id INT PRIMARY KEY AUTO_INCREMENT,
  tier_name VARCHAR(100) NOT NULL UNIQUE,
  tier_level INT NOT NULL UNIQUE,
  description TEXT,
  monthly_cost DECIMAL(10, 2),
  annual_cost DECIMAL(10, 2),
  min_seller_rating DECIMAL(3, 2) DEFAULT 4.5,
  min_positive_feedback_percentage DECIMAL(5, 2) DEFAULT 95,
  max_return_rate DECIMAL(5, 2) DEFAULT 5,
  min_sales_per_month INT DEFAULT 10,
  homepage_placement BOOLEAN DEFAULT FALSE,
  category_placement BOOLEAN DEFAULT FALSE,
  search_boost_percentage INT DEFAULT 25,
  badge_color VARCHAR(50),
  features JSON,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_tier_level (tier_level),
  INDEX idx_is_active (is_active)
);

CREATE TABLE IF NOT EXISTS featured_seller_requirements (
  id INT PRIMARY KEY AUTO_INCREMENT,
  featured_seller_id INT NOT NULL,
  seller_id INT NOT NULL,
  requirement_type VARCHAR(100) NOT NULL,
  requirement_value VARCHAR(255),
  is_met BOOLEAN DEFAULT FALSE,
  last_checked TIMESTAMP,
  check_frequency_days INT DEFAULT 7,
  FOREIGN KEY (featured_seller_id) REFERENCES featured_sellers(id) ON DELETE CASCADE,
  FOREIGN KEY (seller_id) REFERENCES seller_metrics(seller_id) ON DELETE CASCADE,
  INDEX idx_seller_id (seller_id),
  INDEX idx_requirement_type (requirement_type)
);

CREATE TABLE IF NOT EXISTS featured_seller_analytics (
  id INT PRIMARY KEY AUTO_INCREMENT,
  featured_seller_id INT NOT NULL,
  seller_id INT NOT NULL,
  analytics_date DATE NOT NULL,
  profile_views INT DEFAULT 0,
  listing_impressions INT DEFAULT 0,
  listing_clicks INT DEFAULT 0,
  sales_count INT DEFAULT 0,
  sales_revenue DECIMAL(12, 2) DEFAULT 0,
  average_order_value DECIMAL(10, 2) DEFAULT 0,
  new_customers INT DEFAULT 0,
  repeat_customers INT DEFAULT 0,
  recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (featured_seller_id) REFERENCES featured_sellers(id) ON DELETE CASCADE,
  FOREIGN KEY (seller_id) REFERENCES seller_metrics(seller_id) ON DELETE CASCADE,
  INDEX idx_seller_id (seller_id),
  INDEX idx_analytics_date (analytics_date),
  UNIQUE KEY unique_seller_date (featured_seller_id, analytics_date)
);

CREATE TABLE IF NOT EXISTS featured_seller_payments (
  id INT PRIMARY KEY AUTO_INCREMENT,
  featured_seller_id INT NOT NULL,
  seller_id INT NOT NULL,
  payment_amount DECIMAL(10, 2) NOT NULL,
  payment_date DATE NOT NULL,
  payment_method VARCHAR(100),
  payment_status ENUM('pending', 'completed', 'failed', 'refunded') DEFAULT 'pending',
  payment_reference VARCHAR(255),
  invoice_number VARCHAR(100),
  billing_period_start DATE,
  billing_period_end DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (featured_seller_id) REFERENCES featured_sellers(id) ON DELETE CASCADE,
  FOREIGN KEY (seller_id) REFERENCES seller_metrics(seller_id) ON DELETE CASCADE,
  INDEX idx_seller_id (seller_id),
  INDEX idx_payment_status (payment_status),
  INDEX idx_payment_date (payment_date)
);

CREATE TABLE IF NOT EXISTS featured_seller_history (
  id INT PRIMARY KEY AUTO_INCREMENT,
  featured_seller_id INT NOT NULL,
  seller_id INT NOT NULL,
  action VARCHAR(100) NOT NULL,
  action_details JSON,
  action_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (featured_seller_id) REFERENCES featured_sellers(id) ON DELETE CASCADE,
  FOREIGN KEY (seller_id) REFERENCES seller_metrics(seller_id) ON DELETE CASCADE,
  INDEX idx_seller_id (seller_id),
  INDEX idx_action_date (action_date)
);
