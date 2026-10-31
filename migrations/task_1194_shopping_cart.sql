-- Task 1194: Shopping Cart with Multi-Seller Support
-- Creates tables for shopping cart management

CREATE TABLE IF NOT EXISTS shopping_carts (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user_id (user_id)
);

CREATE TABLE IF NOT EXISTS cart_items (
  id INT PRIMARY KEY AUTO_INCREMENT,
  cart_id INT NOT NULL,
  card_id INT NOT NULL,
  seller_id INT NOT NULL,
  quantity INT DEFAULT 1,
  price DECIMAL(10, 2) NOT NULL,
  condition VARCHAR(50),
  added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (cart_id) REFERENCES shopping_carts(id) ON DELETE CASCADE,
  INDEX idx_cart_id (cart_id),
  INDEX idx_seller_id (seller_id),
  UNIQUE KEY unique_cart_item (cart_id, card_id, seller_id)
);

CREATE TABLE IF NOT EXISTS sellers (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_name VARCHAR(255) NOT NULL,
  seller_key VARCHAR(100) UNIQUE,
  description TEXT,
  rating DECIMAL(3, 2),
  shipping_cost DECIMAL(10, 2) DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_seller_key (seller_key)
);

CREATE TABLE IF NOT EXISTS seller_shipping_rates (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  shipping_method VARCHAR(100),
  base_cost DECIMAL(10, 2),
  per_item_cost DECIMAL(10, 2),
  max_items INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (seller_id) REFERENCES sellers(id) ON DELETE CASCADE,
  INDEX idx_seller_id (seller_id)
);

CREATE TABLE IF NOT EXISTS cart_sessions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  session_token VARCHAR(255) UNIQUE NOT NULL,
  user_id INT,
  cart_data JSON,
  expires_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_session_token (session_token),
  INDEX idx_user_id (user_id)
);

-- Insert sample sellers
INSERT INTO sellers (seller_name, seller_key, description, rating, shipping_cost) VALUES
('CardSparky Direct', 'cardsparky-direct', 'Official CardSparky seller', 5.0, 3.99),
('Premium Cards Co', 'premium-cards', 'High-quality graded cards', 4.8, 5.99),
('Budget Cards', 'budget-cards', 'Affordable card selection', 4.5, 2.99),
('Vintage Collectibles', 'vintage-collectibles', 'Rare and vintage cards', 4.9, 7.99),
('Sports Card Hub', 'sports-card-hub', 'Sports cards specialist', 4.7, 4.99);

-- Insert shipping rates
INSERT INTO seller_shipping_rates (seller_id, shipping_method, base_cost, per_item_cost, max_items) VALUES
((SELECT id FROM sellers WHERE seller_key = 'cardsparky-direct'), 'Standard', 3.99, 0.50, 100),
((SELECT id FROM sellers WHERE seller_key = 'cardsparky-direct'), 'Express', 9.99, 1.00, 100),
((SELECT id FROM sellers WHERE seller_key = 'premium-cards'), 'Standard', 5.99, 0.75, 50),
((SELECT id FROM sellers WHERE seller_key = 'premium-cards'), 'Express', 14.99, 1.50, 50),
((SELECT id FROM sellers WHERE seller_key = 'budget-cards'), 'Standard', 2.99, 0.25, 200),
((SELECT id FROM sellers WHERE seller_key = 'budget-cards'), 'Express', 7.99, 0.50, 200);
