-- Phase 3 Remaining Tables
-- Tasks 1214-1225

-- Tax Deductions Table (Task 1214)
CREATE TABLE IF NOT EXISTS tax_deductions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  tax_year INT NOT NULL,
  category VARCHAR(100),
  amount DECIMAL(10, 2),
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (seller_id) REFERENCES sellers(id),
  INDEX idx_seller_id (seller_id),
  INDEX idx_tax_year (tax_year)
);

-- Deal Alerts Table (Task 1215)
CREATE TABLE IF NOT EXISTS deal_alerts (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  alert_name VARCHAR(255),
  criteria JSON,
  is_active BOOLEAN DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (seller_id) REFERENCES sellers(id),
  INDEX idx_seller_id (seller_id)
);

-- Alert Notifications Table (Task 1215)
CREATE TABLE IF NOT EXISTS alert_notifications (
  id INT PRIMARY KEY AUTO_INCREMENT,
  alert_id INT NOT NULL,
  deal_data JSON,
  sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (alert_id) REFERENCES deal_alerts(id),
  INDEX idx_alert_id (alert_id)
);

-- API Keys Table (Task 1216)
CREATE TABLE IF NOT EXISTS api_keys (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  key_name VARCHAR(255),
  api_key_hash VARCHAR(255) UNIQUE,
  permissions JSON,
  is_active BOOLEAN DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_used TIMESTAMP,
  
  FOREIGN KEY (seller_id) REFERENCES sellers(id),
  INDEX idx_seller_id (seller_id)
);

-- API Requests Table (Task 1216)
CREATE TABLE IF NOT EXISTS api_requests (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  api_key_id INT,
  endpoint VARCHAR(255),
  method VARCHAR(10),
  response_time_ms INT,
  status_code INT,
  request_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (seller_id) REFERENCES sellers(id),
  FOREIGN KEY (api_key_id) REFERENCES api_keys(id),
  INDEX idx_seller_id (seller_id),
  INDEX idx_request_date (request_date)
);

-- Scheduled Exports Table (Task 1217)
CREATE TABLE IF NOT EXISTS scheduled_exports (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  export_type VARCHAR(50),
  frequency VARCHAR(50),
  email VARCHAR(255),
  is_active BOOLEAN DEFAULT 1,
  last_run TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (seller_id) REFERENCES sellers(id),
  INDEX idx_seller_id (seller_id)
);

-- PSA Population Table (Task 1220)
CREATE TABLE IF NOT EXISTS psa_population (
  id INT PRIMARY KEY AUTO_INCREMENT,
  card_name VARCHAR(255),
  card_year INT,
  grade DECIMAL(3, 1),
  total_graded INT,
  highest_grade DECIMAL(3, 1),
  lowest_grade DECIMAL(3, 1),
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_card_name (card_name),
  INDEX idx_card_year (card_year),
  INDEX idx_grade (grade)
);

-- BGS Population Table (Task 1221)
CREATE TABLE IF NOT EXISTS bgs_population (
  id INT PRIMARY KEY AUTO_INCREMENT,
  card_name VARCHAR(255),
  card_year INT,
  grade DECIMAL(3, 1),
  total_graded INT,
  highest_grade DECIMAL(3, 1),
  lowest_grade DECIMAL(3, 1),
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_card_name (card_name),
  INDEX idx_card_year (card_year),
  INDEX idx_grade (grade)
);

-- SGC Population Table (Task 1222)
CREATE TABLE IF NOT EXISTS sgc_population (
  id INT PRIMARY KEY AUTO_INCREMENT,
  card_name VARCHAR(255),
  card_year INT,
  grade DECIMAL(3, 1),
  total_graded INT,
  highest_grade DECIMAL(3, 1),
  lowest_grade DECIMAL(3, 1),
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_card_name (card_name),
  INDEX idx_card_year (card_year),
  INDEX idx_grade (grade)
);

-- CGC Population Table (Task 1223)
CREATE TABLE IF NOT EXISTS cgc_population (
  id INT PRIMARY KEY AUTO_INCREMENT,
  card_name VARCHAR(255),
  card_year INT,
  grade DECIMAL(3, 1),
  total_graded INT,
  highest_grade DECIMAL(3, 1),
  lowest_grade DECIMAL(3, 1),
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_card_name (card_name),
  INDEX idx_card_year (card_year),
  INDEX idx_grade (grade)
);
