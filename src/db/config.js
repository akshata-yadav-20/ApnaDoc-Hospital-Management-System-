import 'dotenv/config';

export const DB_NAME_PATTERN = /^[A-Za-z0-9_]+$/;

export function getDatabaseName() {
  const name = process.env.DB_NAME || 'apnadoc';
  if (!DB_NAME_PATTERN.test(name)) {
    throw new Error('DB_NAME may only contain letters, numbers, and underscores.');
  }
  return name;
}

export function getConnectionOptions({ withDatabase = true } = {}) {
  const options = {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    charset: 'utf8mb4',
  };

  if (withDatabase) {
    options.database = getDatabaseName();
    options.dateStrings = true;
    options.waitForConnections = true;
    options.connectionLimit = 10;
    options.queueLimit = 0;
  }

  return options;
}
