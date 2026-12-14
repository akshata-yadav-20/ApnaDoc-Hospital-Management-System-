import 'dotenv/config';
import app from './app.js';

const port = Number(process.env.PORT || 4000);

const server = app.listen(port, () => {
  console.log(`ApnaDoc running at http://localhost:${port}`);
});

function shutdown(signal) {
  console.log(`${signal} received. Closing server.`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
