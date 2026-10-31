-- Grading Limits Table
-- Task 1210: Defines monthly AI grading limits per subscription plan

CREATE TABLE IF NOT EXISTS grading_limits (
  id INT PRIMARY KEY AUTO_INCREMENT,
  plan_id INT NOT NULL,
  monthly_limit INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (plan_id) REFERENCES subscription_plans(id),
  UNIQUE KEY unique_plan (plan_id),
  INDEX idx_plan_id (plan_id)
);

-- AI Gradings Table
-- Tracks all AI card gradings by sellers

CREATE TABLE IF NOT EXISTS ai_gradings (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  card_id INT,
  grading_data JSON,
  grading_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  status ENUM('pending', 'completed', 'failed') DEFAULT 'pending',
  confidence_score DECIMAL(3, 2),
  is_overage BOOLEAN DEFAULT FALSE,
  overage_cost DECIMAL(10, 2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (seller_id) REFERENCES sellers(id),
  INDEX idx_seller_id (seller_id),
  INDEX idx_card_id (card_id),
  INDEX idx_grading_date (grading_date),
  INDEX idx_status (status),
  INDEX idx_confidence_score (confidence_score),
  INDEX idx_is_overage (is_overage)
);

-- Grading Overage Pricing Table
-- Defines pricing for overage gradings

CREATE TABLE IF NOT EXISTS grading_overage_pricing (
  id INT PRIMARY KEY AUTO_INCREMENT,
  plan_id INT NOT NULL,
  price_per_grading DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (plan_id) REFERENCES subscription_plans(id),
  UNIQUE KEY unique_plan (plan_id),
  INDEX idx_plan_id (plan_id)
);

-- Grading Overage Charges Table
-- Tracks overage grading charges

CREATE TABLE IF NOT EXISTS grading_overage_charges (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  grading_id INT NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  status ENUM('pending', 'charged', 'refunded') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (seller_id) REFERENCES sellers(id),
  FOREIGN KEY (grading_id) REFERENCES ai_gradings(id),
  INDEX idx_seller_id (seller_id),
  INDEX idx_grading_id (grading_id),
  INDEX idx_status (status)
);
