CREATE DATABASE lost_and_found;

USE lost_and_found;

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100),
    email VARCHAR(100) UNIQUE,
    password VARCHAR(255), -- hashed password
    user_type ENUM('staff', 'lecturer', 'student') NOT NULL,
    staff_id VARCHAR(50) NULL,
    lecturer_id VARCHAR(50) NULL,
    student_id VARCHAR(50) NULL,
    avatar VARCHAR(255) NULL, -- Profile picture URL
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE reports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    item_name VARCHAR(255),
    description TEXT,
    image_url VARCHAR(255),
    category VARCHAR(100),
    status ENUM('pending claim', 'claimed', 'still missing') NOT NULL,
    report_type ENUM('found', 'lost') NOT NULL,
    lost_datetime TIMESTAMP NULL,
    found_datetime TIMESTAMP NULL,
    location VARCHAR(255),
    additional_remarks TEXT NULL,
    reward DECIMAL(10, 2) NULL, -- For reward, if any
    uploaded_by INT,
    FOREIGN KEY (uploaded_by) REFERENCES users(id),
    upload_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE USER 'fypAdmin'@'192.168.100.70' IDENTIFIED BY 'faye1110';
GRANT ALL PRIVILEGES ON FoundIt_DB.* TO 'fypAdmin'@'192.168.100.70' WITH GRANT OPTION;
FLUSH PRIVILEGES;

ALTER USER 'root'@'localhost' IDENTIFIED WITH mysql_native_password BY 'faye1110';
FLUSH PRIVILEGES;

SELECT * FROM reports;

SELECT user, host, plugin FROM mysql.user WHERE user = 'root';

ALTER USER 'root'@'localhost' IDENTIFIED WITH mysql_native_password BY 'faye1110';
FLUSH PRIVILEGES;

CREATE TABLE messages (
  id int NOT NULL AUTO_INCREMENT,
  sender_id int NOT NULL,
  receiver_id int NOT NULL,
  report_id int NOT NULL,
  message text NOT NULL,
  is_read tinyint(1) DEFAULT 0,
  sent_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY messages_sender_fk (sender_id),
  KEY messages_receiver_fk (receiver_id),
  KEY messages_report_fk (report_id),
  CONSTRAINT messages_sender_fk FOREIGN KEY (sender_id) REFERENCES users (id),
  CONSTRAINT messages_receiver_fk FOREIGN KEY (receiver_id) REFERENCES users (id),
  CONSTRAINT messages_report_fk FOREIGN KEY (report_id) REFERENCES reports (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `verification_codes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `report_id` int NOT NULL,
  `code` varchar(8) NOT NULL,
  `type` enum('claim','return') NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `used` tinyint(1) DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `codes_report_fk` (`report_id`),
  CONSTRAINT `codes_report_fk` FOREIGN KEY (`report_id`) REFERENCES `reports` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `chatbot_messages` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `message` text NOT NULL,
  `is_from_user` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `chatbot_user_fk` (`user_id`),
  CONSTRAINT `chatbot_user_fk` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;


CREATE TABLE IF NOT EXISTS `chatbot_messages` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `message` TEXT NOT NULL,
  `is_from_user` BOOLEAN NOT NULL DEFAULT FALSE,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
);

-- Add an index for faster retrieval of messages by user
CREATE INDEX idx_chatbot_user ON chatbot_messages(user_id);

CREATE TABLE `notifications` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `message` text NOT NULL,
  `link` varchar(255) DEFAULT NULL,
  `read` boolean DEFAULT FALSE,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `notifications_ibfk_1` (`user_id`),
  CONSTRAINT `notifications_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

DROP TABLE chatbot_imagess;

-- Create chatbot conversations table
CREATE TABLE chatbot_conversations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  message TEXT NOT NULL,
  ai_response TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Create chatbot images table
CREATE TABLE chatbot_images (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  conversation_id INT,
  image_url VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (conversation_id) REFERENCES chatbot_conversations(id) ON DELETE SET NULL
);

-- ALTER TABLE `verification_codes`
-- ADD CONSTRAINT `codes_report_fk_2` FOREIGN KEY (`send_to`) REFERENCES `users` (`id`);

ALTER TABLE `verification_codes`
ADD CONSTRAINT `codes_user_fk` FOREIGN KEY (`send_to`) REFERENCES `users` (`id`) ON DELETE CASCADE;

ALTER TABLE `reports`
ADD CONSTRAINT `reports_ibfk_3` FOREIGN KEY (`finder_id`) REFERENCES `users` (`id`);