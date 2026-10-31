-- Task 1201: Seller Feedback
-- Create seller feedback and review tables

CREATE TABLE IF NOT EXISTS seller_feedback (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  buyer_id INT NOT NULL,
  order_id INT,
  rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  feedback_type ENUM('positive', 'neutral', 'negative') NOT NULL,
  title VARCHAR(255),
  comment TEXT,
  categories JSON,
  is_anonymous BOOLEAN DEFAULT FALSE,
  is_verified_purchase BOOLEAN DEFAULT FALSE,
  helpful_count INT DEFAULT 0,
  unhelpful_count INT DEFAULT 0,
  seller_response TEXT,
  seller_response_date TIMESTAMP NULL,
  is_flagged BOOLEAN DEFAULT FALSE,
  flag_reason VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (seller_id) REFERENCES sellers(id) ON DELETE CASCADE,
  INDEX idx_seller_id (seller_id),
  INDEX idx_rating (rating),
  INDEX idx_feedback_type (feedback_type),
  INDEX idx_created_at (created_at),
  INDEX idx_is_flagged (is_flagged)
);

-- Create seller_feedback_categories table for detailed feedback
CREATE TABLE IF NOT EXISTS seller_feedback_categories (
  id INT PRIMARY KEY AUTO_INCREMENT,
  feedback_id INT NOT NULL,
  category_name VARCHAR(100) NOT NULL,
  rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (feedback_id) REFERENCES seller_feedback(id) ON DELETE CASCADE,
  INDEX idx_feedback_id (feedback_id),
  INDEX idx_category_name (category_name)
);

-- Create seller_feedback_summary table for aggregated metrics
CREATE TABLE IF NOT EXISTS seller_feedback_summary (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  total_feedback_count INT DEFAULT 0,
  average_rating DECIMAL(3, 2) DEFAULT 0,
  positive_count INT DEFAULT 0,
  neutral_count INT DEFAULT 0,
  negative_count INT DEFAULT 0,
  communication_rating DECIMAL(3, 2) DEFAULT 0,
  shipping_rating DECIMAL(3, 2) DEFAULT 0,
  item_accuracy_rating DECIMAL(3, 2) DEFAULT 0,
  packaging_rating DECIMAL(3, 2) DEFAULT 0,
  last_feedback_date TIMESTAMP NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (seller_id) REFERENCES sellers(id) ON DELETE CASCADE,
  UNIQUE KEY unique_seller_summary (seller_id),
  INDEX idx_average_rating (average_rating)
);

-- Create seller_feedback_response_template table
CREATE TABLE IF NOT EXISTS seller_feedback_response_template (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  template_name VARCHAR(255) NOT NULL,
  template_content TEXT NOT NULL,
  feedback_type ENUM('positive', 'neutral', 'negative') NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  usage_count INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (seller_id) REFERENCES sellers(id) ON DELETE CASCADE,
  INDEX idx_seller_id (seller_id),
  INDEX idx_feedback_type (feedback_type)
);

-- Create seller_feedback_analytics table for trend analysis
CREATE TABLE IF NOT EXISTS seller_feedback_analytics (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  period_date DATE NOT NULL,
  feedback_count INT DEFAULT 0,
  average_rating DECIMAL(3, 2) DEFAULT 0,
  positive_percentage DECIMAL(5, 2) DEFAULT 0,
  negative_percentage DECIMAL(5, 2) DEFAULT 0,
  response_rate DECIMAL(5, 2) DEFAULT 0,
  response_time_hours INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (seller_id) REFERENCES sellers(id) ON DELETE CASCADE,
  UNIQUE KEY unique_seller_period (seller_id, period_date),
  INDEX idx_seller_id (seller_id),
  INDEX idx_period_date (period_date)
);

-- Create seller_feedback_moderation table for admin review
CREATE TABLE IF NOT EXISTS seller_feedback_moderation (
  id INT PRIMARY KEY AUTO_INCREMENT,
  feedback_id INT NOT NULL,
  seller_id INT NOT NULL,
  moderation_status ENUM('pending', 'approved', 'rejected', 'hidden') DEFAULT 'pending',
  moderation_reason TEXT,
  moderated_by VARCHAR(255),
  moderated_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (feedback_id) REFERENCES seller_feedback(id) ON DELETE CASCADE,
  FOREIGN KEY (seller_id) REFERENCES sellers(id) ON DELETE CASCADE,
  INDEX idx_seller_id (seller_id),
  INDEX idx_moderation_status (moderation_status)
);
