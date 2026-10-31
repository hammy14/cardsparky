-- eBay Phase 2 Database Tables Migration
-- This script creates tables for storing eBay inventory, listings, orders, and pricing data

-- ============================================================================
-- INVENTORY TRACKING TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS ebay_inventory (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sku VARCHAR(255) UNIQUE NOT NULL,
  title VARCHAR(500) NOT NULL,
  description LONGTEXT,
  quantity INT DEFAULT 0,
  item_condition VARCHAR(50) DEFAULT 'NEW',
  category VARCHAR(255),
  price DECIMAL(10, 2),
  imageUrls JSON,
  aspects JSON,
  lastSyncedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_sku (sku),
  INDEX idx_category (category),
  INDEX idx_item_condition (item_condition)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- LISTING DRAFTS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS ebay_listing_drafts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  draftId VARCHAR(255) UNIQUE NOT NULL,
  title VARCHAR(500) NOT NULL,
  description LONGTEXT,
  price DECIMAL(10, 2) NOT NULL,
  quantity INT DEFAULT 1,
  category VARCHAR(255),
  item_condition VARCHAR(50) DEFAULT 'NEW',
  imageUrls JSON,
  variations JSON,
  status VARCHAR(50) DEFAULT 'DRAFT',
  publishedItemId VARCHAR(255),
  publishedAt TIMESTAMP NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_draftId (draftId),
  INDEX idx_status (status),
  INDEX idx_publishedItemId (publishedItemId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- LISTING TEMPLATES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS ebay_listing_templates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  templateName VARCHAR(255) UNIQUE NOT NULL,
  title VARCHAR(500) NOT NULL,
  description LONGTEXT,
  category VARCHAR(255),
  item_condition VARCHAR(50) DEFAULT 'NEW',
  shippingCost DECIMAL(10, 2) DEFAULT 0,
  shippingType VARCHAR(50) DEFAULT 'FLAT_RATE',
  returnPolicy JSON,
  paymentMethods JSON,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_templateName (templateName)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- ORDERS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS ebay_orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  orderId VARCHAR(255) UNIQUE NOT NULL,
  buyerId VARCHAR(255),
  buyerUsername VARCHAR(255),
  orderStatus VARCHAR(50),
  fulfillmentStatus VARCHAR(50),
  paymentStatus VARCHAR(50),
  totalAmount DECIMAL(10, 2),
  currency VARCHAR(10) DEFAULT 'USD',
  lineItemCount INT DEFAULT 0,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  lastModifiedAt TIMESTAMP NULL,
  syncedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_orderId (orderId),
  INDEX idx_buyerId (buyerId),
  INDEX idx_orderStatus (orderStatus),
  INDEX idx_createdAt (createdAt)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- ORDER FULFILLMENTS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS ebay_order_fulfillments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  fulfillmentId VARCHAR(255) UNIQUE NOT NULL,
  orderId VARCHAR(255) NOT NULL,
  trackingNumber VARCHAR(255),
  carrier VARCHAR(100),
  shippedDate TIMESTAMP NULL,
  estimatedDeliveryDate TIMESTAMP NULL,
  lineItems JSON,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (orderId) REFERENCES ebay_orders(orderId),
  INDEX idx_fulfillmentId (fulfillmentId),
  INDEX idx_orderId (orderId),
  INDEX idx_trackingNumber (trackingNumber)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- PRICE HISTORY TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS ebay_price_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sku VARCHAR(255) NOT NULL,
  oldPrice DECIMAL(10, 2),
  newPrice DECIMAL(10, 2) NOT NULL,
  priceChange DECIMAL(10, 2),
  percentageChange DECIMAL(5, 2),
  appliedRule VARCHAR(255),
  appliedPromotion VARCHAR(255),
  reason VARCHAR(255),
  changedBy VARCHAR(255),
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sku (sku),
  INDEX idx_createdAt (createdAt),
  INDEX idx_appliedRule (appliedRule),
  INDEX idx_appliedPromotion (appliedPromotion)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- PRICE RULES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS ebay_price_rules (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ruleName VARCHAR(255) UNIQUE NOT NULL,
  type VARCHAR(50) NOT NULL,
  value DECIMAL(10, 2),
  minPrice DECIMAL(10, 2) DEFAULT 0,
  maxPrice DECIMAL(10, 2) DEFAULT 999999.99,
  conditions JSON,
  active BOOLEAN DEFAULT TRUE,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_ruleName (ruleName),
  INDEX idx_active (active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- PROMOTIONS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS ebay_promotions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  promotionName VARCHAR(255) UNIQUE NOT NULL,
  type VARCHAR(50) NOT NULL,
  discount DECIMAL(10, 2),
  startDate TIMESTAMP NULL,
  endDate TIMESTAMP NULL,
  applicableItems JSON,
  conditions JSON,
  active BOOLEAN DEFAULT TRUE,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_promotionName (promotionName),
  INDEX idx_active (active),
  INDEX idx_startDate (startDate),
  INDEX idx_endDate (endDate)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- PROMOTION PERFORMANCE TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS ebay_promotion_performance (
  id INT AUTO_INCREMENT PRIMARY KEY,
  promotionName VARCHAR(255) NOT NULL,
  promotionType VARCHAR(50),
  impressions INT DEFAULT 0,
  clicks INT DEFAULT 0,
  conversions INT DEFAULT 0,
  revenue DECIMAL(10, 2) DEFAULT 0,
  itemsSold INT DEFAULT 0,
  ctr DECIMAL(5, 2),
  conversionRate DECIMAL(5, 2),
  averageRevenuePerItem DECIMAL(10, 2),
  trackedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_promotionName (promotionName),
  INDEX idx_trackedAt (trackedAt)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- INVENTORY SYNC LOG TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS ebay_inventory_sync_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  operation VARCHAR(50),
  sku VARCHAR(255),
  status VARCHAR(50),
  details LONGTEXT,
  syncedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sku (sku),
  INDEX idx_operation (operation),
  INDEX idx_status (status),
  INDEX idx_syncedAt (syncedAt)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- LISTING OPERATIONS LOG TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS ebay_listing_operations_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  operation VARCHAR(50),
  reference VARCHAR(255),
  status VARCHAR(50),
  details LONGTEXT,
  operatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_operation (operation),
  INDEX idx_reference (reference),
  INDEX idx_status (status),
  INDEX idx_operatedAt (operatedAt)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- ORDER OPERATIONS LOG TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS ebay_order_operations_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  operation VARCHAR(50),
  orderId VARCHAR(255),
  status VARCHAR(50),
  details LONGTEXT,
  operatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_operation (operation),
  INDEX idx_orderId (orderId),
  INDEX idx_status (status),
  INDEX idx_operatedAt (operatedAt)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- PRICING OPERATIONS LOG TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS ebay_pricing_operations_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  operation VARCHAR(50),
  reference VARCHAR(255),
  status VARCHAR(50),
  details LONGTEXT,
  operatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_operation (operation),
  INDEX idx_reference (reference),
  INDEX idx_status (status),
  INDEX idx_operatedAt (operatedAt)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
