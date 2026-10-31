-- Phase 7 & 8 Database Migrations
-- Tasks 1306-1334

-- ============ PHASE 7: INTERNATIONALIZATION TABLES ============

-- Languages Table
CREATE TABLE IF NOT EXISTS languages (
  id INT PRIMARY KEY AUTO_INCREMENT,
  code VARCHAR(10) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  native_name VARCHAR(100),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_code (code),
  INDEX idx_is_active (is_active)
);

-- Currencies Table
CREATE TABLE IF NOT EXISTS currencies (
  id INT PRIMARY KEY AUTO_INCREMENT,
  code VARCHAR(10) UNIQUE NOT NULL,
  symbol VARCHAR(5),
  name VARCHAR(100) NOT NULL,
  exchange_rate DECIMAL(10, 4) NOT NULL,
  is_active BOOLEAN DEFAULT true,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_code (code),
  INDEX idx_is_active (is_active)
);

-- User Preferences Table
CREATE TABLE IF NOT EXISTS user_preferences (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  language_code VARCHAR(10),
  currency_code VARCHAR(10),
  region_code VARCHAR(10),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  UNIQUE KEY unique_user (user_id),
  INDEX idx_user_id (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Translations Table
CREATE TABLE IF NOT EXISTS translations (
  id INT PRIMARY KEY AUTO_INCREMENT,
  translation_key VARCHAR(255) NOT NULL,
  language_code VARCHAR(10) NOT NULL,
  translation TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  UNIQUE KEY unique_translation (translation_key, language_code),
  INDEX idx_language_code (language_code),
  INDEX idx_translation_key (translation_key)
);

-- Regional Settings Table
CREATE TABLE IF NOT EXISTS regional_settings (
  id INT PRIMARY KEY AUTO_INCREMENT,
  region_code VARCHAR(10) UNIQUE NOT NULL,
  region_name VARCHAR(100) NOT NULL,
  default_language VARCHAR(10),
  default_currency VARCHAR(10),
  timezone VARCHAR(50),
  date_format VARCHAR(20),
  time_format VARCHAR(20),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_region_code (region_code)
);

-- ============ PHASE 7: INTERNATIONAL SHIPPING TABLES ============

-- Shipping Countries Table
CREATE TABLE IF NOT EXISTS shipping_countries (
  id INT PRIMARY KEY AUTO_INCREMENT,
  country_code VARCHAR(10) UNIQUE NOT NULL,
  country_name VARCHAR(100) NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_country_code (country_code),
  INDEX idx_is_active (is_active)
);

-- Shipping Rates Table
CREATE TABLE IF NOT EXISTS shipping_rates (
  id INT PRIMARY KEY AUTO_INCREMENT,
  country_code VARCHAR(10) NOT NULL,
  carrier VARCHAR(100) NOT NULL,
  service_type VARCHAR(100),
  base_rate DECIMAL(10, 2) NOT NULL,
  weight_rate DECIMAL(10, 4),
  estimated_days INT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_country_code (country_code),
  INDEX idx_carrier (carrier),
  INDEX idx_is_active (is_active),
  FOREIGN KEY (country_code) REFERENCES shipping_countries(country_code) ON DELETE CASCADE
);

-- Customs Info Table
CREATE TABLE IF NOT EXISTS customs_info (
  id INT PRIMARY KEY AUTO_INCREMENT,
  country_code VARCHAR(10) UNIQUE NOT NULL,
  customs_authority VARCHAR(255),
  documentation_required TEXT,
  restrictions TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (country_code) REFERENCES shipping_countries(country_code) ON DELETE CASCADE
);

-- Restricted Items Table
CREATE TABLE IF NOT EXISTS restricted_items (
  id INT PRIMARY KEY AUTO_INCREMENT,
  country_code VARCHAR(10) NOT NULL,
  item_type VARCHAR(100) NOT NULL,
  description TEXT,
  reason TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_country_code (country_code),
  INDEX idx_item_type (item_type)
);

-- International Shipping Labels Table
CREATE TABLE IF NOT EXISTS international_shipping_labels (
  id INT PRIMARY KEY AUTO_INCREMENT,
  order_id INT NOT NULL,
  country_code VARCHAR(10) NOT NULL,
  carrier VARCHAR(100),
  service_type VARCHAR(100),
  weight DECIMAL(10, 2),
  cost DECIMAL(10, 2),
  estimated_delivery_days INT,
  tracking_number VARCHAR(255),
  status ENUM('pending', 'shipped', 'delivered', 'returned') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_order_id (order_id),
  INDEX idx_country_code (country_code),
  INDEX idx_tracking_number (tracking_number),
  INDEX idx_status (status)
);

-- Tariff Rates Table
CREATE TABLE IF NOT EXISTS tariff_rates (
  id INT PRIMARY KEY AUTO_INCREMENT,
  country_code VARCHAR(10) NOT NULL,
  item_type VARCHAR(100) NOT NULL,
  duty_rate DECIMAL(5, 4),
  tax_rate DECIMAL(5, 4),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  UNIQUE KEY unique_tariff (country_code, item_type),
  INDEX idx_country_code (country_code)
);

-- Shipping Partners Table
CREATE TABLE IF NOT EXISTS shipping_partners (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  logo_url VARCHAR(500),
  coverage_countries TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_is_active (is_active)
);

-- Shipping Documentation Table
CREATE TABLE IF NOT EXISTS shipping_documentation (
  id INT PRIMARY KEY AUTO_INCREMENT,
  country_code VARCHAR(10) NOT NULL,
  document_type VARCHAR(100),
  description TEXT,
  required BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_country_code (country_code)
);

-- ============ PHASE 7: CONTENT SCALING TABLES ============

-- YouTube Channels Table
CREATE TABLE IF NOT EXISTS youtube_channels (
  id INT PRIMARY KEY AUTO_INCREMENT,
  channel_name VARCHAR(255) NOT NULL,
  channel_id VARCHAR(255) UNIQUE,
  subscriber_count INT,
  view_count BIGINT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_is_active (is_active)
);

-- YouTube Videos Table
CREATE TABLE IF NOT EXISTS youtube_videos (
  id INT PRIMARY KEY AUTO_INCREMENT,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  video_id VARCHAR(255) UNIQUE,
  thumbnail_url VARCHAR(500),
  view_count INT DEFAULT 0,
  like_count INT DEFAULT 0,
  published_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_video_id (video_id),
  INDEX idx_published_at (published_at)
);

-- Podcasts Table
CREATE TABLE IF NOT EXISTS podcasts (
  id INT PRIMARY KEY AUTO_INCREMENT,
  podcast_name VARCHAR(255) NOT NULL,
  description TEXT,
  podcast_url VARCHAR(500),
  episode_count INT DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_is_active (is_active)
);

-- Podcast Episodes Table
CREATE TABLE IF NOT EXISTS podcast_episodes (
  id INT PRIMARY KEY AUTO_INCREMENT,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  episode_number INT,
  audio_url VARCHAR(500),
  duration INT,
  guest_name VARCHAR(255),
  published_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_episode_number (episode_number),
  INDEX idx_published_at (published_at)
);

-- Contributor Programs Table
CREATE TABLE IF NOT EXISTS contributor_programs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  program_name VARCHAR(255) NOT NULL,
  description TEXT,
  requirements TEXT,
  benefits TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_is_active (is_active)
);

-- Contributors Table
CREATE TABLE IF NOT EXISTS contributors (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  bio TEXT,
  profile_image_url VARCHAR(500),
  contribution_count INT DEFAULT 0,
  total_views INT DEFAULT 0,
  status ENUM('pending', 'active', 'inactive') DEFAULT 'pending',
  joined_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_user_id (user_id),
  INDEX idx_status (status),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- User Generated Content Table
CREATE TABLE IF NOT EXISTS user_generated_content (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  content_type VARCHAR(100),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  content_url VARCHAR(500),
  thumbnail_url VARCHAR(500),
  view_count INT DEFAULT 0,
  like_count INT DEFAULT 0,
  status ENUM('pending_review', 'approved', 'rejected') DEFAULT 'pending_review',
  moderation_notes TEXT,
  moderated_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_user_id (user_id),
  INDEX idx_content_type (content_type),
  INDEX idx_status (status),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Video Content Table
CREATE TABLE IF NOT EXISTS video_content (
  id INT PRIMARY KEY AUTO_INCREMENT,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  video_url VARCHAR(500),
  thumbnail_url VARCHAR(500),
  duration INT,
  view_count INT DEFAULT 0,
  status ENUM('draft', 'published', 'archived') DEFAULT 'draft',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_status (status)
);

-- International Content Strategies Table
CREATE TABLE IF NOT EXISTS international_content_strategies (
  id INT PRIMARY KEY AUTO_INCREMENT,
  region_code VARCHAR(10) UNIQUE NOT NULL,
  region_name VARCHAR(100),
  content_focus TEXT,
  target_audience TEXT,
  languages_supported TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_region_code (region_code)
);

-- ============ PHASE 8: ADVANCED MARKETPLACE TABLES ============

-- Auctions Table
CREATE TABLE IF NOT EXISTS auctions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  card_id INT NOT NULL,
  starting_bid DECIMAL(10, 2) NOT NULL,
  reserve_price DECIMAL(10, 2),
  current_bid DECIMAL(10, 2),
  end_time TIMESTAMP,
  title VARCHAR(255),
  description TEXT,
  status ENUM('active', 'ended', 'cancelled') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_seller_id (seller_id),
  INDEX idx_card_id (card_id),
  INDEX idx_status (status),
  INDEX idx_end_time (end_time)
);

-- Auction Bids Table
CREATE TABLE IF NOT EXISTS auction_bids (
  id INT PRIMARY KEY AUTO_INCREMENT,
  auction_id INT NOT NULL,
  bidder_id INT NOT NULL,
  bid_amount DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_auction_id (auction_id),
  INDEX idx_bidder_id (bidder_id),
  FOREIGN KEY (auction_id) REFERENCES auctions(id) ON DELETE CASCADE
);

-- Best Offers Table
CREATE TABLE IF NOT EXISTS best_offers (
  id INT PRIMARY KEY AUTO_INCREMENT,
  listing_id INT NOT NULL,
  buyer_id INT NOT NULL,
  offer_price DECIMAL(10, 2) NOT NULL,
  message TEXT,
  status ENUM('pending', 'accepted', 'rejected', 'countered') DEFAULT 'pending',
  counter_offer DECIMAL(10, 2),
  responded_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_listing_id (listing_id),
  INDEX idx_buyer_id (buyer_id),
  INDEX idx_status (status)
);

-- Combined Shipping Orders Table
CREATE TABLE IF NOT EXISTS combined_shipping_orders (
  id INT PRIMARY KEY AUTO_INCREMENT,
  buyer_id INT NOT NULL,
  shipping_address JSON,
  status ENUM('pending', 'processing', 'shipped', 'delivered') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_buyer_id (buyer_id),
  INDEX idx_status (status)
);

-- Combined Shipping Items Table
CREATE TABLE IF NOT EXISTS combined_shipping_items (
  id INT PRIMARY KEY AUTO_INCREMENT,
  order_id INT NOT NULL,
  listing_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_order_id (order_id),
  INDEX idx_listing_id (listing_id),
  FOREIGN KEY (order_id) REFERENCES combined_shipping_orders(id) ON DELETE CASCADE
);

-- Fulfillment Centers Table
CREATE TABLE IF NOT EXISTS fulfillment_centers (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  location VARCHAR(255),
  capacity INT,
  current_inventory INT DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_is_active (is_active)
);

-- Fulfillment Shipments Table
CREATE TABLE IF NOT EXISTS fulfillment_shipments (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  fulfillment_center_id INT NOT NULL,
  card_count INT,
  status ENUM('in_transit', 'received', 'processing', 'ready') DEFAULT 'in_transit',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_seller_id (seller_id),
  INDEX idx_fulfillment_center_id (fulfillment_center_id),
  INDEX idx_status (status),
  FOREIGN KEY (fulfillment_center_id) REFERENCES fulfillment_centers(id)
);

-- Fulfillment Items Table
CREATE TABLE IF NOT EXISTS fulfillment_items (
  id INT PRIMARY KEY AUTO_INCREMENT,
  shipment_id INT NOT NULL,
  card_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_shipment_id (shipment_id),
  INDEX idx_card_id (card_id),
  FOREIGN KEY (shipment_id) REFERENCES fulfillment_shipments(id) ON DELETE CASCADE
);

-- Authentication Centers Table
CREATE TABLE IF NOT EXISTS authentication_centers (
  id INT PRIMARY KEY AUTO_INCREMENT,
  center_name VARCHAR(255) NOT NULL,
  description TEXT,
  website_url VARCHAR(500),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_is_active (is_active)
);

-- Authentication Submissions Table
CREATE TABLE IF NOT EXISTS authentication_submissions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  card_id INT NOT NULL,
  seller_id INT NOT NULL,
  service_type VARCHAR(100),
  status ENUM('submitted', 'in_progress', 'completed', 'rejected') DEFAULT 'submitted',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_card_id (card_id),
  INDEX idx_seller_id (seller_id),
  INDEX idx_status (status)
);

-- Marketplace Regions Table
CREATE TABLE IF NOT EXISTS marketplace_regions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  region_code VARCHAR(10) UNIQUE NOT NULL,
  region_name VARCHAR(100),
  currency VARCHAR(10),
  language VARCHAR(10),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_region_code (region_code),
  INDEX idx_is_active (is_active)
);

