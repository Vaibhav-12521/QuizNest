DROP DATABASE IF EXISTS deptlib;
CREATE DATABASE deptlib CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE deptlib;

CREATE TABLE users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(60) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    roll_no VARCHAR(20) NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin', 'student') NOT NULL DEFAULT 'student',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE categories (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(60) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE books (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    isbn VARCHAR(13) NOT NULL UNIQUE,
    title VARCHAR(150) NOT NULL,
    author VARCHAR(120) NOT NULL,
    category_id INT UNSIGNED NOT NULL,
    published_year SMALLINT UNSIGNED NULL,
    total_copies TINYINT UNSIGNED NOT NULL DEFAULT 1,
    available_copies TINYINT UNSIGNED NOT NULL DEFAULT 1,
    cover_file VARCHAR(64) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_books_category FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE RESTRICT,
    CONSTRAINT chk_copies CHECK (available_copies <= total_copies)
) ENGINE=InnoDB;

CREATE TABLE loans (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    book_id INT UNSIGNED NOT NULL,
    user_id INT UNSIGNED NOT NULL,
    issued_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    due_date DATE NOT NULL,
    returned_at DATETIME NULL,
    fine DECIMAL(7,2) NOT NULL DEFAULT 0.00,
    CONSTRAINT fk_loans_book FOREIGN KEY (book_id) REFERENCES books (id) ON DELETE CASCADE,
    CONSTRAINT fk_loans_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    INDEX idx_loans_open (user_id, returned_at)
) ENGINE=InnoDB;

INSERT INTO users (name, email, roll_no, password_hash, role) VALUES
('Library Admin', 'admin@deptlib.local', NULL, '$2y$10$i5UTqZwo8Ls5W.spFh2pRuNkAVmxUlhD6NbPIjA9lAtD65BxEACEO', 'admin'),
('Ravi Kumar', 'ravi@deptlib.local', 'MCA25001', '$2y$10$30fzyft/kS2hp5/0.n5Af.la23XMDkNk2Vjd8NQctNwZ/tKVfbBdm', 'student'),
('Priya Sharma', 'priya@deptlib.local', 'MCA25002', '$2y$10$30fzyft/kS2hp5/0.n5Af.la23XMDkNk2Vjd8NQctNwZ/tKVfbBdm', 'student');

INSERT INTO categories (name) VALUES
('Programming'), ('Databases'), ('Networking'), ('Web Development'), ('Operating Systems'), ('Mathematics');

INSERT INTO books (isbn, title, author, category_id, published_year, total_copies, available_copies) VALUES
('9780262033848', 'Introduction to Algorithms', 'Cormen, Leiserson, Rivest, Stein', 1, 2009, 3, 2),
('9780132350884', 'Clean Code', 'Robert C. Martin', 1, 2008, 2, 2),
('9780596009205', 'Head First Java', 'Kathy Sierra, Bert Bates', 1, 2005, 2, 1),
('9780073523323', 'Database System Concepts', 'Silberschatz, Korth, Sudarshan', 2, 2010, 4, 3),
('9780132126953', 'Computer Networks', 'Andrew S. Tanenbaum', 3, 2010, 2, 2),
('9780321833891', 'PHP and MySQL Web Development', 'Luke Welling, Laura Thomson', 4, 2016, 3, 3),
('9781118008188', 'HTML and CSS: Design and Build Websites', 'Jon Duckett', 4, 2011, 2, 2),
('9780596517748', 'JavaScript: The Good Parts', 'Douglas Crockford', 4, 2008, 1, 1),
('9781118063330', 'Operating System Concepts', 'Silberschatz, Galvin, Gagne', 5, 2012, 3, 3),
('9780073383095', 'Discrete Mathematics and Its Applications', 'Kenneth H. Rosen', 6, 2011, 2, 2);

INSERT INTO loans (book_id, user_id, issued_at, due_date, returned_at, fine) VALUES
(1, 2, NOW() - INTERVAL 5 DAY, CURDATE() + INTERVAL 9 DAY, NULL, 0.00),
(3, 2, NOW() - INTERVAL 20 DAY, CURDATE() - INTERVAL 6 DAY, NULL, 0.00),
(4, 3, NOW() - INTERVAL 3 DAY, CURDATE() + INTERVAL 11 DAY, NULL, 0.00),
(5, 3, NOW() - INTERVAL 30 DAY, CURDATE() - INTERVAL 16 DAY, NOW() - INTERVAL 12 DAY, 8.00);
