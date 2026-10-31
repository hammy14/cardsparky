-- Task 1197: Shipping Label Generation
-- Creates tables for shipping labels, carriers, and tracking

CREATE TABLE IF NOT EXISTS shipping_carriers (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL UNIQUE,
  code VARCHAR(50) NOT NULL UNIQUE,
  api_provider VARCHAR(50),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_code (code)
);

CREATE TABLE IF NOT EXISTS shipping_labels (
  id INT PRIMARY KEY AUTO_INCREMENT,
  order_id INT NOT NULL,
  carrier_id INT NOT NULL,
  label_id VARCHAR(255) UNIQUE NOT NULL,
  tracking_number VARCHAR(100) NOT NULL,
  label_url VARCHAR(500),
  label_format VARCHAR(20) DEFAULT 'PDF',
  weight_oz DECIMAL(8, 2),
  dimensions_length DECIMAL(8, 2),
  dimensions_width DECIMAL(8, 2),
  dimensions_height DECIMAL(8, 2),
  service_type VARCHAR(100),
  rate_amount DECIMAL(10, 2),
  status ENUM('pending', 'generated', 'purchased', 'voided', 'failed') DEFAULT 'pending',
  error_message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (carrier_id) REFERENCES shipping_carriers(id),
  INDEX idx_order_id (order_id),
  INDEX idx_tracking_number (tracking_number),
  INDEX idx_status (status)
);

CREATE TABLE IF NOT EXISTS shipment_tracking (
  id INT PRIMARY KEY AUTO_INCREMENT,
  label_id INT NOT NULL,
  tracking_number VARCHAR(100) NOT NULL,
  carrier_id INT NOT NULL,
  status VARCHAR(50),
  location VARCHAR(255),
  timestamp TIMESTAMP,
  event_description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (label_id) REFERENCES shipping_labels(id) ON DELETE CASCADE,
  FOREIGN KEY (carrier_id) REFERENCES shipping_carriers(id),
  INDEX idx_label_id (label_id),
  INDEX idx_tracking_number (tracking_number)
);

CREATE TABLE IF NOT EXISTS shipping_rates (
  id INT PRIMARY KEY AUTO_INCREMENT,
  carrier_id INT NOT NULL,
  service_type VARCHAR(100) NOT NULL,
  from_zip VARCHAR(10),
  to_zip VARCHAR(10),
  weight_oz DECIMAL(8, 2),
  base_rate DECIMAL(10, 2),
  per_oz_rate DECIMAL(10, 4),
  estimated_days INT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (carrier_id) REFERENCES shipping_carriers(id),
  INDEX idx_carrier_id (carrier_id),
  INDEX idx_service_type (service_type)
);

CREATE TABLE IF NOT EXISTS label_batches (
  id INT PRIMARY KEY AUTO_INCREMENT,
  batch_number VARCHAR(100) UNIQUE NOT NULL,
  user_id INT NOT NULL,
  total_labels INT DEFAULT 0,
  generated_labels INT DEFAULT 0,
  failed_labels INT DEFAULT 0,
  status ENUM('pending', 'processing', 'completed', 'failed') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP,
  INDEX idx_user_id (user_id),
  INDEX idx_status (status)
);

CREATE TABLE IF NOT EXISTS label_batch_items (
  id INT PRIMARY KEY AUTO_INCREMENT,
  batch_id INT NOT NULL,
  label_id INT,
  order_id INT NOT NULL,
  status VARCHAR(50),
  error_message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (batch_id) REFERENCES label_batches(id) ON DELETE CASCADE,
  FOREIGN KEY (label_id) REFERENCES shipping_labels(id),
  FOREIGN KEY (order_id) REFERENCES orders(id),
  INDEX idx_batch_id (batch_id)
);

-- Insert default carriers
INSERT INTO shipping_carriers (name, code, api_provider, is_active) VALUES
('USPS', 'usps', 'easypost', TRUE),
('UPS', 'ups', 'easypost', TRUE),
('FedEx', 'fedex', 'easypost', TRUE),
('DHL', 'dhl', 'easypost', TRUE)
ON DUPLICATE KEY UPDATE is_active = TRUE;

</content>
</invoke>