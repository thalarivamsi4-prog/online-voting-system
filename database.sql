CREATE DATABASE IF NOT EXISTS voting_system;
USE voting_system;

-- Create the tables
CREATE TABLE IF NOT EXISTS admins (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL,
    password VARCHAR(50) NOT NULL
);

CREATE TABLE IF NOT EXISTS candidates (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    party VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS voters (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(100) NOT NULL,
    otp VARCHAR(10),
    is_verified BOOLEAN DEFAULT 0,
    has_voted BOOLEAN DEFAULT 0
);

CREATE TABLE IF NOT EXISTS votes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    voter_id INT,
    candidate_id INT,
    FOREIGN KEY (voter_id) REFERENCES voters(id),
    FOREIGN KEY (candidate_id) REFERENCES candidates(id)
);

-- Fix permissions for the app user
CREATE USER IF NOT EXISTS 'voter_user'@'localhost' IDENTIFIED BY 'voter_pass';
GRANT ALL PRIVILEGES ON voting_system.* TO 'voter_user'@'localhost';
ALTER USER 'voter_user'@'localhost' IDENTIFIED WITH mysql_native_password BY 'voter_pass';
FLUSH PRIVILEGES;

-- Insert sample data
INSERT IGNORE INTO admins (username, password) VALUES ('admin', 'admin123');
INSERT IGNORE INTO candidates (name, party) VALUES ('Candidate ', 'ysrcp'), ('Candidate ', 'tdp');
INSERT IGNORE INTO voters (email, password) VALUES ('voter@example.com', 'voter123');
