// Test script to verify database connection and view data
const db = require('./db');

async function testDatabase() {
  console.log('🔍 Testing Database Connection...\n');

  try {
    // Test 1: Connection
    console.log('✅ Test 1: Database Connection');
    await db.query('SELECT NOW()');
    console.log('   Connected successfully!\n');

    // Test 2: Count tables
    console.log('✅ Test 2: Tables');
    const tables = await db.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name
    `);
    console.log(`   Found ${tables.rows.length} tables:`);
    tables.rows.forEach(t => console.log(`   - ${t.table_name}`));
    console.log('');

    // Test 3: Count records
    console.log('✅ Test 3: Record Counts');
    const users = await db.query('SELECT COUNT(*) FROM users');
    const quizzes = await db.query('SELECT COUNT(*) FROM quizzes');
    const questions = await db.query('SELECT COUNT(*) FROM questions');
    const answers = await db.query('SELECT COUNT(*) FROM answers');
    const results = await db.query('SELECT COUNT(*) FROM quiz_results');
    
    console.log(`   Users: ${users.rows[0].count}`);
    console.log(`   Quizzes: ${quizzes.rows[0].count}`);
    console.log(`   Questions: ${questions.rows[0].count}`);
    console.log(`   Answers: ${answers.rows[0].count}`);
    console.log(`   Quiz Results: ${results.rows[0].count}`);
    console.log('');

    // Test 4: View quizzes
    console.log('✅ Test 4: Sample Quizzes');
    const quizList = await db.query('SELECT id, title, category, difficulty FROM quizzes ORDER BY id');
    quizList.rows.forEach(q => {
      console.log(`   [${q.id}] ${q.title} (${q.category} - ${q.difficulty})`);
    });
    console.log('');

    // Test 5: View sample questions
    console.log('✅ Test 5: Sample Questions from Quiz 1');
    const questionList = await db.query(`
      SELECT q.question_text, q.correct_answer 
      FROM questions q 
      WHERE q.quiz_id = 1 
      LIMIT 3
    `);
    questionList.rows.forEach((q, i) => {
      console.log(`   Q${i+1}: ${q.question_text}`);
      console.log(`       Answer: ${q.correct_answer}`);
    });
    console.log('');

    // Test 6: Database views
    console.log('✅ Test 6: Database Views');
    const views = await db.query(`
      SELECT table_name 
      FROM information_schema.views 
      WHERE table_schema = 'public'
    `);
    console.log(`   Found ${views.rows.length} views:`);
    views.rows.forEach(v => console.log(`   - ${v.table_name}`));
    console.log('');

    console.log('🎉 All tests passed!\n');
    console.log('📊 Database Summary:');
    console.log(`   Database: quizapp`);
    console.log(`   Host: localhost:5432`);
    console.log(`   Tables: ${tables.rows.length}`);
    console.log(`   Total Quizzes: ${quizzes.rows[0].count}`);
    console.log(`   Total Questions: ${questions.rows[0].count}`);
    console.log(`   Total Answers: ${answers.rows[0].count}\n`);

    console.log('💡 Next Steps:');
    console.log('   1. Start server: npm start');
    console.log('   2. Open pgAdmin 4 to view data visually');
    console.log('   3. Run Flutter app: flutter run\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Test Failed:', error.message);
    console.error('\n💡 Troubleshooting:');
    console.error('   1. Make sure PostgreSQL is running');
    console.error('   2. Check .env file has correct password');
    console.error('   3. Run: npm run setup-db\n');
    process.exit(1);
  }
}

testDatabase();
