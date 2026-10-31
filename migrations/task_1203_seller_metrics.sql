-- Task 1203: Seller Metrics Dashboard
-- Creates tables for seller performance metrics and analytics

CREATE TABLE IF NOT EXISTS seller_metrics (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL UNIQUE,
  total_listings INT DEFAULT 0,
  active_listings INT DEFAULT 0,
  sold_listings INT DEFAULT 0,
  total_revenue DECIMAL(12, 2) DEFAULT 0,
  average_price DECIMAL(10, 2) DEFAULT 0,
  total_items_sold INT DEFAULT 0,
  average_rating DECIMAL(3, 2) DEFAULT 0,
  total_reviews INT DEFAULT 0,
  positive_reviews INT DEFAULT 0,
  negative_reviews INT DEFAULT 0,
  neutral_reviews INT DEFAULT 0,
  response_rate DECIMAL(5, 2) DEFAULT 0,
  average_response_time_hours INT DEFAULT 0,
  return_rate DECIMAL(5, 2) DEFAULT 0,
  dispute_rate DECIMAL(5, 2) DEFAULT 0,
  customer_satisfaction_score DECIMAL(5, 2) DEFAULT 0,
  repeat_customer_rate DECIMAL(5, 2) DEFAULT 0,
  average_shipping_time_days INT DEFAULT 0,
  on_time_shipping_percentage DECIMAL(5, 2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_seller_id (seller_id),
  INDEX idx_total_revenue (total_revenue),
  INDEX idx_average_rating (average_rating)
);

CREATE TABLE IF NOT EXISTS seller_metrics_history (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  metric_date DATE NOT NULL,
  total_listings INT,
  active_listings INT,
  sold_listings INT,
  daily_revenue DECIMAL(12, 2),
  daily_items_sold INT,
  average_rating DECIMAL(3, 2),
  response_rate DECIMAL(5, 2),
  return_rate DECIMAL(5, 2),
  recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (seller_id) REFERENCES seller_metrics(seller_id) ON DELETE CASCADE,
  INDEX idx_seller_id (seller_id),
  INDEX idx_metric_date (metric_date),
  UNIQUE KEY unique_seller_date (seller_id, metric_date)
);

CREATE TABLE IF NOT EXISTS seller_performance_trends (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  metric_type VARCHAR(100) NOT NULL,
  trend_direction ENUM('up', 'down', 'stable') DEFAULT 'stable',
  percentage_change DECIMAL(5, 2),
  period_days INT DEFAULT 30,
  calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (seller_id) REFERENCES seller_metrics(seller_id) ON DELETE CASCADE,
  INDEX idx_seller_id (seller_id),
  INDEX idx_metric_type (metric_type)
);

CREATE TABLE IF NOT EXISTS seller_category_performance (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  category VARCHAR(255) NOT NULL,
  listings_count INT DEFAULT 0,
  sold_count INT DEFAULT 0,
  total_revenue DECIMAL(12, 2) DEFAULT 0,
  average_price DECIMAL(10, 2) DEFAULT 0,
  average_rating DECIMAL(3, 2) DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (seller_id) REFERENCES seller_metrics(seller_id) ON DELETE CASCADE,
  INDEX idx_seller_id (seller_id),
  INDEX idx_category (category),
  UNIQUE KEY unique_seller_category (seller_id, category)
);
