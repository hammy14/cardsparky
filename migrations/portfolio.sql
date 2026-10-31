-- Portfolio Tables
-- Task 1211: Portfolio management and tracking

-- Portfolio Cards Table
-- Tracks all cards in seller's portfolio

CREATE TABLE IF NOT EXISTS portfolio_cards (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  card_name VARCHAR(255) NOT NULL,
  player_name VARCHAR(255) NOT NULL,
  card_year INT,
  grade DECIMAL(3, 1),
  purchase_price DECIMAL(10, 2) NOT NULL,
  current_value DECIMAL(10, 2) NOT NULL,
  purchase_date TIMESTAMP,
  sold_date TIMESTAMP,
  status ENUM('active', 'sold') DEFAULT 'active',
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (seller_id) REFERENCES sellers(id),
  INDEX idx_seller_id (seller_id),
  INDEX idx_status (status),
  INDEX idx_player_name (player_name),
  INDEX idx_grade (grade),
  INDEX idx_card_year (card_year),
  INDEX idx_purchase_date (purchase_date)
);

-- Portfolio Sales Table
-- Tracks all card sales from portfolio

CREATE TABLE IF NOT EXISTS portfolio_sales (
  id INT PRIMARY KEY AUTO_INCREMENT,
  card_id INT NOT NULL,
  seller_id INT NOT NULL,
  purchase_price DECIMAL(10, 2) NOT NULL,
  sale_price DECIMAL(10, 2) NOT NULL,
  gain_loss DECIMAL(10, 2) NOT NULL,
  gain_loss_percent DECIMAL(8, 2),
  sale_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  purchase_date TIMESTAMP,
  card_name VARCHAR(255),
  player_name VARCHAR(255),
  card_year INT,
  grade DECIMAL(3, 1),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (card_id) REFERENCES portfolio_cards(id),
  FOREIGN KEY (seller_id) REFERENCES sellers(id),
  INDEX idx_seller_id (seller_id),
  INDEX idx_card_id (card_id),
  INDEX idx_sale_date (sale_date),
  INDEX idx_gain_loss (gain_loss),
  INDEX idx_player_name (player_name),
  INDEX idx_card_year (card_year)
);

-- Portfolio Statistics Table
-- Cached portfolio statistics for performance

CREATE TABLE IF NOT EXISTS portfolio_statistics (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL UNIQUE,
  total_cards INT DEFAULT 0,
  total_value DECIMAL(12, 2) DEFAULT 0,
  total_cost DECIMAL(12, 2) DEFAULT 0,
  unrealized_gain_loss DECIMAL(12, 2) DEFAULT 0,
  realized_gain_loss DECIMAL(12, 2) DEFAULT 0,
  total_sales INT DEFAULT 0,
  win_rate DECIMAL(5, 2) DEFAULT 0,
  average_holding_days INT DEFAULT 0,
  last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (seller_id) REFERENCES sellers(id),
  INDEX idx_seller_id (seller_id)
);
