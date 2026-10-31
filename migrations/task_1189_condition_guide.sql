-- Task 1189: Condition Standardization Guide
-- Creates tables for storing condition standards and grading criteria

CREATE TABLE IF NOT EXISTS card_conditions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  condition_key VARCHAR(50) UNIQUE NOT NULL,
  condition_name VARCHAR(100) NOT NULL,
  grade_range VARCHAR(20) NOT NULL,
  description TEXT NOT NULL,
  value_impact VARCHAR(255) NOT NULL,
  rarity_level VARCHAR(50) NOT NULL,
  icon VARCHAR(10),
  sort_order INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS condition_criteria (
  id INT PRIMARY KEY AUTO_INCREMENT,
  condition_id INT NOT NULL,
  criterion_text TEXT NOT NULL,
  category VARCHAR(50) NOT NULL,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (condition_id) REFERENCES card_conditions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS card_condition_assessments (
  id INT PRIMARY KEY AUTO_INCREMENT,
  card_id INT NOT NULL,
  condition_id INT NOT NULL,
  assessed_by INT,
  assessment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  notes TEXT,
  confidence_level ENUM('low', 'medium', 'high') DEFAULT 'medium',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (condition_id) REFERENCES card_conditions(id),
  INDEX idx_card_id (card_id),
  INDEX idx_condition_id (condition_id)
);

-- Insert standard condition levels
INSERT INTO card_conditions (condition_key, condition_name, grade_range, description, value_impact, rarity_level, icon, sort_order) VALUES
('mint', 'Mint (M)', '9-10', 'Perfect or near-perfect condition. Card appears fresh from pack.', 'Highest value - premium pricing', 'Very rare', '✨', 1),
('near-mint', 'Near Mint (NM)', '8-8.5', 'Looks fresh from pack with only minor imperfections visible under close inspection.', 'High value - strong market demand', 'Rare', '⭐', 2),
('excellent', 'Excellent (EX)', '7-7.5', 'Shows minimal wear. Card appears to have been well-cared for.', 'Good value - solid market demand', 'Uncommon', '👍', 3),
('very-good', 'Very Good (VG)', '6-6.5', 'Shows moderate wear but remains collectible. Visible wear on corners and edges.', 'Moderate value - casual collector appeal', 'Common', '📊', 4),
('good', 'Good (G)', '5-5.5', 'Heavy wear visible. Card is still playable/collectible but shows significant use.', 'Low value - budget collector appeal', 'Very common', '⚠️', 5),
('fair', 'Fair (F)', '4-4.5', 'Significant wear and damage. Card is heavily played or stored poorly.', 'Minimal value - bulk/filler only', 'Extremely common', '❌', 6),
('poor', 'Poor (P)', '1-3', 'Extreme wear, damage, or defects. Card is barely collectible.', 'No value - not collectible', 'Not collectible', '🗑️', 7);

-- Insert condition criteria for Mint
INSERT INTO condition_criteria (condition_id, criterion_text, category, sort_order) VALUES
((SELECT id FROM card_conditions WHERE condition_key = 'mint'), 'Sharp corners with no wear', 'corners', 1),
((SELECT id FROM card_conditions WHERE condition_key = 'mint'), 'Perfect centering', 'centering', 2),
((SELECT id FROM card_conditions WHERE condition_key = 'mint'), 'No visible surface wear', 'surface', 3),
((SELECT id FROM card_conditions WHERE condition_key = 'mint'), 'Pristine edges', 'edges', 4),
((SELECT id FROM card_conditions WHERE condition_key = 'mint'), 'No print defects', 'print', 5),
((SELECT id FROM card_conditions WHERE condition_key = 'mint'), 'Perfect gloss and finish', 'finish', 6);

-- Insert condition criteria for Near Mint
INSERT INTO condition_criteria (condition_id, criterion_text, category, sort_order) VALUES
((SELECT id FROM card_conditions WHERE condition_key = 'near-mint'), 'Slight corner wear visible only under magnification', 'corners', 1),
((SELECT id FROM card_conditions WHERE condition_key = 'near-mint'), 'Slight centering issues', 'centering', 2),
((SELECT id FROM card_conditions WHERE condition_key = 'near-mint'), 'Minimal surface wear', 'surface', 3),
((SELECT id FROM card_conditions WHERE condition_key = 'near-mint'), 'Clean edges with possible light wear', 'edges', 4),
((SELECT id FROM card_conditions WHERE condition_key = 'near-mint'), 'No major print defects', 'print', 5),
((SELECT id FROM card_conditions WHERE condition_key = 'near-mint'), 'Excellent gloss and finish', 'finish', 6);

-- Insert condition criteria for Excellent
INSERT INTO condition_criteria (condition_id, criterion_text, category, sort_order) VALUES
((SELECT id FROM card_conditions WHERE condition_key = 'excellent'), 'Light corner wear visible', 'corners', 1),
((SELECT id FROM card_conditions WHERE condition_key = 'excellent'), 'Slight centering issues', 'centering', 2),
((SELECT id FROM card_conditions WHERE condition_key = 'excellent'), 'Light surface wear', 'surface', 3),
((SELECT id FROM card_conditions WHERE condition_key = 'excellent'), 'Light edge wear', 'edges', 4),
((SELECT id FROM card_conditions WHERE condition_key = 'excellent'), 'Minor print defects acceptable', 'print', 5),
((SELECT id FROM card_conditions WHERE condition_key = 'excellent'), 'Good gloss and finish', 'finish', 6);

-- Insert condition criteria for Very Good
INSERT INTO condition_criteria (condition_id, criterion_text, category, sort_order) VALUES
((SELECT id FROM card_conditions WHERE condition_key = 'very-good'), 'Noticeable corner wear', 'corners', 1),
((SELECT id FROM card_conditions WHERE condition_key = 'very-good'), 'Moderate centering issues', 'centering', 2),
((SELECT id FROM card_conditions WHERE condition_key = 'very-good'), 'Visible surface wear', 'surface', 3),
((SELECT id FROM card_conditions WHERE condition_key = 'very-good'), 'Visible edge wear', 'edges', 4),
((SELECT id FROM card_conditions WHERE condition_key = 'very-good'), 'Some print defects', 'print', 5),
((SELECT id FROM card_conditions WHERE condition_key = 'very-good'), 'Moderate gloss and finish', 'finish', 6);

-- Insert condition criteria for Good
INSERT INTO condition_criteria (condition_id, criterion_text, category, sort_order) VALUES
((SELECT id FROM card_conditions WHERE condition_key = 'good'), 'Heavy corner wear', 'corners', 1),
((SELECT id FROM card_conditions WHERE condition_key = 'good'), 'Poor centering', 'centering', 2),
((SELECT id FROM card_conditions WHERE condition_key = 'good'), 'Heavy surface wear', 'surface', 3),
((SELECT id FROM card_conditions WHERE condition_key = 'good'), 'Heavy edge wear', 'edges', 4),
((SELECT id FROM card_conditions WHERE condition_key = 'good'), 'Multiple print defects', 'print', 5),
((SELECT id FROM card_conditions WHERE condition_key = 'good'), 'Worn gloss and finish', 'finish', 6);

-- Insert condition criteria for Fair
INSERT INTO condition_criteria (condition_id, criterion_text, category, sort_order) VALUES
((SELECT id FROM card_conditions WHERE condition_key = 'fair'), 'Severe corner wear and rounding', 'corners', 1),
((SELECT id FROM card_conditions WHERE condition_key = 'fair'), 'Very poor centering', 'centering', 2),
((SELECT id FROM card_conditions WHERE condition_key = 'fair'), 'Severe surface wear and creases', 'surface', 3),
((SELECT id FROM card_conditions WHERE condition_key = 'fair'), 'Severe edge wear', 'edges', 4),
((SELECT id FROM card_conditions WHERE condition_key = 'fair'), 'Multiple print defects', 'print', 5),
((SELECT id FROM card_conditions WHERE condition_key = 'fair'), 'Minimal gloss remaining', 'finish', 6);

-- Insert condition criteria for Poor
INSERT INTO condition_criteria (condition_id, criterion_text, category, sort_order) VALUES
((SELECT id FROM card_conditions WHERE condition_key = 'poor'), 'Extreme corner damage', 'corners', 1),
((SELECT id FROM card_conditions WHERE condition_key = 'poor'), 'Severe centering issues', 'centering', 2),
((SELECT id FROM card_conditions WHERE condition_key = 'poor'), 'Extreme surface damage', 'surface', 3),
((SELECT id FROM card_conditions WHERE condition_key = 'poor'), 'Extreme edge damage', 'edges', 4),
((SELECT id FROM card_conditions WHERE condition_key = 'poor'), 'Major print defects', 'print', 5),
((SELECT id FROM card_conditions WHERE condition_key = 'poor'), 'No gloss remaining', 'finish', 6);
