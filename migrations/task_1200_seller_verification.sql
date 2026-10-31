-- Task 1200: Seller Verification
-- Create seller verification workflow tables

CREATE TABLE IF NOT EXISTS seller_verification (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  verification_status ENUM('pending', 'in_progress', 'approved', 'rejected', 'expired') DEFAULT 'pending',
  current_step INT DEFAULT 1,
  started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP NULL,
  expires_at TIMESTAMP NULL,
  rejection_reason TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (seller_id) REFERENCES sellers(id) ON DELETE CASCADE,
  UNIQUE KEY unique_seller_verification (seller_id),
  INDEX idx_verification_status (verification_status),
  INDEX idx_current_step (current_step)
);

-- Create seller_verification_step1_identity table
CREATE TABLE IF NOT EXISTS seller_verification_step1_identity (
  id INT PRIMARY KEY AUTO_INCREMENT,
  verification_id INT NOT NULL,
  seller_id INT NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  date_of_birth DATE,
  government_id_type ENUM('passport', 'drivers_license', 'national_id') NOT NULL,
  government_id_number VARCHAR(100) NOT NULL,
  government_id_document_url VARCHAR(500),
  is_verified BOOLEAN DEFAULT FALSE,
  verified_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (verification_id) REFERENCES seller_verification(id) ON DELETE CASCADE,
  FOREIGN KEY (seller_id) REFERENCES sellers(id) ON DELETE CASCADE,
  INDEX idx_seller_id (seller_id),
  INDEX idx_is_verified (is_verified)
);

-- Create seller_verification_step2_address table
CREATE TABLE IF NOT EXISTS seller_verification_step2_address (
  id INT PRIMARY KEY AUTO_INCREMENT,
  verification_id INT NOT NULL,
  seller_id INT NOT NULL,
  street_address VARCHAR(255) NOT NULL,
  city VARCHAR(100) NOT NULL,
  state_province VARCHAR(100) NOT NULL,
  postal_code VARCHAR(20) NOT NULL,
  country VARCHAR(100) NOT NULL,
  address_type ENUM('residential', 'business') DEFAULT 'residential',
  address_proof_document_url VARCHAR(500),
  is_verified BOOLEAN DEFAULT FALSE,
  verified_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (verification_id) REFERENCES seller_verification(id) ON DELETE CASCADE,
  FOREIGN KEY (seller_id) REFERENCES sellers(id) ON DELETE CASCADE,
  INDEX idx_seller_id (seller_id),
  INDEX idx_is_verified (is_verified)
);

-- Create seller_verification_step3_payment table
CREATE TABLE IF NOT EXISTS seller_verification_step3_payment (
  id INT PRIMARY KEY AUTO_INCREMENT,
  verification_id INT NOT NULL,
  seller_id INT NOT NULL,
  payment_method_type ENUM('bank_account', 'credit_card', 'paypal') NOT NULL,
  account_holder_name VARCHAR(255) NOT NULL,
  account_last_four VARCHAR(4),
  bank_name VARCHAR(255),
  routing_number VARCHAR(20),
  account_number_encrypted VARCHAR(500),
  payment_verification_token VARCHAR(500),
  is_verified BOOLEAN DEFAULT FALSE,
  verified_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (verification_id) REFERENCES seller_verification(id) ON DELETE CASCADE,
  FOREIGN KEY (seller_id) REFERENCES sellers(id) ON DELETE CASCADE,
  INDEX idx_seller_id (seller_id),
  INDEX idx_is_verified (is_verified)
);

-- Create seller_verification_audit table for compliance tracking
CREATE TABLE IF NOT EXISTS seller_verification_audit (
  id INT PRIMARY KEY AUTO_INCREMENT,
  verification_id INT NOT NULL,
  seller_id INT NOT NULL,
  step_number INT NOT NULL,
  action VARCHAR(100) NOT NULL,
  details JSON,
  reviewed_by VARCHAR(255),
  reviewed_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (verification_id) REFERENCES seller_verification(id) ON DELETE CASCADE,
  FOREIGN KEY (seller_id) REFERENCES sellers(id) ON DELETE CASCADE,
  INDEX idx_seller_id (seller_id),
  INDEX idx_step_number (step_number)
);
