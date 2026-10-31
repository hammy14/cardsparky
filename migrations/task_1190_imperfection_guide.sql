-- Task 1190: Imperfection Guide
-- Creates tables for storing imperfection types and assessments

CREATE TABLE IF NOT EXISTS imperfection_types (
  id INT PRIMARY KEY AUTO_INCREMENT,
  imperfection_key VARCHAR(50) UNIQUE NOT NULL,
  imperfection_name VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  icon VARCHAR(10),
  value_impact VARCHAR(255) NOT NULL,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS imperfection_severity_levels (
  id INT PRIMARY KEY AUTO_INCREMENT,
  imperfection_id INT NOT NULL,
  severity_level VARCHAR(50) NOT NULL,
  severity_order INT DEFAULT 0,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (imperfection_id) REFERENCES imperfection_types(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS imperfection_causes (
  id INT PRIMARY KEY AUTO_INCREMENT,
  imperfection_id INT NOT NULL,
  cause_text TEXT NOT NULL,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (imperfection_id) REFERENCES imperfection_types(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS imperfection_prevention (
  id INT PRIMARY KEY AUTO_INCREMENT,
  imperfection_id INT NOT NULL,
  prevention_tip TEXT NOT NULL,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (imperfection_id) REFERENCES imperfection_types(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS card_imperfections (
  id INT PRIMARY KEY AUTO_INCREMENT,
  card_id INT NOT NULL,
  imperfection_id INT NOT NULL,
  severity_level VARCHAR(50),
  detected_by INT,
  detection_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (imperfection_id) REFERENCES imperfection_types(id),
  INDEX idx_card_id (card_id),
  INDEX idx_imperfection_id (imperfection_id)
);

-- Insert imperfection types
INSERT INTO imperfection_types (imperfection_key, imperfection_name, description, icon, value_impact, sort_order) VALUES
('creases', 'Creases', 'Fold marks or bends in the card surface', '〰️', 'Severe - Can reduce value by 50-80%', 1),
('corners', 'Corner Wear', 'Rounding, fraying, or damage to card corners', '📐', 'Moderate to Severe - Can reduce value by 20-60%', 2),
('edges', 'Edge Wear', 'Fraying, chipping, or discoloration along card edges', '✂️', 'Moderate - Can reduce value by 15-40%', 3),
('centering', 'Centering Issues', 'Uneven borders or off-center printing', '⚖️', 'Moderate - Can reduce value by 10-30%', 4),
('surface-wear', 'Surface Wear', 'Scratches, scuffs, or loss of gloss on card surface', '🎨', 'Moderate - Can reduce value by 15-50%', 5),
('print-defects', 'Print Defects', 'Print lines, spots, color variations, or ink issues', '🖨️', 'Varies - Can reduce value by 5-40%', 6),
('stains', 'Stains & Discoloration', 'Spots, marks, or discoloration from various sources', '💧', 'Severe - Can reduce value by 30-80%', 7),
('warping', 'Warping & Bending', 'Card is bent, warped, or not flat', '〰️', 'Moderate to Severe - Can reduce value by 20-70%', 8),
('fading', 'Color Fading', 'Loss of color vibrancy or bleaching', '🌅', 'Moderate - Can reduce value by 15-50%', 9),
('back-damage', 'Back Damage', 'Damage specific to the back of the card', '🔙', 'Moderate - Can reduce value by 10-40%', 10);

-- Insert severity levels for Creases
INSERT INTO imperfection_severity_levels (imperfection_id, severity_level, severity_order) VALUES
((SELECT id FROM imperfection_types WHERE imperfection_key = 'creases'), 'Minor', 1),
((SELECT id FROM imperfection_types WHERE imperfection_key = 'creases'), 'Moderate', 2),
((SELECT id FROM imperfection_types WHERE imperfection_key = 'creases'), 'Severe', 3);

-- Insert severity levels for Corners
INSERT INTO imperfection_severity_levels (imperfection_id, severity_level, severity_order) VALUES
((SELECT id FROM imperfection_types WHERE imperfection_key = 'corners'), 'Light', 1),
((SELECT id FROM imperfection_types WHERE imperfection_key = 'corners'), 'Moderate', 2),
((SELECT id FROM imperfection_types WHERE imperfection_key = 'corners'), 'Heavy', 3);

-- Insert severity levels for Edges
INSERT INTO imperfection_severity_levels (imperfection_id, severity_level, severity_order) VALUES
((SELECT id FROM imperfection_types WHERE imperfection_key = 'edges'), 'Light', 1),
((SELECT id FROM imperfection_types WHERE imperfection_key = 'edges'), 'Moderate', 2),
((SELECT id FROM imperfection_types WHERE imperfection_key = 'edges'), 'Heavy', 3);

-- Insert causes for Creases
INSERT INTO imperfection_causes (imperfection_id, cause_text, sort_order) VALUES
((SELECT id FROM imperfection_types WHERE imperfection_key = 'creases'), 'Card bent during storage', 1),
((SELECT id FROM imperfection_types WHERE imperfection_key = 'creases'), 'Improper handling or shipping', 2),
((SELECT id FROM imperfection_types WHERE imperfection_key = 'creases'), 'Pressure from stacked cards', 3),
((SELECT id FROM imperfection_types WHERE imperfection_key = 'creases'), 'Moisture damage causing warping', 4);

-- Insert causes for Corners
INSERT INTO imperfection_causes (imperfection_id, cause_text, sort_order) VALUES
((SELECT id FROM imperfection_types WHERE imperfection_key = 'corners'), 'Frequent handling and shuffling', 1),
((SELECT id FROM imperfection_types WHERE imperfection_key = 'corners'), 'Rubbing against other cards', 2),
((SELECT id FROM imperfection_types WHERE imperfection_key = 'corners'), 'Improper storage in boxes', 3),
((SELECT id FROM imperfection_types WHERE imperfection_key = 'corners'), 'Wear from play or use', 4);

-- Insert prevention tips for Creases
INSERT INTO imperfection_prevention (imperfection_id, prevention_tip, sort_order) VALUES
((SELECT id FROM imperfection_types WHERE imperfection_key = 'creases'), 'Store cards in protective sleeves', 1),
((SELECT id FROM imperfection_types WHERE imperfection_key = 'creases'), 'Use card holders or binders', 2),
((SELECT id FROM imperfection_types WHERE imperfection_key = 'creases'), 'Avoid stacking heavy items on cards', 3),
((SELECT id FROM imperfection_types WHERE imperfection_key = 'creases'), 'Keep cards in dry environment', 4);

-- Insert prevention tips for Corners
INSERT INTO imperfection_prevention (imperfection_id, prevention_tip, sort_order) VALUES
((SELECT id FROM imperfection_types WHERE imperfection_key = 'corners'), 'Use card sleeves for protection', 1),
((SELECT id FROM imperfection_types WHERE imperfection_key = 'corners'), 'Store in top-loaders or binders', 2),
((SELECT id FROM imperfection_types WHERE imperfection_key = 'corners'), 'Minimize handling', 3),
((SELECT id FROM imperfection_types WHERE imperfection_key = 'corners'), 'Use card storage boxes with padding', 4);
