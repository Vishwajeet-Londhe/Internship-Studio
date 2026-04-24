CREATE DATABASE IF NOT EXISTS internship_chat CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE internship_chat;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  is_online TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS messages (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  sender_id INT UNSIGNED NOT NULL,
  receiver_id INT UNSIGNED NOT NULL,
  content TEXT NOT NULL,
  attachment_name VARCHAR(255) NULL,
  attachment_url VARCHAR(500) NULL,
  attachment_mime VARCHAR(120) NULL,
  attachment_size INT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_messages_sender FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_messages_receiver FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_messages_pair_time (sender_id, receiver_id, created_at)
);

CREATE TABLE IF NOT EXISTS chat_groups (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  created_by INT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_groups_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS group_members (
  group_id INT UNSIGNED NOT NULL,
  user_id INT UNSIGNED NOT NULL,
  joined_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (group_id, user_id),
  CONSTRAINT fk_group_members_group FOREIGN KEY (group_id) REFERENCES chat_groups(id) ON DELETE CASCADE,
  CONSTRAINT fk_group_members_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_group_members_user (user_id)
);

CREATE TABLE IF NOT EXISTS group_messages (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  group_id INT UNSIGNED NOT NULL,
  sender_id INT UNSIGNED NOT NULL,
  content TEXT NOT NULL,
  attachment_name VARCHAR(255) NULL,
  attachment_url VARCHAR(500) NULL,
  attachment_mime VARCHAR(120) NULL,
  attachment_size INT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_group_messages_group FOREIGN KEY (group_id) REFERENCES chat_groups(id) ON DELETE CASCADE,
  CONSTRAINT fk_group_messages_sender FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_group_messages_group_time (group_id, created_at)
);

CREATE TABLE IF NOT EXISTS user_presence (
  user_id INT UNSIGNED PRIMARY KEY,
  last_seen DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_presence_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_presence_last_seen (last_seen)
);

CREATE TABLE IF NOT EXISTS typing_status (
  sender_id INT UNSIGNED NOT NULL,
  receiver_id INT UNSIGNED NOT NULL,
  is_typing TINYINT(1) NOT NULL DEFAULT 0,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (sender_id, receiver_id),
  CONSTRAINT fk_typing_sender FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_typing_receiver FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_typing_receiver_updated (receiver_id, updated_at)
);

INSERT INTO users (name, email, password_hash, is_online)
VALUES
  ('Alex Johnson', 'alex@chat.com', '$2y$10$gI3gYzad28o8o9eyNnSP0.r4gSual49kd5mUgpLmVTBU5f7ZELpRy', 0),
  ('Nina Shah', 'nina@chat.com', '$2y$10$gI3gYzad28o8o9eyNnSP0.r4gSual49kd5mUgpLmVTBU5f7ZELpRy', 0),
  ('Rahul Patel', 'rahul@chat.com', '$2y$10$gI3gYzad28o8o9eyNnSP0.r4gSual49kd5mUgpLmVTBU5f7ZELpRy', 0),
  ('Sana Khan', 'sana@chat.com', '$2y$10$gI3gYzad28o8o9eyNnSP0.r4gSual49kd5mUgpLmVTBU5f7ZELpRy', 0)
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO messages (sender_id, receiver_id, content)
VALUES
  (1, 2, 'Hey Nina, are you available for the assignment sync?'),
  (2, 1, 'Yes, lets do it at 5 PM.'),
  (1, 3, 'Rahul, can you send DB schema?')
ON DUPLICATE KEY UPDATE content = VALUES(content);

INSERT INTO chat_groups (name, created_by)
SELECT 'General', 1
WHERE NOT EXISTS (
  SELECT 1 FROM chat_groups WHERE name = 'General'
);

INSERT INTO group_members (group_id, user_id)
SELECT g.id, u.id
FROM chat_groups g
JOIN users u
WHERE g.name = 'General'
ON DUPLICATE KEY UPDATE joined_at = joined_at;
