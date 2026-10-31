CREATE DATABASE IF NOT EXISTS ProjectTracker;
USE ProjectTracker;

CREATE TABLE IF NOT EXISTS projects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  status ENUM('Active','On Hold','Completed','Cancelled') DEFAULT 'Active',
  shirt_size ENUM('XS','S','M','L','XL') DEFAULT 'XS',
  site_id INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_site_id (site_id)
);

CREATE TABLE IF NOT EXISTS works (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  status ENUM('Backlog','In Progress','In Review','Done','Cancelled') DEFAULT 'Backlog',
  priority ENUM('Low','Medium','High','Critical') DEFAULT 'Medium',
  lead VARCHAR(100),
  shirt_size ENUM('XS','S','M','L','XL') DEFAULT 'M',
  sort_order INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  INDEX idx_project_id (project_id)
);

CREATE TABLE IF NOT EXISTS releases (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  version VARCHAR(50) NOT NULL,
  name VARCHAR(255),
  description TEXT,
  release_date DATE,
  status ENUM('Planning','In Progress','Released') DEFAULT 'Planning',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS tasks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  work_id INT,
  release_id INT,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  plan TEXT,
  done TEXT,
  type ENUM('Enhancement','Bug','Change Request') DEFAULT 'Enhancement',
  status ENUM('Idea','Backlog','In Progress','In Review','Done','Cancelled') DEFAULT 'Idea',
  priority ENUM('Low','Medium','High','Critical') DEFAULT 'Medium',
  shirt_size ENUM('XS','S','M','L','XL') DEFAULT 'S',
  assignee VARCHAR(255),
  phase INT,
  sort_order INT DEFAULT 0,
  impact INT,
  effort INT,
  est_hours DECIMAL(10,2),
  actual_hours DECIMAL(10,2),
  model VARCHAR(100),
  checklist JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY (work_id) REFERENCES works(id) ON DELETE SET NULL,
  FOREIGN KEY (release_id) REFERENCES releases(id) ON DELETE SET NULL,
  INDEX idx_project_id (project_id),
  INDEX idx_work_id (work_id),
  INDEX idx_status (status)
);

CREATE TABLE IF NOT EXISTS comments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  task_id INT NOT NULL,
  user_name VARCHAR(100),
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
  INDEX idx_task_id (task_id)
);

CREATE TABLE IF NOT EXISTS project_templates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE,
  description TEXT,
  works JSON NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
