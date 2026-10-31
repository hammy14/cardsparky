-- Tasks 1226-1237: Population Alerts, Cert Verification, Counterfeit Detection, Buyer Protection

-- Population Report Alerts (Task 1226)
CREATE TABLE IF NOT EXISTS pop_report_alerts (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  alert_name VARCHAR(255),
  card_name VARCHAR(255),
  card_year INT,
  graders JSON,
  alert_type VARCHAR(50), -- 'population_change', 'scarcity_change', 'price_change'
  threshold DECIMAL(5, 2),
  is_active BOOLEAN DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (seller_id) REFERENCES sellers(id),
  INDEX idx_seller_id (seller_id),
  INDEX idx_card_name (card_name)
);

CREATE TABLE IF NOT EXISTS pop_alert_triggers (
  id INT PRIMARY KEY AUTO_INCREMENT,
  alert_id INT NOT NULL,
  grader VARCHAR(50),
  change_percent DECIMAL(8, 2),
  triggered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (alert_id) REFERENCES pop_report_alerts(id),
  INDEX idx_alert_id (alert_id),
  INDEX idx_triggered_at (triggered_at)
);

CREATE TABLE IF NOT EXISTS pop_report_history (
  id INT PRIMARY KEY AUTO_INCREMENT,
  card_name VARCHAR(255),
  card_year INT,
  grader VARCHAR(50),
  total_graded INT,
  checked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_card_name (card_name),
  INDEX idx_grader (grader),
  INDEX idx_checked_at (checked_at)
);

-- PSA Certificates (Task 1227)
CREATE TABLE IF NOT EXISTS psa_certificates (
  id INT PRIMARY KEY AUTO_INCREMENT,
  cert_number VARCHAR(20) UNIQUE,
  card_name VARCHAR(255),
  card_year INT,
  grade DECIMAL(3, 1),
  sub_grades JSON,
  cert_data JSON,
  issued_date TIMESTAMP,
  verification_status VARCHAR(50), -- 'verified', 'pending', 'flagged'
  is_flagged BOOLEAN DEFAULT 0,
  flag_reason TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_cert_number (cert_number),
  INDEX idx_card_name (card_name),
  INDEX idx_is_flagged (is_flagged)
);

-- BGS Certificates (Task 1228)
CREATE TABLE IF NOT EXISTS bgs_certificates (
  id INT PRIMARY KEY AUTO_INCREMENT,
  cert_number VARCHAR(20) UNIQUE,
  card_name VARCHAR(255),
  card_year INT,
  grade DECIMAL(3, 1),
  sub_grades JSON,
  cert_data JSON,
  issued_date TIMESTAMP,
  verification_status VARCHAR(50),
  is_flagged BOOLEAN DEFAULT 0,
  flag_reason TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_cert_number (cert_number),
  INDEX idx_card_name (card_name),
  INDEX idx_is_flagged (is_flagged)
);

-- SGC Certificates (Task 1229)
CREATE TABLE IF NOT EXISTS sgc_certificates (
  id INT PRIMARY KEY AUTO_INCREMENT,
  cert_number VARCHAR(20) UNIQUE,
  card_name VARCHAR(255),
  card_year INT,
  grade DECIMAL(3, 1),
  sub_grades JSON,
  cert_data JSON,
  issued_date TIMESTAMP,
  verification_status VARCHAR(50),
  is_flagged BOOLEAN DEFAULT 0,
  flag_reason TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_cert_number (cert_number),
  INDEX idx_card_name (card_name),
  INDEX idx_is_flagged (is_flagged)
);

-- CGC Certificates (Task 1230)
CREATE TABLE IF NOT EXISTS cgc_certificates (
  id INT PRIMARY KEY AUTO_INCREMENT,
  cert_number VARCHAR(20) UNIQUE,
  card_name VARCHAR(255),
  card_year INT,
  grade DECIMAL(3, 1),
  sub_grades JSON,
  cert_data JSON,
  issued_date TIMESTAMP,
  verification_status VARCHAR(50),
  is_flagged BOOLEAN DEFAULT 0,
  flag_reason TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_cert_number (cert_number),
  INDEX idx_card_name (card_name),
  INDEX idx_is_flagged (is_flagged)
);

