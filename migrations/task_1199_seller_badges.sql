-- Task 1199: Seller Badges
-- Create seller_badges table for 4-tier badge system

CREATE TABLE IF NOT EXISTS seller_badges (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  badge_type ENUM('new', 'verified', 'gold_star', 'certified') NOT NULL,
  earned_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_date TIMESTAMP NULL,
  is_active BOOLEAN DEFAULT TRUE,
  requirements_met JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (seller_id) REFERENCES sellers(id) ON DELETE CASCADE,
  UNIQUE KEY unique_seller_badge (seller_id, badge_type),
  INDEX idx_seller_id (seller_id),
  INDEX idx_badge_type (badge_type),
  INDEX idx_is_active (is_active)
);

-- Create seller_badge_requirements table to track badge criteria
CREATE TABLE IF NOT EXISTS seller_badge_requirements (
  id INT PRIMARY KEY AUTO_INCREMENT,
  badge_type ENUM('new', 'verified', 'gold_star', 'certified') NOT NULL,
  requirement_name VARCHAR(255) NOT NULL,
  requirement_value VARCHAR(255),
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_requirement (badge_type, requirement_name)
);

-- Create seller_badge_history table to track badge changes
CREATE TABLE IF NOT EXISTS seller_badge_history (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  badge_type ENUM('new', 'verified', 'gold_star', 'certified') NOT NULL,
  action ENUM('earned', 'lost', 'renewed', 'revoked') NOT NULL,
  reason TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (seller_id) REFERENCES sellers(id) ON DELETE CASCADE,
  INDEX idx_seller_id (seller_id),
  INDEX idx_created_at (created_at)
);

-- Insert default badge requirements
INSERT INTO seller_badge_requirements (badge_type, requirement_name, requirement_value, description) VALUES
('new', 'account_age_days', '0', 'New seller badge - no age requirement'),
('new', 'min_listings', '1', 'Must have at least 1 listing'),
('verified', 'account_age_days', '30', 'Account must be at least 30 days old'),
('verified', 'min_listings', '5', 'Must have at least 5 listings'),
('verified', 'min_rating', '4.5', 'Must have average rating of 4.5 or higher'),
('verified', 'min_reviews', '10', 'Must have at least 10 reviews'),
('gold_star', 'account_age_days', '90', 'Account must be at least 90 days old'),
('gold_star', 'min_listings', '20', 'Must have at least 20 listings'),
('gold_star', 'min_rating', '4.8', 'Must have average rating of 4.8 or higher'),
('gold_star', 'min_reviews', '50', 'Must have at least 50 reviews'),
('gold_star', 'response_rate', '95', 'Must have 95% or higher response rate'),
('certified', 'account_age_days', '180', 'Account must be at least 180 days old'),
('certified', 'min_listings', '50', 'Must have at least 50 listings'),
('certified', 'min_rating', '4.9', 'Must have average rating of 4.9 or higher'),
('certified', 'min_reviews', '100', 'Must have at least 100 reviews'),
('certified', 'response_rate', '98', 'Must have 98% or higher response rate'),
('certified', 'return_rate', '2', 'Must have return rate of 2% or lower');