-- Regional Marketplace Stats Table
CREATE TABLE IF NOT EXISTS regional_marketplace_stats (
  id INT PRIMARY KEY AUTO_INCREMENT,
  region_code VARCHAR(10) UNIQUE NOT NULL,
  total_listings INT DEFAULT 0,
  total_sellers INT DEFAULT 0,
  total_buyers INT DEFAULT 0,
  total_sales DECIMAL(15, 2) DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (region_code) REFERENCES marketplace_regions(region_code)
);

-- ============ PHASE 8: ADVANCED AI TABLES ============

-- AI Card Identifications Table
CREATE TABLE IF NOT EXISTS ai_card_identifications (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  image_url VARCHAR(500),
  card_name VARCHAR(255),
  player_name VARCHAR(255),
  year INT,
  grade VARCHAR(10),
  confidence_score DECIMAL(5, 2),
  status ENUM('processing', 'completed', 'failed') DEFAULT 'processing',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_user_id (user_id),
  INDEX idx_status (status),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- AI Price Predictions Table
CREATE TABLE IF NOT EXISTS ai_price_predictions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  card_name VARCHAR(255),
  player_name VARCHAR(255),
  year INT,
  grade VARCHAR(10),
  condition VARCHAR(50),
  predicted_price DECIMAL(10, 2),
  confidence_score DECIMAL(5, 2),
  status ENUM('processing', 'completed', 'failed') DEFAULT 'processing',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_status (status)
);

