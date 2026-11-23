CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  role ENUM('requester','agent','admin') NOT NULL,
  level ENUM('junior','senior') NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  password_hash VARCHAR(100) NOT NULL
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS tickets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(20) NOT NULL,
  urgency VARCHAR(10) NOT NULL,
  impact VARCHAR(12) NOT NULL,
  priority VARCHAR(2) NOT NULL,
  status VARCHAR(12) NOT NULL DEFAULT 'new',
  requester_id INT NOT NULL,
  assignee_id INT NULL,
  created_at DATETIME(3) NOT NULL,
  due_at DATETIME(3) NOT NULL,
  resolved_at DATETIME(3) NULL,
  reopen_count INT NOT NULL DEFAULT 0,
  escalated TINYINT(1) NOT NULL DEFAULT 0,
  rating TINYINT NULL,
  INDEX idx_tickets_status (status),
  INDEX idx_tickets_requester (requester_id),
  INDEX idx_tickets_assignee (assignee_id),
  CONSTRAINT fk_tickets_requester FOREIGN KEY (requester_id) REFERENCES users (id),
  CONSTRAINT fk_tickets_assignee FOREIGN KEY (assignee_id) REFERENCES users (id)
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS comments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ticket_id INT NOT NULL,
  author_id INT NOT NULL,
  body VARCHAR(1000) NOT NULL,
  internal TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL,
  INDEX idx_comments_ticket (ticket_id),
  CONSTRAINT fk_comments_ticket FOREIGN KEY (ticket_id) REFERENCES tickets (id),
  CONSTRAINT fk_comments_author FOREIGN KEY (author_id) REFERENCES users (id)
) DEFAULT CHARSET=utf8mb4
