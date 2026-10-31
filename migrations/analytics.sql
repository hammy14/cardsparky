-- Analytics Tables
-- Task 1213: Advanced analytics and reporting

CREATE TABLE IF NOT EXISTS analytics_reports (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  report_name VARCHAR(255) NOT NULL,
  report_data LONGTEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (seller_id) REFERENCES sellers(id),
  INDEX idx_seller_id (seller_id),
  INDEX idx_created_at (created_at)
);

CREATE TABLE IF NOT EXISTS analytics_events (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  event_type VARCHAR(100),
  event_data JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (seller_id) REFERENCES sellers(id),
  INDEX idx_seller_id (seller_id),
  INDEX idx_event_type (event_type),
  INDEX idx_created_at (created_at)
);
