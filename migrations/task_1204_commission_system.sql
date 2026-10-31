-- Task 1204: Commission System
-- Creates tables for commission tracking and management

CREATE TABLE IF NOT EXISTS commissions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  transaction_id VARCHAR(255) UNIQUE,
  listing_id INT,
  sale_amount DECIMAL(12, 2) NOT NULL,
  commission_rate DECIMAL(5, 2) DEFAULT 8.0,
  commission_amount DECIMAL(12, 2) NOT NULL,
  platform_fee DECIMAL(12, 2) DEFAULT 0,
  payment_processing_fee DECIMAL(12, 2) DEFAULT 0,
  total_fees DECIMAL(12, 2) NOT NULL,
  net_amount DECIMAL(12, 2) NOT NULL,
  commission_status ENUM('pending', 'calculated', 'approved', 'paid', 'disputed') DEFAULT 'pending',
  payment_date TIMESTAMP,
  payment_method VARCHAR(100),
  payment_reference VARCHAR(255),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (seller_id) REFERENCES seller_metrics(seller_id) ON DELETE CASCADE,
  INDEX idx_seller_id (seller_id),
  INDEX idx_commission_status (commission_status),
  INDEX idx_created_at (created_at),
  INDEX idx_payment_date (payment_date)
);

CREATE TABLE IF NOT EXISTS commission_rates (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT,
  rate_type ENUM('standard', 'premium', 'volume_discount', 'category_specific') DEFAULT 'standard',
  commission_rate DECIMAL(5, 2) NOT NULL,
  min_transaction_amount DECIMAL(12, 2) DEFAULT 0,
  max_transaction_amount DECIMAL(12, 2),
  category VARCHAR(255),
  effective_date DATE NOT NULL,
  expiry_date DATE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_seller_id (seller_id),
  INDEX idx_rate_type (rate_type),
  INDEX idx_effective_date (effective_date)
);

CREATE TABLE IF NOT EXISTS commission_payouts (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  payout_period_start DATE NOT NULL,
  payout_period_end DATE NOT NULL,
  total_sales DECIMAL(12, 2) DEFAULT 0,
  total_commissions DECIMAL(12, 2) DEFAULT 0,
  total_fees DECIMAL(12, 2) DEFAULT 0,
  net_payout DECIMAL(12, 2) DEFAULT 0,
  payout_status ENUM('pending', 'processing', 'completed', 'failed', 'cancelled') DEFAULT 'pending',
  payout_date TIMESTAMP,
  payout_method VARCHAR(100),
  payout_reference VARCHAR(255),
  transaction_count INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (seller_id) REFERENCES seller_metrics(seller_id) ON DELETE CASCADE,
  INDEX idx_seller_id (seller_id),
  INDEX idx_payout_status (payout_status),
  INDEX idx_payout_date (payout_date),
  UNIQUE KEY unique_seller_period (seller_id, payout_period_start, payout_period_end)
);

CREATE TABLE IF NOT EXISTS commission_disputes (
  id INT PRIMARY KEY AUTO_INCREMENT,
  commission_id INT NOT NULL,
  seller_id INT NOT NULL,
  dispute_reason VARCHAR(255) NOT NULL,
  dispute_description TEXT,
  dispute_status ENUM('open', 'under_review', 'resolved', 'rejected') DEFAULT 'open',
  resolution_notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  resolved_at TIMESTAMP,
  FOREIGN KEY (commission_id) REFERENCES commissions(id) ON DELETE CASCADE,
  FOREIGN KEY (seller_id) REFERENCES seller_metrics(seller_id) ON DELETE CASCADE,
  INDEX idx_seller_id (seller_id),
  INDEX idx_dispute_status (dispute_status)
);

CREATE TABLE IF NOT EXISTS commission_settings (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL UNIQUE,
  default_commission_rate DECIMAL(5, 2) DEFAULT 8.0,
  auto_payout_enabled BOOLEAN DEFAULT TRUE,
  payout_frequency VARCHAR(50) DEFAULT 'monthly',
  payout_method VARCHAR(100),
  payout_account_details JSON,
  tax_id VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (seller_id) REFERENCES seller_metrics(seller_id) ON DELETE CASCADE,
  INDEX idx_seller_id (seller_id)
);
