-- Task 1330: Wishlist & Price Alert System
-- Creates tables for wishlists, price tracking, and alerts

CREATE TABLE IF NOT EXISTS wishlists (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  wishlist_name VARCHAR(255) NOT NULL,
  description TEXT,
  is_public BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user_id (user_id),
  INDEX idx_is_public (is_public)
);

CREATE TABLE IF NOT EXISTS wishlist_items (
  id INT PRIMARY KEY AUTO_INCREMENT,
  wishlist_id INT NOT NULL,
  card_id INT NOT NULL,
  target_price DECIMAL(10, 2),
  current_price DECIMAL(10, 2),
  added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  notes TEXT,
  FOREIGN KEY (wishlist_id) REFERENCES wishlists(id) ON DELETE CASCADE,
  INDEX idx_wishlist_id (wishlist_id),
  INDEX idx_card_id (card_id)
);

CREATE TABLE IF NOT EXISTS price_alerts (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  card_id INT NOT NULL,
  alert_type ENUM('price_drop', 'price_increase', 'price_range', 'availability') DEFAULT 'price_drop',
  trigger_price DECIMAL(10, 2),
  trigger_percentage INT,
  current_price DECIMAL(10, 2),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user_id (user_id),
  INDEX idx_card_id (card_id),
  INDEX idx_is_active (is_active)
);

CREATE TABLE IF NOT EXISTS price_history (
  id INT PRIMARY KEY AUTO_INCREMENT,
  card_id INT NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  source VARCHAR(100),
  recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_card_id (card_id),
  INDEX idx_recorded_at (recorded_at)
);

CREATE TABLE IF NOT EXISTS alert_notifications (
  id INT PRIMARY KEY AUTO_INCREMENT,
  alert_id INT NOT NULL,
  user_id INT NOT NULL,
  card_id INT NOT NULL,
  notification_type VARCHAR(50),
  old_price DECIMAL(10, 2),
  new_price DECIMAL(10, 2),
  price_change DECIMAL(10, 2),
  percentage_change DECIMAL(5, 2),
  message TEXT,
  is_sent BOOLEAN DEFAULT FALSE,
  sent_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (alert_id) REFERENCES price_alerts(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id),
  INDEX idx_is_sent (is_sent),
  INDEX idx_created_at (created_at)
);

CREATE TABLE IF NOT EXISTS alert_preferences (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL UNIQUE,
  email_notifications BOOLEAN DEFAULT TRUE,
  push_notifications BOOLEAN DEFAULT TRUE,
  sms_notifications BOOLEAN DEFAULT FALSE,
  notification_frequency VARCHAR(50) DEFAULT 'immediate',
  quiet_hours_start TIME,
  quiet_hours_end TIME,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS wishlist_shares (
  id INT PRIMARY KEY AUTO_INCREMENT,
  wishlist_id INT NOT NULL,
  shared_with_user_id INT,
  share_token VARCHAR(255) UNIQUE,
  permission_level VARCHAR(50) DEFAULT 'view',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (wishlist_id) REFERENCES wishlists(id) ON DELETE CASCADE,
  INDEX idx_wishlist_id (wishlist_id),
  INDEX idx_share_token (share_token)
);

CREATE TABLE IF NOT EXISTS price_alert_history (
  id INT PRIMARY KEY AUTO_INCREMENT,
  alert_id INT NOT NULL,
  triggered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  old_price DECIMAL(10, 2),
  new_price DECIMAL(10, 2),
  action_taken VARCHAR(100),
  FOREIGN KEY (alert_id) REFERENCES price_alerts(id) ON DELETE CASCADE,
  INDEX idx_alert_id (alert_id),
  INDEX idx_triggered_at (triggered_at)
);

-- Insert default alert preferences for existing users
INSERT INTO alert_preferences (user_id, email_notifications, push_notifications)
SELECT id, TRUE, TRUE FROM users
WHERE id NOT IN (SELECT user_id FROM alert_preferences)
ON DUPLICATE KEY UPDATE user_id = user_id;

</content>
</invoke>