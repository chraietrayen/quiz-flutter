const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function setupDatabase() {
  // First connect without database to create it
  const adminPool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: 'postgres', // Connect to default database
  });

  try {
    console.log('Creating database if not exists...');
    await adminPool.query(`CREATE DATABASE ${process.env.DB_NAME}`);
    console.log(`Database '${process.env.DB_NAME}' created successfully!`);
  } catch (error) {
    if (error.code === '42P04') {
      console.log(`Database '${process.env.DB_NAME}' already exists.`);
    } else {
      console.error('Error creating database:', error.message);
    }
  } finally {
    await adminPool.end();
  }

  // Now connect to the created database and run schema
  const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });

  try {
    console.log('\nRunning database schema...');
    const schemaSQL = fs.readFileSync(path.join(__dirname, 'database.sql'), 'utf8');
    await pool.query(schemaSQL);
    console.log('Database schema created successfully!');
    console.log('\n✅ Database setup complete!');
    console.log(`\nYou can now connect to your database:`);
    console.log(`- Host: ${process.env.DB_HOST}`);
    console.log(`- Port: ${process.env.DB_PORT}`);
    console.log(`- Database: ${process.env.DB_NAME}`);
    console.log(`- User: ${process.env.DB_USER}`);
  } catch (error) {
    console.error('Error running schema:', error.message);
    throw error;
  } finally {
    await pool.end();
  }
}

setupDatabase()
  .then(() => {
    console.log('\n🎉 Setup completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Setup failed:', error);
    process.exit(1);
  });
