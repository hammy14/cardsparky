-- Task 1205: Premium Subscription System
-- Creates tables for subscription plans and management

CREATE TABLE IF NOT EXISTS subscription_plans (
  id INT PRIMARY KEY AUTO_INCREMENT,
  plan_name VARCHAR(100) NOT NULL UNIQUE,
  plan_type ENUM('free', 'basic', 'professional', 'enterprise') NOT NULL,
  description TEXT,
  monthly_price DECIMAL(10, 2) DEFAULT 0,
  annual_price DECIMAL(10, 2),
  max_listings INT,
  max_active_listings INT,
  featured_listings_per_month INT DEFAULT 0,
  promoted_listings_per_month INT DEFAULT 0,
  analytics_access BOOLEAN DEFAULT FALSE,
  advanced_tools BOOLEAN DEFAULT FALSE,
  priority_support BOOLEAN DEFAULT FALSE,
  api_access BOOLEAN DEFAULT FALSE,
  bulk_operations BOOLEAN DEFAULT FALSE,
  custom_branding BOOLEAN DEFAULT FALSE,
  features JSON,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_plan_type (plan_type),
  INDEX idx_is_active (is_active)
);

CREATE TABLE IF NOT EXISTS seller_subscriptions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  plan_id INT NOT NULL,
  subscription_status ENUM('active', 'paused', 'cancelled', 'expired', 'pending') DEFAULT 'pending',
  subscription_start_date DATE NOT NULL,
  subscription_end_date DATE,
  billing_cycle ENUM('monthly', 'annual') DEFAULT 'monthly',
  auto_renew BOOLEAN DEFAULT TRUE,
  next_billing_date DATE,
  cancellation_date TIMESTAMP,
  cancellation_reason TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (seller_id) REFERENCES seller_metrics(seller_id) ON DELETE CASCADE,
  FOREIGN KEY (plan_id) REFERENCES subscription_plans(id),
  INDEX idx_seller_id (seller_id),
  INDEX idx_subscription_status (subscription_status),
  INDEX idx_next_billing_date (next_billing_date)
);

CREATE TABLE IF NOT EXISTS subscription_payments (
  id INT PRIMARY KEY AUTO_INCREMENT,
  subscription_id INT NOT NULL,
  seller_id INT NOT NULL,
  payment_amount DECIMAL(10, 2) NOT NULL,
  payment_date DATE NOT NULL,
  payment_method VARCHAR(100),
  payment_status ENUM('pending', 'completed', 'failed', 'refunded') DEFAULT 'pending',
  payment_reference VARCHAR(255),
  invoice_number VARCHAR(100),
  billing_period_start DATE,
  billing_period_end DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (subscription_id) REFERENCES seller_subscriptions(id) ON DELETE CASCADE,
  FOREIGN KEY (seller_id) REFERENCES seller_metrics(seller_id) ON DELETE CASCADE,
  INDEX idx_seller_id (seller_id),
  INDEX idx_payment_status (payment_status),
  INDEX idx_payment_date (payment_date)
);

CREATE TABLE IF NOT EXISTS subscription_usage (
  id INT PRIMARY KEY AUTO_INCREMENT,
  subscription_id INT NOT NULL,
  seller_id INT NOT NULL,
  usage_date DATE NOT NULL,
  featured_listings_used INT DEFAULT 0,
  promoted_listings_used INT DEFAULT 0,
  api_calls_used INT DEFAULT 0,
  bulk_operations_used INT DEFAULT 0,
  storage_used_mb INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (subscription_id) REFERENCES seller_subscriptions(id) ON DELETE CASCADE,
  FOREIGN KEY (seller_id) REFERENCES seller_metrics(seller_id) ON DELETE CASCADE,
  INDEX idx_seller_id (seller_id),
  INDEX idx_usage_date (usage_date),
  UNIQUE KEY unique_seller_date (seller_id, usage_date)
);

CREATE TABLE IF NOT EXISTS subscription_features (
  id INT PRIMARY KEY AUTO_INCREMENT,
  plan_id INT NOT NULL,
  feature_name VARCHAR(255) NOT NULL,
  feature_description TEXT,
  feature_limit INT,
  is_included BOOLEAN DEFAULT TRUE,
  FOREIGN KEY (plan_id) REFERENCES subscription_plans(id) ON DELETE CASCADE,
  INDEX idx_plan_id (plan_id)
);

CREATE TABLE IF NOT EXISTS subscription_discounts (
  id INT PRIMARY KEY AUTO_INCREMENT,
  discount_code VARCHAR(100) NOT NULL UNIQUE,
  discount_type ENUM('percentage', 'fixed_amount', 'free_months') DEFAULT 'percentage',
  discount_value DECIMAL(10, 2) NOT NULL,
  applicable_plans JSON,
  max_uses INT,
  current_uses INT DEFAULT 0,
  valid_from DATE NOT NULL,
  valid_until DATE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_discount_code (discount_code),
  INDEX idx_is_active (is_active)
);
