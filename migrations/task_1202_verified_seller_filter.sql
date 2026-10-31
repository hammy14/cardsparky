-- Task 1202: Verified Seller Filter
-- Creates tables for seller verification and filtering

CREATE TABLE IF NOT EXISTS seller_verification (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL UNIQUE,
  verification_status ENUM('pending', 'verified', 'rejected', 'suspended') DEFAULT 'pending',
  verification_date TIMESTAMP,
  verification_score INT DEFAULT 0,
  positive_feedback_count INT DEFAULT 0,
  negative_feedback_count INT DEFAULT 0,
  feedback_percentage DECIMAL(5, 2) DEFAULT 0,
  years_selling INT DEFAULT 0,
  total_sales INT DEFAULT 0,
  return_rate DECIMAL(5, 2) DEFAULT 0,
  response_time_hours INT,
  shipping_on_time_percentage DECIMAL(5, 2) DEFAULT 0,
  item_as_described_percentage DECIMAL(5, 2) DEFAULT 0,
  communication_rating DECIMAL(3, 2) DEFAULT 0,
  verified_by_admin INT,
  verification_notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_seller_id (seller_id),
  INDEX idx_verification_status (verification_status),
  INDEX idx_verification_score (verification_score)
);

CREATE TABLE IF NOT EXISTS seller_badges (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  badge_type ENUM('verified', 'top_rated', 'fast_shipper', 'responsive', 'trusted', 'expert') NOT NULL,
  earned_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expiry_date TIMESTAMP,
  is_active BOOLEAN DEFAULT TRUE,
  FOREIGN KEY (seller_id) REFERENCES seller_verification(seller_id) ON DELETE CASCADE,
  INDEX idx_seller_id (seller_id),
  INDEX idx_badge_type (badge_type),
  UNIQUE KEY unique_seller_badge (seller_id, badge_type)
);

CREATE TABLE IF NOT EXISTS seller_filter_preferences (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL UNIQUE,
  min_verification_score INT DEFAULT 0,
  require_verified_only BOOLEAN DEFAULT FALSE,
  min_feedback_percentage DECIMAL(5, 2) DEFAULT 0,
  max_return_rate DECIMAL(5, 2) DEFAULT 100,
  min_response_time_hours INT DEFAULT 0,
  preferred_badges JSON,
  exclude_sellers JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id)
);

CREATE TABLE IF NOT EXISTS seller_filter_history (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  filter_applied JSON,
  results_count INT,
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_id (user_id),
  INDEX idx_applied_at (applied_at)
);
