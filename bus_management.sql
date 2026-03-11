-- ============================================
-- Bus Management System - Database Schema
-- ============================================

CREATE DATABASE IF NOT EXISTS bus_management;
USE bus_management;

-- ============================================
-- Users Table
-- ============================================
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('user', 'admin') DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- Buses Table
-- ============================================
CREATE TABLE IF NOT EXISTS buses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    bus_name VARCHAR(100) NOT NULL,
    bus_number VARCHAR(50) NOT NULL UNIQUE,
    source VARCHAR(100) NOT NULL,
    destination VARCHAR(100) NOT NULL,
    departure_time TIME NOT NULL,
    arrival_time TIME NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    seats_available INT NOT NULL,
    total_seats INT NOT NULL,
    bus_type ENUM('AC', 'Non-AC', 'Sleeper', 'Semi-Sleeper') DEFAULT 'AC',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- Bookings Table
-- ============================================
CREATE TABLE IF NOT EXISTS bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    bus_id INT NOT NULL,
    passenger_name VARCHAR(100) NOT NULL,
    passenger_age INT NOT NULL,
    passenger_gender ENUM('Male', 'Female', 'Other') NOT NULL,
    seat_number VARCHAR(10) NOT NULL,
    booking_date DATE NOT NULL,
    travel_date DATE NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    status ENUM('confirmed', 'cancelled') DEFAULT 'confirmed',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (bus_id) REFERENCES buses(id) ON DELETE CASCADE
);

-- ============================================
-- Default Admin User (password: admin123)
-- ============================================
INSERT INTO users (name, email, password, role) VALUES
('Admin', 'admin@busms.com', '$2b$10$rOzWqQzQzQzQzQzQzQzQzOzQzQzQzQzQzQzQzQzQzQzQzQzQzQzQ', 'admin');

-- NOTE: Run this Node.js snippet to generate a proper bcrypt hash for admin:
-- const bcrypt = require('bcrypt');
-- bcrypt.hash('admin123', 10).then(hash => console.log(hash));
-- Then UPDATE users SET password='<hash>' WHERE email='admin@busms.com';

-- ============================================
-- Sample Bus Data
-- ============================================
INSERT INTO buses (bus_name, bus_number, source, destination, departure_time, arrival_time, price, seats_available, total_seats, bus_type) VALUES
('Rajdhani Express', 'BUS-001', 'Mumbai', 'Pune', '06:00:00', '09:30:00', 350.00, 40, 40, 'AC'),
('Shivneri Deluxe', 'BUS-002', 'Pune', 'Mumbai', '07:30:00', '11:00:00', 350.00, 35, 40, 'AC'),
('Deccan Queen', 'BUS-003', 'Mumbai', 'Nashik', '08:00:00', '13:00:00', 450.00, 30, 40, 'Sleeper'),
('City Cruiser', 'BUS-004', 'Nashik', 'Aurangabad', '09:00:00', '14:00:00', 300.00, 38, 40, 'Non-AC'),
('Highway King', 'BUS-005', 'Mumbai', 'Goa', '22:00:00', '10:00:00', 800.00, 25, 40, 'Sleeper'),
('Coastal Express', 'BUS-006', 'Goa', 'Mumbai', '20:00:00', '08:00:00', 800.00, 20, 40, 'Sleeper'),
('Metro Connect', 'BUS-007', 'Pune', 'Aurangabad', '10:00:00', '15:30:00', 400.00, 32, 40, 'Semi-Sleeper'),
('Golden Chariot', 'BUS-008', 'Mumbai', 'Kolhapur', '18:00:00', '06:00:00', 650.00, 28, 40, 'AC');