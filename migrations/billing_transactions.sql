-- Billing Transactions Table
-- Task 1208: Stores all billing transactions

CREATE TABLE IF NOT EXISTS billing_transactions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  subscription_id INT NOT NULL,
  seller_id INT NOT NULL,
  transaction_type ENUM('charge', 'refund', 'credit') NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'usd',
  payment_method VARCHAR(50),
  payment_gateway VARCHAR(50),
  gateway_transaction_id VARCHAR(255),
  status ENUM('pending', 'completed', 'failed', 'cancelled') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (subscription_id) REFERENCES seller_subscriptions(id),
  FOREIGN KEY (seller_id) REFERENCES sellers(id),
  INDEX idx_seller_id (seller_id),
  INDEX idx_subscription_id (subscription_id),
  INDEX idx_status (status),
  INDEX idx_created_at (created_at)
);
