-- Proration Records Table
-- Task 1208: Tracks mid-cycle plan changes and proration calculations

CREATE TABLE IF NOT EXISTS proration_records (
  id INT PRIMARY KEY AUTO_INCREMENT,
  subscription_id INT NOT NULL,
  seller_id INT NOT NULL,
  change_type ENUM('upgrade', 'downgrade') NOT NULL,
  old_plan_id INT,
  new_plan_id INT NOT NULL,
  credit_amount DECIMAL(10, 2) NOT NULL,
  charge_amount DECIMAL(10, 2) NOT NULL,
  net_amount DECIMAL(10, 2) NOT NULL,
  effective_date DATE NOT NULL,
  status ENUM('pending', 'applied', 'cancelled') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (subscription_id) REFERENCES seller_subscriptions(id),
  FOREIGN KEY (seller_id) REFERENCES sellers(id),
  FOREIGN KEY (old_plan_id) REFERENCES subscription_plans(id),
  FOREIGN KEY (new_plan_id) REFERENCES subscription_plans(id),
  INDEX idx_seller_id (seller_id),
  INDEX idx_subscription_id (subscription_id),
  INDEX idx_status (status),
  INDEX idx_change_type (change_type),
  INDEX idx_effective_date (effective_date)
);
