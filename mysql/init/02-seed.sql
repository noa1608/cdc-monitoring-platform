USE inventory;
INSERT INTO customers (name, email) VALUES
('Alice Johnson', 'alice@example.com'),
('Bob Smith', 'bob@example.com')
ON DUPLICATE KEY UPDATE name=VALUES(name);
INSERT INTO products (name, price, stock) VALUES
('Laptop', 1299.99, 12),
('Keyboard', 79.99, 35),
('Monitor', 349.99, 8);
INSERT INTO orders (customer_id, status, total_amount) VALUES
(1, 'pending', 1379.98),
(2, 'completed', 349.99);
