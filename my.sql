CREATE DATABASE genx_wallet;
USE genx_wallet;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  phone VARCHAR(20) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  wallet_address VARCHAR(58),
  balance DECIMAL(20,8) DEFAULT 0,
  is_verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE transactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  from_user_id INT,
  to_phone VARCHAR(20),
  to_user_id INT,
  amount DECIMAL(20,8),
  type ENUM('transfer', 'deposit') DEFAULT 'transfer',
  tx_hash VARCHAR(100),
  status ENUM('pending', 'confirmed', 'failed') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (from_user_id) REFERENCES users(id),
  FOREIGN KEY (to_user_id) REFERENCES users(id)
);

CREATE TABLE messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  from_user_id INT,
  to_user_id INT NULL, -- NULL for AI chats
  message TEXT,
  is_ai BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (from_user_id) REFERENCES users(id)
);

-- Indexes for performance
CREATE INDEX idx_phone ON users(phone);
CREATE INDEX idx_wallet ON users(wallet_address);
CREATE INDEX idx_tx_from ON transactions(from_user_id);
CREATE INDEX idx_tx_to ON transactions(to_user_id);
