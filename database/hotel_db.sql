-- ====================================================
-- Database Schema for Hotel Management System
-- College Final Year Project
-- DBMS: MySQL
-- ====================================================

CREATE DATABASE IF NOT EXISTS hotel_db;
USE hotel_db;
SET FOREIGN_KEY_CHECKS = 0;

-- 1. Admin / Staff Table
DROP TABLE IF EXISTS admin;
CREATE TABLE admin (
    admin_id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL,
    name VARCHAR(100) NOT NULL
);

-- 2. Room Table
DROP TABLE IF EXISTS room;
CREATE TABLE room (
    room_id INT AUTO_INCREMENT PRIMARY KEY,
    room_number VARCHAR(10) NOT NULL UNIQUE,
    room_type VARCHAR(50) NOT NULL,
    price DOUBLE NOT NULL,
    floor INT DEFAULT 1,
    status VARCHAR(20) NOT NULL DEFAULT 'Available',
    description VARCHAR(255)
);

-- 3. Customer Table
DROP TABLE IF EXISTS customer;
CREATE TABLE customer (
    customer_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100),
    phone VARCHAR(15) NOT NULL,
    address VARCHAR(255),
    id_proof VARCHAR(50) NOT NULL
);

-- 4. Booking Table
DROP TABLE IF EXISTS booking;
CREATE TABLE booking (
    booking_id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT NOT NULL,
    room_id INT NOT NULL,
    check_in DATE NOT NULL,
    check_out DATE NOT NULL,
    total_days INT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'Booked',
    bill_id INT,
    FOREIGN KEY (customer_id) REFERENCES customer(customer_id) ON DELETE CASCADE,
    FOREIGN KEY (room_id) REFERENCES room(room_id) ON DELETE CASCADE
);

-- 5. Bill Table
DROP TABLE IF EXISTS bill;
CREATE TABLE bill (
    bill_id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL,
    amount DOUBLE NOT NULL,
    extra_charges DOUBLE DEFAULT 0.0,
    tax DOUBLE NOT NULL,
    total_amount DOUBLE NOT NULL,
    payment_status VARCHAR(20) NOT NULL DEFAULT 'Pending',
    payment_method VARCHAR(20),
    FOREIGN KEY (booking_id) REFERENCES booking(booking_id) ON DELETE CASCADE
);


-- ====================================================
-- SEED DATA (For Testing & Demo)
-- ====================================================

-- Seed Admin & Customer Users (Passwords are in plaintext or hashed for security - Spring Boot handles either)
INSERT INTO admin (username, password, role, name) VALUES
('admin', 'admin123', 'Admin', 'Administrator'),
('customer', 'customer123', 'Customer', 'Customer User');

-- Seed Rooms
INSERT INTO room (room_number, room_type, price, floor, status, description) VALUES
('101', 'Single Room', 1200.0, 1, 'Available', 'Cozy single bed room with window'),
('102', 'Single Room', 1200.0, 1, 'Occupied', 'Cozy single bed room with pool view'),
('201', 'Double Room', 2200.0, 2, 'Available', 'Standard room with double bed and balcony'),
('202', 'Double Room', 2200.0, 2, 'Occupied', 'Standard room with double bed and garden view'),
('301', 'Deluxe Room', 3500.0, 3, 'Available', 'Luxurious deluxe room with king bed and bathtub'),
('302', 'Deluxe Room', 3500.0, 3, 'Available', 'Luxurious deluxe room with city view'),
('401', 'Suite Room', 6000.0, 4, 'Occupied', 'Grand executive suite room with personal bar'),
('402', 'Suite Room', 6000.0, 4, 'Available', 'Grand executive suite room with sea view');

-- Seed Customers
INSERT INTO customer (name, email, phone, address, id_proof) VALUES
('Rahul Sharma', 'rahul@email.com', '9876543210', '12 MG Road, Mumbai', 'AADH1234'),
('Priya Menon', 'priya@email.com', '9123456780', '45 Park Street, Chennai', 'PAN5678'),
('Arjun Verma', 'arjun@email.com', '9988776655', '78 Brigade Road, Bengaluru', 'AADH4321'),
('Sneha Pillai', 'sneha@email.com', '9001122334', '22 Anna Salai, Chennai', 'DL1234'),
('Vikram Nair', 'vikram@email.com', '9555444333', '7 Connaught Place, Delhi', 'AADH8765');

-- Seed Bookings
INSERT INTO booking (booking_id, customer_id, room_id, check_in, check_out, total_days, status, bill_id) VALUES
(1001, 1, 2, '2025-01-15', '2025-01-18', 3, 'Checked-Out', 1),
(1002, 2, 4, '2026-06-28', '2026-07-02', 4, 'Checked-In', 2),
(1003, 3, 7, '2026-06-25', '2026-07-01', 6, 'Checked-In', 3),
(1004, 4, 1, '2026-06-29', '2026-07-01', 2, 'Booked', 4),
(1005, 5, 3, '2026-06-20', '2026-06-25', 5, 'Checked-Out', 5);

-- Seed Bills
INSERT INTO bill (bill_id, booking_id, amount, extra_charges, tax, total_amount, payment_status, payment_method) VALUES
(1, 1001, 3600.0, 0.0, 648.0, 4248.0, 'Paid', 'Cash'),
(2, 1002, 8800.0, 500.0, 1674.0, 10974.0, 'Pending', NULL),
(3, 1003, 36000.0, 1000.0, 6660.0, 43660.0, 'Partial', 'Card'),
(4, 1004, 2400.0, 0.0, 432.0, 2832.0, 'Pending', NULL),
(5, 1005, 11000.0, 200.0, 2016.0, 13216.0, 'Paid', 'UPI');

SET FOREIGN_KEY_CHECKS = 1;
