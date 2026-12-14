import mysql from 'mysql2/promise';
import { getConnectionOptions, getDatabaseName } from './config.js';
import { setupDatabase } from './setup.js';
import { seedDatabase } from './seed.js';
import pool from './pool.js';

async function resetDatabase() {
  const database = getDatabaseName();
  const connection = await mysql.createConnection(
    getConnectionOptions({ withDatabase: false })
  );

  try {
    await connection.query(`DROP DATABASE IF EXISTS \`${database}\``);
  } finally {
    await connection.end();
  }

  await setupDatabase();
  await seedDatabase();
  await pool.end();
  console.log(`Database "${database}" was reset.`);
}

resetDatabase().catch(async (error) => {
  console.error('Database reset failed:', error.message);
  await pool.end().catch(() => {});
  process.exit(1);
});
