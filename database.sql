-- =====================================================================
-- BikeZone - Bike Sales & Spare Parts Management System
-- Database Schema (MySQL 8+)
-- =====================================================================

CREATE DATABASE IF NOT EXISTS bikezone CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE bikezone;

-- ---------------------------------------------------------------------
-- ADMINS
-- ---------------------------------------------------------------------
CREATE TABLE admins (
    admin_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('super_admin','manager','support') DEFAULT 'manager',
    is_active BOOLEAN DEFAULT TRUE,
    last_login DATETIME NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------------------
-- USERS
-- ---------------------------------------------------------------------
CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    phone VARCHAR(20),
    password_hash VARCHAR(255) NOT NULL,
    profile_image VARCHAR(255) DEFAULT NULL,
    address VARCHAR(255),
    city VARCHAR(100),
    state VARCHAR(100),
    pincode VARCHAR(10),
    reset_token VARCHAR(255) NULL,
    reset_token_expiry DATETIME NULL,
    is_verified BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------------------
-- BIKE BRANDS
-- ---------------------------------------------------------------------
CREATE TABLE bike_brands (
    brand_id INT AUTO_INCREMENT PRIMARY KEY,
    brand_name VARCHAR(100) NOT NULL UNIQUE,
    brand_logo VARCHAR(255),
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------------------
-- BIKE CATEGORIES (Sports, Cruiser, Electric, Scooter, Premium ...)
-- ---------------------------------------------------------------------
CREATE TABLE bike_categories (
    category_id INT AUTO_INCREMENT PRIMARY KEY,
    category_name VARCHAR(100) NOT NULL UNIQUE,
    category_slug VARCHAR(100) NOT NULL UNIQUE,
    icon_class VARCHAR(100),
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE
);

-- ---------------------------------------------------------------------
-- BIKES
-- ---------------------------------------------------------------------
CREATE TABLE bikes (
    bike_id INT AUTO_INCREMENT PRIMARY KEY,
    bike_name VARCHAR(150) NOT NULL,
    brand_id INT NOT NULL,
    category_id INT NOT NULL,
    model_year YEAR NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    offer_price DECIMAL(10,2) DEFAULT NULL,
    engine_capacity_cc INT NOT NULL,
    mileage_kmpl DECIMAL(5,2),
    fuel_type ENUM('Petrol','Electric','Hybrid') DEFAULT 'Petrol',
    transmission ENUM('Manual','Automatic','CVT') DEFAULT 'Manual',
    top_speed_kmph INT,
    abs_available BOOLEAN DEFAULT FALSE,
    brake_type VARCHAR(50),
    weight_kg DECIMAL(6,2),
    fuel_tank_capacity_l DECIMAL(4,1),
    seat_height_mm INT,
    available_colors VARCHAR(255),
    warranty VARCHAR(100),
    short_description VARCHAR(500),
    full_description TEXT,
    features TEXT,
    thumbnail_image VARCHAR(255),
    stock_status ENUM('In Stock','Out of Stock','Coming Soon') DEFAULT 'In Stock',
    stock_quantity INT DEFAULT 0,
    is_featured BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    avg_rating DECIMAL(2,1) DEFAULT 0.0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (brand_id) REFERENCES bike_brands(brand_id) ON DELETE RESTRICT,
    FOREIGN KEY (category_id) REFERENCES bike_categories(category_id) ON DELETE RESTRICT,
    INDEX idx_brand (brand_id),
    INDEX idx_category (category_id),
    INDEX idx_price (price),
    INDEX idx_fuel (fuel_type)
);

-- ---------------------------------------------------------------------
-- BIKE IMAGES (multiple images per bike)
-- ---------------------------------------------------------------------
CREATE TABLE bike_images (
    image_id INT AUTO_INCREMENT PRIMARY KEY,
    bike_id INT NOT NULL,
    image_path VARCHAR(255) NOT NULL,
    is_primary BOOLEAN DEFAULT FALSE,
    display_order INT DEFAULT 0,
    FOREIGN KEY (bike_id) REFERENCES bikes(bike_id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------
-- SPARE PART CATEGORIES
-- ---------------------------------------------------------------------
CREATE TABLE spare_part_categories (
    part_category_id INT AUTO_INCREMENT PRIMARY KEY,
    category_name VARCHAR(100) NOT NULL UNIQUE,
    icon_class VARCHAR(100),
    is_active BOOLEAN DEFAULT TRUE
);

-- ---------------------------------------------------------------------
-- SPARE PARTS
-- ---------------------------------------------------------------------
CREATE TABLE spare_parts (
    part_id INT AUTO_INCREMENT PRIMARY KEY,
    part_name VARCHAR(150) NOT NULL,
    part_category_id INT NOT NULL,
    brand VARCHAR(100),
    compatible_models VARCHAR(500),
    price DECIMAL(10,2) NOT NULL,
    discount_percent DECIMAL(4,1) DEFAULT 0.0,
    stock_quantity INT DEFAULT 0,
    thumbnail_image VARCHAR(255),
    description TEXT,
    warranty VARCHAR(100),
    avg_rating DECIMAL(2,1) DEFAULT 0.0,
    is_featured BOOLEAN DEFAULT FALSE,
    is_bestseller BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (part_category_id) REFERENCES spare_part_categories(part_category_id) ON DELETE RESTRICT
);

-- ---------------------------------------------------------------------
-- ACCESSORIES (helmets, gloves, riding gear, etc.)
-- ---------------------------------------------------------------------
CREATE TABLE accessories (
    accessory_id INT AUTO_INCREMENT PRIMARY KEY,
    accessory_name VARCHAR(150) NOT NULL,
    category VARCHAR(100),
    price DECIMAL(10,2) NOT NULL,
    discount_percent DECIMAL(4,1) DEFAULT 0.0,
    stock_quantity INT DEFAULT 0,
    thumbnail_image VARCHAR(255),
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------------------
-- CART (holds bikes, spare parts, or accessories)
-- ---------------------------------------------------------------------
CREATE TABLE cart (
    cart_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    item_type ENUM('bike','spare_part','accessory') NOT NULL,
    item_id INT NOT NULL,
    quantity INT DEFAULT 1,
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------
-- WISHLIST
-- ---------------------------------------------------------------------
CREATE TABLE wishlist (
    wishlist_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    item_type ENUM('bike','spare_part','accessory') NOT NULL,
    item_id INT NOT NULL,
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    UNIQUE KEY unique_wishlist_item (user_id, item_type, item_id)
);

-- ---------------------------------------------------------------------
-- ORDERS
-- ---------------------------------------------------------------------
CREATE TABLE orders (
    order_id INT AUTO_INCREMENT PRIMARY KEY,
    order_number VARCHAR(30) NOT NULL UNIQUE,
    user_id INT NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    discount_amount DECIMAL(10,2) DEFAULT 0.00,
    tax_amount DECIMAL(10,2) DEFAULT 0.00,
    shipping_amount DECIMAL(10,2) DEFAULT 0.00,
    grand_total DECIMAL(10,2) NOT NULL,
    coupon_code VARCHAR(50) NULL,
    shipping_address VARCHAR(255) NOT NULL,
    shipping_city VARCHAR(100) NOT NULL,
    shipping_state VARCHAR(100) NOT NULL,
    shipping_pincode VARCHAR(10) NOT NULL,
    order_status ENUM('Pending','Confirmed','Processing','Shipped','Out for Delivery','Delivered','Cancelled','Returned') DEFAULT 'Pending',
    payment_status ENUM('Pending','Paid','Failed','Refunded') DEFAULT 'Pending',
    ordered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE RESTRICT
);

-- ---------------------------------------------------------------------
-- ORDER ITEMS
-- ---------------------------------------------------------------------
CREATE TABLE order_items (
    order_item_id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    item_type ENUM('bike','spare_part','accessory') NOT NULL,
    item_id INT NOT NULL,
    item_name VARCHAR(150) NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    quantity INT NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------
-- PAYMENTS
-- ---------------------------------------------------------------------
CREATE TABLE payments (
    payment_id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    payment_method ENUM('Credit Card','Debit Card','UPI','Net Banking','COD','Wallet') NOT NULL,
    transaction_id VARCHAR(100),
    amount DECIMAL(10,2) NOT NULL,
    status ENUM('Pending','Success','Failed','Refunded') DEFAULT 'Pending',
    paid_at DATETIME NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------
-- REVIEWS (bikes, spare parts, accessories)
-- ---------------------------------------------------------------------
CREATE TABLE reviews (
    review_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    item_type ENUM('bike','spare_part','accessory') NOT NULL,
    item_id INT NOT NULL,
    rating TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    review_title VARCHAR(150),
    review_text TEXT,
    is_approved BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------
-- COUPONS
-- ---------------------------------------------------------------------
CREATE TABLE coupons (
    coupon_id INT AUTO_INCREMENT PRIMARY KEY,
    coupon_code VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(255),
    discount_type ENUM('Percentage','Flat') NOT NULL,
    discount_value DECIMAL(10,2) NOT NULL,
    min_order_amount DECIMAL(10,2) DEFAULT 0.00,
    max_discount_amount DECIMAL(10,2) NULL,
    usage_limit INT DEFAULT NULL,
    used_count INT DEFAULT 0,
    valid_from DATE,
    valid_until DATE,
    is_active BOOLEAN DEFAULT TRUE
);

-- ---------------------------------------------------------------------
-- NOTIFICATIONS
-- ---------------------------------------------------------------------
CREATE TABLE notifications (
    notification_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    title VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    type ENUM('order','offer','system','review') DEFAULT 'system',
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------
-- CONTACT MESSAGES
-- ---------------------------------------------------------------------
CREATE TABLE contact_messages (
    message_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL,
    phone VARCHAR(20),
    subject VARCHAR(200),
    message TEXT NOT NULL,
    is_resolved BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================================
-- SAMPLE SEED DATA
-- =====================================================================

INSERT INTO bike_brands (brand_name, brand_logo, description) VALUES
('Royal Enfield', 'brands/royal-enfield.png', 'Iconic cruiser and retro motorcycles.'),
('Bajaj', 'brands/bajaj.png', 'Performance and commuter motorcycles.'),
('TVS', 'brands/tvs.png', 'Reliable commuter and sports bikes.'),
('Yamaha', 'brands/yamaha.png', 'Japanese engineering, sporty design.'),
('KTM', 'brands/ktm.png', 'Ready to race performance motorcycles.'),
('Honda', 'brands/honda.png', 'Trusted commuter and premium scooters.'),
('Ather', 'brands/ather.png', 'Smart electric scooters.'),
('Ola Electric', 'brands/ola.png', 'Electric mobility for the future.');

INSERT INTO bike_categories (category_name, category_slug, icon_class) VALUES
('Sports', 'sports', 'fa-solid fa-gauge-high'),
('Cruiser', 'cruiser', 'fa-solid fa-road'),
('Electric', 'electric', 'fa-solid fa-bolt'),
('Scooter', 'scooter', 'fa-solid fa-motorcycle'),
('Premium', 'premium', 'fa-solid fa-crown'),
('Commuter', 'commuter', 'fa-solid fa-city');

INSERT INTO spare_part_categories (category_name, icon_class) VALUES
('Engine Parts', 'fa-solid fa-gears'),
('Brake System', 'fa-solid fa-hand'),
('Electrical', 'fa-solid fa-bolt'),
('Body Parts', 'fa-solid fa-shapes'),
('Suspension', 'fa-solid fa-arrows-up-down'),
('Tyres & Wheels', 'fa-solid fa-circle-dot');

INSERT INTO bikes
(bike_name, brand_id, category_id, model_year, price, offer_price, engine_capacity_cc, mileage_kmpl, fuel_type, transmission, top_speed_kmph, abs_available, brake_type, weight_kg, fuel_tank_capacity_l, seat_height_mm, available_colors, warranty, short_description, thumbnail_image, stock_status, stock_quantity, is_featured)
VALUES
('Classic 350', 1, 2, 2026, 215000.00, 199000.00, 349, 36.5, 'Petrol', 'Manual', 114, TRUE, 'Disc/Disc', 195.00, 13.0, 805, 'Stealth Black, Gunmetal Grey, Chrome Red', '2 Years / Unlimited km', 'Timeless retro design with modern reliability.', 'bikes/classic350.jpg', 'In Stock', 24, TRUE),
('Duke 390', 5, 1, 2026, 320000.00, 305000.00, 373, 25.0, 'Petrol', 'Manual', 167, TRUE, 'Disc/Disc', 172.00, 13.4, 820, 'Atlas Orange, Phantom Grey', '2 Years', 'The compact powerhouse built for corners.', 'bikes/duke390.jpg', 'In Stock', 12, TRUE),
('Apache RTR 310', 3, 1, 2026, 275000.00, NULL, 312, 28.0, 'Petrol', 'Manual', 150, TRUE, 'Disc/Disc', 168.00, 11.0, 810, 'Racing Red, Fury Yellow', '3 Years', 'Track-bred sports performance for the street.', 'bikes/apache310.jpg', 'In Stock', 18, TRUE),
('Ather 450X', 7, 3, 2026, 155000.00, 145000.00, 0, 0.00, 'Electric', 'Automatic', 90, TRUE, 'Disc/Drum', 108.00, 0.0, 765, 'Space Grey, Mint Green', '3 Years Battery Warranty', 'Smart electric scooter with fast charging.', 'bikes/ather450x.jpg', 'In Stock', 30, TRUE),
('Activa 6G', 6, 4, 2026, 89000.00, NULL, 109, 47.0, 'Petrol', 'Automatic', 83, FALSE, 'Drum/Drum', 107.00, 5.3, 765, 'Pearl White, Matte Grey', '2 Years', 'India\'s most trusted everyday scooter.', 'bikes/activa6g.jpg', 'In Stock', 40, FALSE),
('Meteor 350', 1, 2, 2026, 232000.00, 219000.00, 349, 35.0, 'Petrol', 'Manual', 122, TRUE, 'Disc/Disc', 191.00, 15.0, 765, 'Fireball Red, Stellar Blue', '2 Years', 'Effortless cruiser comfort for long rides.', 'bikes/meteor350.jpg', 'In Stock', 15, FALSE),
('Ola S1 Pro', 8, 3, 2026, 140000.00, 129000.00, 0, 0.00, 'Electric', 'Automatic', 116, TRUE, 'Disc/Disc', 120.00, 0.0, 792, 'Jet Black, Porcelain White', '3 Years Battery Warranty', 'India\'s fastest-selling electric scooter.', 'bikes/olas1pro.jpg', 'In Stock', 22, TRUE),
('MT-15 V2', 4, 1, 2026, 175000.00, NULL, 155, 45.0, 'Petrol', 'Manual', 131, TRUE, 'Disc/Disc', 142.00, 10.0, 810, 'Metallic Black, Ice Fluo', '2 Years', 'Dark side of Japan, street naked styling.', 'bikes/mt15.jpg', 'In Stock', 20, FALSE);

INSERT INTO spare_parts (part_name, part_category_id, brand, compatible_models, price, discount_percent, stock_quantity, thumbnail_image, description, warranty, avg_rating, is_featured, is_bestseller) VALUES
('Front Disc Brake Pad Set', 2, 'Bybre', 'Duke 390, Apache RTR 310, MT-15 V2', 1450.00, 10.0, 120, 'parts/brake-pad.jpg', 'High-grip sintered brake pads for superior stopping power.', '6 Months', 4.5, TRUE, TRUE),
('Air Filter Element', 1, 'K&N', 'Classic 350, Meteor 350', 850.00, 0.0, 90, 'parts/air-filter.jpg', 'Washable and reusable high-flow air filter.', '1 Year', 4.3, FALSE, TRUE),
('LED Headlight Assembly', 3, 'Osram', 'Ather 450X, Ola S1 Pro', 3200.00, 15.0, 45, 'parts/led-headlight.jpg', 'Bright, energy-efficient LED headlight unit.', '1 Year', 4.6, TRUE, FALSE),
('Rear Shock Absorber', 5, 'Gabriel', 'Duke 390, MT-15 V2', 4500.00, 5.0, 35, 'parts/shock-absorber.jpg', 'Gas-charged shock absorber for a smooth ride.', '1 Year', 4.4, FALSE, TRUE),
('Alloy Wheel Set', 6, 'Excel', 'Apache RTR 310, Classic 350', 12500.00, 8.0, 20, 'parts/alloy-wheel.jpg', 'Lightweight forged alloy wheels for better handling.', '2 Years', 4.7, TRUE, FALSE);

INSERT INTO accessories (accessory_name, category, price, discount_percent, stock_quantity, thumbnail_image, description) VALUES
('Full Face Helmet - Matte Black', 'Helmets', 3500.00, 10.0, 60, 'accessories/helmet-black.jpg', 'DOT certified full-face helmet with anti-fog visor.'),
('Riding Gloves - Carbon Knuckle', 'Gloves', 1200.00, 0.0, 80, 'accessories/gloves.jpg', 'Impact-resistant riding gloves with touchscreen tips.'),
('Saddle Bags Set', 'Luggage', 4200.00, 12.0, 25, 'accessories/saddle-bags.jpg', 'Waterproof saddle bags for touring.'),
('Bike Cover - All Weather', 'Protection', 950.00, 0.0, 100, 'accessories/bike-cover.jpg', 'UV and waterproof premium bike cover.');

INSERT INTO coupons (coupon_code, description, discount_type, discount_value, min_order_amount, max_discount_amount, usage_limit, valid_from, valid_until) VALUES
('RIDE10', 'Flat 10% off on all spare parts', 'Percentage', 10.00, 1000.00, 2000.00, 500, '2026-01-01', '2026-12-31'),
('WELCOME500', 'Flat ₹500 off on your first order', 'Flat', 500.00, 3000.00, NULL, 1000, '2026-01-01', '2026-12-31');

INSERT INTO admins (full_name, email, password_hash, role) VALUES
('Site Administrator', 'admin@bikezone.com', '$2b$10$replace_with_real_bcrypt_hash', 'super_admin');
