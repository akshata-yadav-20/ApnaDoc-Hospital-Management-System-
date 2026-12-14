import mysql from 'mysql2/promise';
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { getConnectionOptions, getDatabaseName } from './config.js';

const schemaPath = fileURLToPath(new URL('./schema.sql', import.meta.url));

export async function setupDatabase({ quiet = false } = {}) {
  const database = getDatabaseName();
  const connection = await mysql.createConnection({
    ...getConnectionOptions({ withDatabase: false }),
    multipleStatements: true,
  });

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await connection.query(`USE \`${database}\``);
    const schema = await readFile(schemaPath, 'utf8');
    await connection.query(schema);

    if (!quiet) {
      console.log(`Database "${database}" is ready.`);
    }
  } finally {
    await connection.end();
  }
}

const isDirectRun =
  process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;

if (isDirectRun) {
  setupDatabase()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error('Database setup failed:', error.message);
      process.exit(1);
    });
}
