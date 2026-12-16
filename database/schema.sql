PRAGMA foreign_keys = ON;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    bio TEXT DEFAULT '',
    time_credits REAL NOT NULL DEFAULT 3.00,
    locked_credits REAL NOT NULL DEFAULT 0.00,
    avg_rating REAL NOT NULL DEFAULT 0.00,
    total_reviews INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. Skills Table (includes optional mentor available_at date & time)
CREATE TABLE IF NOT EXISTS skills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('Programming', 'Design', 'Languages', 'Music', 'Academics', 'Other')) DEFAULT 'Other',
    description TEXT NOT NULL,
    hourly_rate_credits REAL NOT NULL DEFAULT 1.00,
    skill_level TEXT NOT NULL CHECK (skill_level IN ('Beginner', 'Intermediate', 'Advanced')) DEFAULT 'Intermediate',
    mode TEXT NOT NULL CHECK (mode IN ('Online', 'In-Person', 'Both')) DEFAULT 'Online',
    available_at TEXT DEFAULT NULL,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 3. Bookings Table (Escrow Workflow)
CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    skill_id INTEGER NOT NULL,
    learner_id INTEGER NOT NULL,
    mentor_id INTEGER NOT NULL,
    scheduled_at TEXT NOT NULL,
    duration_hours REAL NOT NULL DEFAULT 1.00,
    total_credits REAL NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('PENDING', 'ACCEPTED', 'COMPLETED', 'CANCELLED', 'REJECTED')) DEFAULT 'PENDING',
    notes TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE,
    FOREIGN KEY (learner_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (mentor_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 4. Credit Ledger Table (Audit Trail)
CREATE TABLE IF NOT EXISTS credit_ledger (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    booking_id INTEGER NULL,
    amount REAL NOT NULL,
    transaction_type TEXT NOT NULL CHECK (transaction_type IN ('SIGNUP_BONUS', 'ESCROW_HOLD', 'EARNED', 'ESCROW_REFUND')),
    description TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE SET NULL
);

-- 5. Reviews Table
CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_id INTEGER NOT NULL UNIQUE,
    reviewer_id INTEGER NOT NULL,
    reviewee_id INTEGER NOT NULL,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewer_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewee_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Sample Seed Data
INSERT OR IGNORE INTO users (id, full_name, email, password_hash, bio, time_credits, avg_rating, total_reviews) VALUES
(1, 'Ayesha Khan', 'ayesha@skillbarter.local', '$2a$10$abcdefghijklmnopqrstuvABCDEFGHIJKLMNOPQRSTUVWXYZ01234', 'Full-stack developer & UI enthusiast. Happy to trade Node/SQL help for Figma or Spoken Arabic.', 4.50, 4.90, 2),
(2, 'Hamza Tariq', 'hamza@skillbarter.local', '$2a$10$abcdefghijklmnopqrstuvABCDEFGHIJKLMNOPQRSTUVWXYZ01234', 'Product designer specializing in Figma design systems and modern responsive layouts.', 3.00, 4.80, 1),
(3, 'Sara Ahmed', 'sara@skillbarter.local', '$2a$10$abcdefghijklmnopqrstuvABCDEFGHIJKLMNOPQRSTUVWXYZ01234', 'CS senior & competitive programmer. Can teach Data Structures, SQL, and Python.', 5.00, 5.00, 1);

INSERT OR IGNORE INTO skills (id, user_id, title, category, description, hourly_rate_credits, skill_level, mode, available_at) VALUES
(1, 1, 'Node.js & Express MVC Architecture', 'Programming', 'Learn how to structure clean full-stack apps with Models, Views, Controllers, and SQLite transactions.', 1.00, 'Intermediate', 'Online', '2026-12-20T18:00'),
(2, 1, 'SQL Query Optimization & Joins', 'Academics', 'Master relational schema design, foreign keys, indexing, and complex JOIN queries for exams.', 1.00, 'Beginner', 'Both', '2026-12-21T16:00'),
(3, 2, 'Figma UI/UX Crash Course', 'Design', 'Design modern responsive web interfaces, reusable components, and interactive prototypes from scratch.', 1.50, 'Beginner', 'Online', '2026-12-22T19:30'),
(4, 3, 'Python Data Structures & Algorithms', 'Programming', 'Ace your coding midterms and interviews with clear visual walkthroughs of trees, graphs, and DP.', 1.00, 'Advanced', 'Online', '2026-12-23T17:00'),
(5, 2, 'Acoustic Guitar Basics', 'Music', 'Learn chords, strumming patterns, and your first 3 songs in an hour-long interactive session.', 1.00, 'Beginner', 'In-Person', '2026-12-24T15:00'),
(6, 3, 'Spoken English & Presentation Skills', 'Languages', 'Practice confident technical presentations, viva answers, and fluent everyday conversation.', 0.50, 'Beginner', 'Online', '2026-12-25T20:00');
