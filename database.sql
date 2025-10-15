-- Quiz App Database Schema
-- Run this script in pgAdmin or psql to create the database structure

-- Create Database (run this first if database doesn't exist)
-- CREATE DATABASE quizapp;

-- Connect to quizapp database before running the rest

-- Users Table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Quizzes Table
CREATE TABLE IF NOT EXISTS quizzes (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    difficulty VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Questions Table
CREATE TABLE IF NOT EXISTS questions (
    id SERIAL PRIMARY KEY,
    quiz_id INTEGER REFERENCES quizzes(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    correct_answer TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Answers Table (multiple choice options)
CREATE TABLE IF NOT EXISTS answers (
    id SERIAL PRIMARY KEY,
    question_id INTEGER REFERENCES questions(id) ON DELETE CASCADE,
    answer_text TEXT NOT NULL,
    is_correct BOOLEAN DEFAULT FALSE
);

-- User Quiz Results Table
CREATE TABLE IF NOT EXISTS quiz_results (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    quiz_id INTEGER REFERENCES quizzes(id) ON DELETE CASCADE,
    score INTEGER NOT NULL,
    total_questions INTEGER NOT NULL,
    completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_quizzes_category ON quizzes(category);
CREATE INDEX IF NOT EXISTS idx_questions_quiz_id ON questions(quiz_id);
CREATE INDEX IF NOT EXISTS idx_answers_question_id ON answers(question_id);
CREATE INDEX IF NOT EXISTS idx_quiz_results_user_id ON quiz_results(user_id);

-- Insert Sample Data
INSERT INTO quizzes (title, category, difficulty) VALUES
('Science Basics', 'Science', 'Easy'),
('World History', 'History', 'Medium'),
('Geography Quiz', 'Geography', 'Easy'),
('Advanced Math', 'Mathematics', 'Hard');

-- Science Quiz Questions
INSERT INTO questions (quiz_id, question_text, correct_answer) VALUES
(1, 'What is the chemical symbol for water?', 'H2O'),
(1, 'What planet is known as the Red Planet?', 'Mars'),
(1, 'What is the speed of light?', '300,000 km/s');

-- Science Quiz Answers
INSERT INTO answers (question_id, answer_text, is_correct) VALUES
(1, 'H2O', TRUE),
(1, 'CO2', FALSE),
(1, 'O2', FALSE),
(1, 'N2', FALSE),
(2, 'Venus', FALSE),
(2, 'Mars', TRUE),
(2, 'Jupiter', FALSE),
(2, 'Saturn', FALSE),
(3, '300,000 km/s', TRUE),
(3, '150,000 km/s', FALSE),
(3, '450,000 km/s', FALSE),
(3, '200,000 km/s', FALSE);

-- History Quiz Questions
INSERT INTO questions (quiz_id, question_text, correct_answer) VALUES
(2, 'When did World War II end?', '1945'),
(2, 'Who was the first President of the United States?', 'George Washington'),
(2, 'In which year did the Berlin Wall fall?', '1989');

-- History Quiz Answers
INSERT INTO answers (question_id, answer_text, is_correct) VALUES
(4, '1945', TRUE),
(4, '1944', FALSE),
(4, '1946', FALSE),
(4, '1943', FALSE),
(5, 'George Washington', TRUE),
(5, 'Thomas Jefferson', FALSE),
(5, 'Benjamin Franklin', FALSE),
(5, 'John Adams', FALSE),
(6, '1989', TRUE),
(6, '1987', FALSE),
(6, '1991', FALSE),
(6, '1985', FALSE);

-- Geography Quiz Questions
INSERT INTO questions (quiz_id, question_text, correct_answer) VALUES
(3, 'What is the capital of France?', 'Paris'),
(3, 'Which is the largest ocean?', 'Pacific Ocean'),
(3, 'How many continents are there?', '7');

-- Geography Quiz Answers
INSERT INTO answers (question_id, answer_text, is_correct) VALUES
(7, 'Paris', TRUE),
(7, 'London', FALSE),
(7, 'Berlin', FALSE),
(7, 'Madrid', FALSE),
(8, 'Atlantic Ocean', FALSE),
(8, 'Pacific Ocean', TRUE),
(8, 'Indian Ocean', FALSE),
(8, 'Arctic Ocean', FALSE),
(9, '5', FALSE),
(9, '6', FALSE),
(9, '7', TRUE),
(9, '8', FALSE);

-- Math Quiz Questions
INSERT INTO questions (quiz_id, question_text, correct_answer) VALUES
(4, 'What is the value of Pi (π) to 2 decimal places?', '3.14'),
(4, 'What is the square root of 144?', '12'),
(4, 'What is 15% of 200?', '30');

-- Math Quiz Answers
INSERT INTO answers (question_id, answer_text, is_correct) VALUES
(10, '3.14', TRUE),
(10, '3.41', FALSE),
(10, '3.12', FALSE),
(10, '2.14', FALSE),
(11, '10', FALSE),
(11, '11', FALSE),
(11, '12', TRUE),
(11, '13', FALSE),
(12, '25', FALSE),
(12, '30', TRUE),
(12, '35', FALSE),
(12, '40', FALSE);

-- View to get quiz details with question count
CREATE OR REPLACE VIEW quiz_overview AS
SELECT 
    q.id,
    q.title,
    q.category,
    q.difficulty,
    COUNT(qs.id) as question_count,
    q.created_at
FROM quizzes q
LEFT JOIN questions qs ON q.id = qs.quiz_id
GROUP BY q.id, q.title, q.category, q.difficulty, q.created_at;

-- View to get user statistics
CREATE OR REPLACE VIEW user_statistics AS
SELECT 
    u.id,
    u.email,
    COUNT(qr.id) as quizzes_taken,
    AVG(CAST(qr.score AS FLOAT) / qr.total_questions * 100) as average_score,
    MAX(qr.completed_at) as last_quiz_date
FROM users u
LEFT JOIN quiz_results qr ON u.id = qr.user_id
GROUP BY u.id, u.email;

-- Function to get quiz with all questions and answers
CREATE OR REPLACE FUNCTION get_quiz_complete(quiz_id_param INTEGER)
RETURNS TABLE (
    quiz_id INTEGER,
    quiz_title VARCHAR,
    quiz_category VARCHAR,
    quiz_difficulty VARCHAR,
    question_id INTEGER,
    question_text TEXT,
    answer_id INTEGER,
    answer_text TEXT,
    is_correct BOOLEAN
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        q.id,
        q.title,
        q.category,
        q.difficulty,
        qs.id,
        qs.question_text,
        a.id,
        a.answer_text,
        a.is_correct
    FROM quizzes q
    JOIN questions qs ON q.id = qs.quiz_id
    JOIN answers a ON qs.id = a.question_id
    WHERE q.id = quiz_id_param
    ORDER BY qs.id, a.id;
END;
$$ LANGUAGE plpgsql;
