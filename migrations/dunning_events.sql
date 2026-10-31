-- Dunning Events Table
-- Task 1208: Tracks failed payment events and recovery attempts

CREATE TABLE IF NOT EXISTS dunning_events (
  id INT PRIMARY KEY AUTO_INCREMENT,
  subscription_id INT NOT NULL,
  seller_id INT NOT NULL,
  event_type ENUM('payment_failed', 'retry_scheduled', 'suspended', 'resumed', 'cancelled') NOT NULL,
  retry_count INT DEFAULT 0,
  next_retry_date DATETIME,
  status ENUM('active', 'resolved', 'cancelled') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (subscription_id) REFERENCES seller_subscriptions(id),
  FOREIGN KEY (seller_id) REFERENCES sellers(id),
  INDEX idx_seller_id (seller_id),
  INDEX idx_subscription_id (subscription_id),
  INDEX idx_status (status),
  INDEX idx_event_type (event_type),
  INDEX idx_next_retry_date (next_retry_date)
);
