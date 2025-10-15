const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./db');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3100;

// Middleware
app.use(cors());
app.use(express.json());

// JWT Auth Middleware
const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

// ============ AUTH ROUTES ============

// Register
app.post('/auth/register', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    // Check if user exists
    const existingUser = await db.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const result = await db.query(
      'INSERT INTO users (email, password) VALUES ($1, $2) RETURNING id, email',
      [email, hashedPassword]
    );

    const user = result.rows[0];
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, {
      expiresIn: '7d',
    });

    res.status(201).json({
      message: 'User created successfully',
      token,
      user: { id: user.id, email: user.email },
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Login
app.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    // Find user
    const result = await db.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = result.rows[0];

    // Check password
    const isValidPassword = await bcrypt.compare(password, user.password);

    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, {
      expiresIn: '7d',
    });

    res.json({
      message: 'Login successful',
      token,
      user: { id: user.id, email: user.email },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ============ QUIZ ROUTES ============

// Get all quizzes with their questions and answers
app.get('/quizzes', authMiddleware, async (req, res) => {
  try {
    const quizzesResult = await db.query(`
      SELECT q.*, 
             COUNT(DISTINCT qs.id) as question_count
      FROM quizzes q
      LEFT JOIN questions qs ON q.id = qs.quiz_id
      GROUP BY q.id
      ORDER BY q.id
    `);

    const quizzes = [];

    for (const quiz of quizzesResult.rows) {
      // Get questions for this quiz
      const questionsResult = await db.query(
        'SELECT * FROM questions WHERE quiz_id = $1 ORDER BY id',
        [quiz.id]
      );

      const questions = [];

      for (const question of questionsResult.rows) {
        // Get answers for this question
        const answersResult = await db.query(
          'SELECT answer_text, is_correct FROM answers WHERE question_id = $1 ORDER BY id',
          [question.id]
        );

        questions.push({
          question: question.question_text,
          answers: answersResult.rows.map(a => a.answer_text),
          correct: answersResult.rows.find(a => a.is_correct).answer_text,
        });
      }

      quizzes.push({
        id: quiz.id,
        title: quiz.title,
        category: quiz.category,
        difficulty: quiz.difficulty,
        questions: questions,
      });
    }

    res.json({ quizzes });
  } catch (error) {
    console.error('Get quizzes error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get single quiz
app.get('/quizzes/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    const quizResult = await db.query(
      'SELECT * FROM quizzes WHERE id = $1',
      [id]
    );

    if (quizResult.rows.length === 0) {
      return res.status(404).json({ error: 'Quiz not found' });
    }

    const quiz = quizResult.rows[0];

    // Get questions
    const questionsResult = await db.query(
      'SELECT * FROM questions WHERE quiz_id = $1 ORDER BY id',
      [id]
    );

    const questions = [];

    for (const question of questionsResult.rows) {
      const answersResult = await db.query(
        'SELECT answer_text, is_correct FROM answers WHERE question_id = $1 ORDER BY id',
        [question.id]
      );

      questions.push({
        question: question.question_text,
        answers: answersResult.rows.map(a => a.answer_text),
        correct: answersResult.rows.find(a => a.is_correct).answer_text,
      });
    }

    res.json({
      id: quiz.id,
      title: quiz.title,
      category: quiz.category,
      difficulty: quiz.difficulty,
      questions: questions,
    });
  } catch (error) {
    console.error('Get quiz error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Save quiz result
app.post('/quiz-results', authMiddleware, async (req, res) => {
  try {
    const { quiz_id, score, total_questions } = req.body;

    const result = await db.query(
      'INSERT INTO quiz_results (user_id, quiz_id, score, total_questions) VALUES ($1, $2, $3, $4) RETURNING *',
      [req.userId, quiz_id, score, total_questions]
    );

    res.json({
      message: 'Result saved',
      result: result.rows[0],
    });
  } catch (error) {
    console.error('Save result error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get user's quiz history
app.get('/my-results', authMiddleware, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT qr.*, q.title, q.category 
       FROM quiz_results qr 
       JOIN quizzes q ON qr.quiz_id = q.id 
       WHERE qr.user_id = $1 
       ORDER BY qr.completed_at DESC`,
      [req.userId]
    );

    res.json({ results: result.rows });
  } catch (error) {
    console.error('Get results error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get user statistics
app.get('/my-stats', authMiddleware, async (req, res) => {
  try {
    const result = await db.query(
      'SELECT * FROM user_statistics WHERE id = $1',
      [req.userId]
    );

    res.json({ stats: result.rows[0] || {} });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ============ ADMIN ROUTES (Add new quiz) ============

app.post('/quizzes', authMiddleware, async (req, res) => {
  try {
    const { title, category, difficulty, questions } = req.body;

    // Start transaction
    await db.query('BEGIN');

    // Insert quiz
    const quizResult = await db.query(
      'INSERT INTO quizzes (title, category, difficulty) VALUES ($1, $2, $3) RETURNING *',
      [title, category, difficulty]
    );

    const quizId = quizResult.rows[0].id;

    // Insert questions and answers
    for (const q of questions) {
      const questionResult = await db.query(
        'INSERT INTO questions (quiz_id, question_text, correct_answer) VALUES ($1, $2, $3) RETURNING id',
        [quizId, q.question, q.correct]
      );

      const questionId = questionResult.rows[0].id;

      // Insert answers
      for (const answer of q.answers) {
        await db.query(
          'INSERT INTO answers (question_id, answer_text, is_correct) VALUES ($1, $2, $3)',
          [questionId, answer, answer === q.correct]
        );
      }
    }

    await db.query('COMMIT');

    res.status(201).json({
      message: 'Quiz created successfully',
      quiz: quizResult.rows[0],
    });
  } catch (error) {
    await db.query('ROLLBACK');
    console.error('Create quiz error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

// Start server
app.listen(PORT, () => {
  console.log(`\n🚀 Server running on http://localhost:${PORT}`);
  console.log(`📊 Database: ${process.env.DB_NAME} on ${process.env.DB_HOST}:${process.env.DB_PORT}`);
  console.log('\nAvailable endpoints:');
  console.log('  POST /auth/register');
  console.log('  POST /auth/login');
  console.log('  GET  /quizzes');
  console.log('  GET  /quizzes/:id');
  console.log('  POST /quiz-results');
  console.log('  GET  /my-results');
  console.log('  GET  /my-stats');
  console.log('  POST /quizzes (create new quiz)');
});
