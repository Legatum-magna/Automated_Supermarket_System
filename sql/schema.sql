CREATE DATABASE IF NOT EXISTS supermarket_db;
USE supermarket_db;
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'cashier') NOT NULL DEFAULT 'cashier'
);
CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    barcode VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    stock_qty INT NOT NULL DEFAULT 0,
    reorder_level INT NOT NULL DEFAULT 5
);
CREATE TABLE IF NOT EXISTS sales (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cashier_id INT NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    sale_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_sales_cashier FOREIGN KEY (cashier_id) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS sale_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sale_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL,
    CONSTRAINT fk_items_sale FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
    CONSTRAINT fk_items_product FOREIGN KEY (product_id) REFERENCES products(id)
);
INSERT IGNORE INTO users (username, password, role)
VALUES ('admin', 'admin123', 'admin'),
    ('cashier1', 'cashier123', 'cashier');
INSERT IGNORE INTO products (barcode, name, price, stock_qty, reorder_level)
VALUES ('1001', 'Whole Milk 1L', 2.50, 20, 5),
    ('1002', 'White Bread Loaf', 1.80, 15, 5),
    ('1003', 'Brown Eggs (12-Pack)', 3.60, 12, 4),
    ('1004', 'Basmati Rice 2kg', 6.00, 10, 3),
    ('1005', 'Cooking Oil 1L', 4.25, 8, 3),
    ('1006', 'Granulated Sugar 1kg', 2.10, 18, 5),
    ('1007', 'Cheddar Cheese 200g', 3.40, 6, 4),
    ('1008', 'Instant Coffee 100g', 4.90, 9, 3),
    ('1009', 'Bottled Water 6-Pack', 2.75, 25, 6),
    ('1010', 'Tomato Paste 400g', 1.50, 4, 5);