-- Certificate Flags
CREATE TABLE IF NOT EXISTS cert_flags (
  id INT PRIMARY KEY AUTO_INCREMENT,
  cert_number VARCHAR(20),
  grader VARCHAR(50),
  reason TEXT,
  flagged_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_cert_number (cert_number),
  INDEX idx_grader (grader)
);

-- Certificate History
CREATE TABLE IF NOT EXISTS cert_history (
  id INT PRIMARY KEY AUTO_INCREMENT,
  cert_number VARCHAR(20),
  grader VARCHAR(50),
  action VARCHAR(100),
  details JSON,
  recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_cert_number (cert_number),
  INDEX idx_grader (grader)
);

-- QR Scans (Task 1231)
CREATE TABLE IF NOT EXISTS qr_scans (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  grader VARCHAR(50),
  cert_number VARCHAR(20),
  scan_location VARCHAR(255),
  scanned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (seller_id) REFERENCES sellers(id),
  INDEX idx_seller_id (seller_id),
  INDEX idx_cert_number (cert_number),
  INDEX idx_scanned_at (scanned_at)
);

-- Counterfeit Flags (Task 1233 & 1237)
CREATE TABLE IF NOT EXISTS counterfeit_flags (
  id INT PRIMARY KEY AUTO_INCREMENT,
  card_id INT,
  reason TEXT,
  evidence JSON,
  flagged_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_card_id (card_id),
  INDEX idx_flagged_at (flagged_at)
);

-- Buyer Protection Claims (Task 1234)
CREATE TABLE IF NOT EXISTS buyer_protection_claims (
  id INT PRIMARY KEY AUTO_INCREMENT,
  buyer_id INT NOT NULL,
  order_id INT NOT NULL,
  claim_type VARCHAR(100), -- 'counterfeit', 'not_as_described', 'damaged', 'not_received'
  description TEXT,
  evidence JSON,
  status VARCHAR(50), -- 'pending', 'approved', 'rejected'
  refund_amount DECIMAL(10, 2),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  resolved_at TIMESTAMP,
  
  FOREIGN KEY (buyer_id) REFERENCES sellers(id),
  INDEX idx_buyer_id (buyer_id),
  INDEX idx_status (status),
  INDEX idx_created_at (created_at)
);

-- Refund Policies (Task 1235)
CREATE TABLE IF NOT EXISTS refund_policies (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT,
  policy_name VARCHAR(255),
  return_window_days INT,
  restocking_fee_percent DECIMAL(5, 2),
  conditions JSON,
  is_active BOOLEAN DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (seller_id) REFERENCES sellers(id),
  INDEX idx_seller_id (seller_id)
);

-- Refunds
CREATE TABLE IF NOT EXISTS refunds (
  id INT PRIMARY KEY AUTO_INCREMENT,
  order_id INT NOT NULL,
  refund_amount DECIMAL(10, 2),
  reason TEXT,
  status VARCHAR(50), -- 'pending', 'processed', 'failed'
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  processed_at TIMESTAMP,
  
  INDEX idx_order_id (order_id),
  INDEX idx_status (status)
);

-- Disputes (Task 1236)
CREATE TABLE IF NOT EXISTS disputes (
  id INT PRIMARY KEY AUTO_INCREMENT,
  order_id INT NOT NULL,
  initiator_id INT NOT NULL,
  initiator_type VARCHAR(50), -- 'buyer', 'seller'
  respondent_id INT,
  respondent_type VARCHAR(50),
  reason VARCHAR(100),
  description TEXT,
  evidence JSON,
  status VARCHAR(50), -- 'open', 'resolved', 'escalated'
  resolution VARCHAR(50), -- 'buyer_wins', 'seller_wins', 'partial_refund', 'no_action'
  resolution_details JSON,
  escalation_reason TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  resolved_at TIMESTAMP,
  escalated_at TIMESTAMP,
  
  INDEX idx_order_id (order_id),
  INDEX idx_initiator_id (initiator_id),
  INDEX idx_status (status),
  INDEX idx_created_at (created_at)
);

-- Dispute Messages
CREATE TABLE IF NOT EXISTS dispute_messages (
  id INT PRIMARY KEY AUTO_INCREMENT,
  dispute_id INT NOT NULL,
  sender_id INT NOT NULL,
  sender_type VARCHAR(50), -- 'buyer', 'seller', 'admin'
  message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (dispute_id) REFERENCES disputes(id),
  INDEX idx_dispute_id (dispute_id),
  INDEX idx_created_at (created_at)
);
