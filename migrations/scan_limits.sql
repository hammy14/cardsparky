-- Scan Limits Table
-- Task 1209: Defines monthly scan limits per subscription plan

CREATE TABLE IF NOT EXISTS scan_limits (
  id INT PRIMARY KEY AUTO_INCREMENT,
  plan_id INT NOT NULL,
  monthly_limit INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (plan_id) REFERENCES subscription_plans(id),
  UNIQUE KEY unique_plan (plan_id),
  INDEX idx_plan_id (plan_id)
);

-- Card Scans Table
-- Tracks all card scans by sellers

CREATE TABLE IF NOT EXISTS card_scans (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  card_data JSON,
  scan_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  status ENUM('pending', 'completed', 'failed') DEFAULT 'pending',
  is_overage BOOLEAN DEFAULT FALSE,
  overage_cost DECIMAL(10, 2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (seller_id) REFERENCES sellers(id),
  INDEX idx_seller_id (seller_id),
  INDEX idx_scan_date (scan_date),
  INDEX idx_status (status),
  INDEX idx_is_overage (is_overage)
);

-- Overage Pricing Table
-- Defines pricing for overage scans

CREATE TABLE IF NOT EXISTS overage_pricing (
  id INT PRIMARY KEY AUTO_INCREMENT,
  plan_id INT NOT NULL,
  price_per_scan DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (plan_id) REFERENCES subscription_plans(id),
  UNIQUE KEY unique_plan (plan_id),
  INDEX idx_plan_id (plan_id)
);

-- Overage Charges Table
-- Tracks overage scan charges

CREATE TABLE IF NOT EXISTS overage_charges (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  scan_id INT NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  status ENUM('pending', 'charged', 'refunded') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (seller_id) REFERENCES sellers(id),
  FOREIGN KEY (scan_id) REFERENCES card_scans(id),
  INDEX idx_seller_id (seller_id),
  INDEX idx_scan_id (scan_id),
  INDEX idx_status (status)
);