-- AI Recommendations Table
CREATE TABLE IF NOT EXISTS ai_recommendations (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  card_name VARCHAR(255),
  player_name VARCHAR(255),
  year INT,
  grade VARCHAR(10),
  estimated_price DECIMAL(10, 2),
  reason TEXT,
  confidence_score DECIMAL(5, 2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_user_id (user_id),
  INDEX idx_confidence_score (confidence_score),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- AI Recommendation Jobs Table
CREATE TABLE IF NOT EXISTS ai_recommendation_jobs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  status ENUM('processing', 'completed', 'failed') DEFAULT 'processing',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_user_id (user_id),
  INDEX idx_status (status),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- AI Deal Scores Table
CREATE TABLE IF NOT EXISTS ai_deal_scores (
  id INT PRIMARY KEY AUTO_INCREMENT,
  listing_id INT NOT NULL,
  buyer_id INT NOT NULL,
  deal_score DECIMAL(5, 2),
  value_rating VARCHAR(50),
  risk_level VARCHAR(50),
  recommendation TEXT,
  status ENUM('processing', 'completed', 'failed') DEFAULT 'processing',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_listing_id (listing_id),
  INDEX idx_buyer_id (buyer_id),
  INDEX idx_status (status)
);

-- AI Counterfeit Detections Table
CREATE TABLE IF NOT EXISTS ai_counterfeit_detections (
  id INT PRIMARY KEY AUTO_INCREMENT,
  image_url VARCHAR(500),
  card_name VARCHAR(255),
  player_name VARCHAR(255),
  counterfeit_probability DECIMAL(5, 2),
  risk_level VARCHAR(50),
  details TEXT,
  status ENUM('processing', 'completed', 'failed') DEFAULT 'processing',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_status (status)
);

-- AI Model Metrics Table
CREATE TABLE IF NOT EXISTS ai_model_metrics (
  id INT PRIMARY KEY AUTO_INCREMENT,
  model_name VARCHAR(255),
  accuracy DECIMAL(5, 4),
  precision DECIMAL(5, 4),
  recall DECIMAL(5, 4),
  f1_score DECIMAL(5, 4),
  last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_model_name (model_name)
);

-- AI Requests Table
CREATE TABLE IF NOT EXISTS ai_requests (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT,
  request_type VARCHAR(100),
  status ENUM('processing', 'completed', 'failed') DEFAULT 'processing',
  processing_time INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_user_id (user_id),
  INDEX idx_request_type (request_type),
  INDEX idx_status (status)
);

-- ============ PHASE 8: PRODUCT EXPANSION TABLES ============

-- Sealed Products Table
CREATE TABLE IF NOT EXISTS sealed_products (
  id INT PRIMARY KEY AUTO_INCREMENT,
  product_name VARCHAR(255) NOT NULL,
  product_type VARCHAR(100),
  release_year INT,
  manufacturer VARCHAR(255),
  current_price DECIMAL(10, 2),
  market_value DECIMAL(10, 2),
  condition VARCHAR(50),
  status ENUM('active', 'inactive') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_product_type (product_type),
  INDEX idx_manufacturer (manufacturer),
  INDEX idx_status (status)
);

-- Sealed Product Tracking Table
CREATE TABLE IF NOT EXISTS sealed_product_tracking (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  product_name VARCHAR(255),
  product_type VARCHAR(100),
  release_year INT,
  manufacturer VARCHAR(255),
  purchase_price DECIMAL(10, 2),
  status ENUM('active', 'sold') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_user_id (user_id),
  INDEX idx_status (status),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Memorabilia Table
CREATE TABLE IF NOT EXISTS memorabilia (
  id INT PRIMARY KEY AUTO_INCREMENT,
  item_name VARCHAR(255) NOT NULL,
  item_type VARCHAR(100),
  player_name VARCHAR(255),
  team VARCHAR(100),
  year INT,
  authentication VARCHAR(100),
  current_price DECIMAL(10, 2),
  market_value DECIMAL(10, 2),
  status ENUM('active', 'inactive') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_item_type (item_type),
  INDEX idx_player_name (player_name),
  INDEX idx_status (status)
);

-- Memorabilia Tracking Table
CREATE TABLE IF NOT EXISTS memorabilia_tracking (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  item_name VARCHAR(255),
  item_type VARCHAR(100),
  player_name VARCHAR(255),
  team VARCHAR(100),
  year INT,
  authentication VARCHAR(100),
  purchase_price DECIMAL(10, 2),
  status ENUM('active', 'sold') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_user_id (user_id),
  INDEX idx_status (status),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Ticket Stubs Table
CREATE TABLE IF NOT EXISTS ticket_stubs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  event_name VARCHAR(255) NOT NULL,
  event_date DATE,
  team VARCHAR(100),
  opponent VARCHAR(100),
  venue VARCHAR(255),
  ticket_type VARCHAR(100),
  current_price DECIMAL(10, 2),
  market_value DECIMAL(10, 2),
  status ENUM('active', 'inactive') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_event_date (event_date),
  INDEX idx_team (team),
  INDEX idx_status (status)
);

-- Ticket Stub Tracking Table
CREATE TABLE IF NOT EXISTS ticket_stub_tracking (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  event_name VARCHAR(255),
  event_date DATE,
  team VARCHAR(100),
  opponent VARCHAR(100),
  venue VARCHAR(255),
  ticket_type VARCHAR(100),
  purchase_price DECIMAL(10, 2),
  status ENUM('active', 'sold') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_user_id (user_id),
  INDEX idx_event_date (event_date),
  INDEX idx_status (status),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Comic Books Table
CREATE TABLE IF NOT EXISTS comic_books (
  id INT PRIMARY KEY AUTO_INCREMENT,
  title VARCHAR(255) NOT NULL,
  issue_number INT,
  publisher VARCHAR(255),
  release_year INT,
  grade VARCHAR(10),
  current_price DECIMAL(10, 2),
  market_value DECIMAL(10, 2),
  status ENUM('active', 'inactive') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_publisher (publisher),
  INDEX idx_title (title),
  INDEX idx_status (status)
);

-- Comic Book Tracking Table
CREATE TABLE IF NOT EXISTS comic_book_tracking (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  title VARCHAR(255),
  issue_number INT,
  publisher VARCHAR(255),
  release_year INT,
  grade VARCHAR(10),
  purchase_price DECIMAL(10, 2),
  status ENUM('active', 'sold') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_user_id (user_id),
  INDEX idx_status (status),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Funko Pops Table
CREATE TABLE IF NOT EXISTS funko_pops (
  id INT PRIMARY KEY AUTO_INCREMENT,
  character_name VARCHAR(255) NOT NULL,
  series VARCHAR(255),
  release_year INT,
  box_condition VARCHAR(50),
  rarity VARCHAR(50),
  current_price DECIMAL(10, 2),
  market_value DECIMAL(10, 2),
  status ENUM('active', 'inactive') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_series (series),
  INDEX idx_rarity (rarity),
  INDEX idx_status (status)
);

-- Funko Pop Tracking Table
CREATE TABLE IF NOT EXISTS funko_pop_tracking (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  character_name VARCHAR(255),
  series VARCHAR(255),
  release_year INT,
  box_condition VARCHAR(50),
  rarity VARCHAR(50),
  purchase_price DECIMAL(10, 2),
  status ENUM('active', 'sold') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_user_id (user_id),
  INDEX idx_status (status),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Video Games Table
CREATE TABLE IF NOT EXISTS video_games (
  id INT PRIMARY KEY AUTO_INCREMENT,
  title VARCHAR(255) NOT NULL,
  platform VARCHAR(100),
  release_year INT,
  condition VARCHAR(50),
  box_condition VARCHAR(50),
  current_price DECIMAL(10, 2),
  market_value DECIMAL(10, 2),
  status ENUM('active', 'inactive') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_platform (platform),
  INDEX idx_title (title),
  INDEX idx_status (status)
);

-- Video Game Tracking Table
CREATE TABLE IF NOT EXISTS video_game_tracking (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  title VARCHAR(255),
  platform VARCHAR(100),
  release_year INT,
  condition VARCHAR(50),
  box_condition VARCHAR(50),
  purchase_price DECIMAL(10, 2),
  status ENUM('active', 'sold') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_user_id (user_id),
  INDEX idx_status (status),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
