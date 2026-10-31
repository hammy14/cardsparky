-- Renewals Table
-- Task 1208: Tracks subscription renewals

CREATE TABLE IF NOT EXISTS renewals (
  id INT PRIMARY KEY AUTO_INCREMENT,
  subscription_id INT NOT NULL,
  seller_id INT NOT NULL,
  renewal_date DATE NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  status ENUM('scheduled', 'processing', 'completed', 'failed', 'cancelled') DEFAULT 'scheduled',
  retry_count INT DEFAULT 0,
  next_retry_date DATETIME,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (subscription_id) REFERENCES seller_subscriptions(id),
  FOREIGN KEY (seller_id) REFERENCES sellers(id),
  INDEX idx_seller_id (seller_id),
  INDEX idx_subscription_id (subscription_id),
  INDEX idx_status (status),
  INDEX idx_renewal_date (renewal_date),
  INDEX idx_next_retry_date (next_retry_date)
);
