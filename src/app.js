import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import session from 'express-session';
import MySQLSessionStore from 'express-mysql-session';
import mysql from 'mysql2/promise';
import helmet from 'helmet';
import { getConnectionOptions, getDatabaseName } from './db/config.js';
import { createPageRouter } from './routes/pages.js';
import authRouter from './routes/auth.js';
import appointmentsRouter from './routes/appointments.js';
import bedBookingsRouter from './routes/bed-bookings.js';
import chatRouter from './routes/chat.js';
import adminRouter from './routes/admin.js';
import { sameOrigin } from './middleware/same-origin.js';
import { errorHandler, notFound } from './middleware/error-handler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const isProduction = process.env.NODE_ENV === 'production';

if (!process.env.SESSION_SECRET) {
  console.error('SESSION_SECRET is required. Copy .env.example to .env and set a value.');
  process.exit(1);
}

const app = express();
app.disable('x-powered-by');

if (process.env.VERCEL || process.env.VERCEL_ENV || process.env.VERCEL_DEV_PUBLIC_DIR || process.env.TRUST_PROXY === '1') {
  // Vercel terminates TLS at its proxy; trust it so secure session cookies are set.
  app.set('trust proxy', 1);
}

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        baseUri: ["'self'"],
        scriptSrc: ["'self'", 'https://www.gstatic.com', 'https://apis.google.com'],
        styleSrc: ["'self'", "'unsafe-inline'"],
        fontSrc: ["'self'"],
        imgSrc: ["'self'", 'data:'],
        connectSrc: [
          "'self'",
          'https://identitytoolkit.googleapis.com',
          'https://securetoken.googleapis.com',
          'https://www.googleapis.com',
        ],
        objectSrc: ["'none'"],
        frameAncestors: ["'self'"],
        frameSrc: [
          "'self'",
          'https://*.firebaseapp.com',
          'https://accounts.google.com',
          'https://apis.google.com',
        ],
        formAction: ["'self'"],
        upgradeInsecureRequests: isProduction ? [] : null,
      },
    },
    crossOriginEmbedderPolicy: false,
    // OAuth pop-ups (Google sign-in) need to keep the opener relationship.
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
  })
);

app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));

const staticOptions = {
  etag: true,
  lastModified: true,
  maxAge: isProduction ? '1d' : 0,
};
app.use('/css', express.static(path.join(ROOT_DIR, 'public/css'), staticOptions));
app.use('/js', express.static(path.join(ROOT_DIR, 'public/js'), staticOptions));
app.use('/fonts', express.static(path.join(ROOT_DIR, 'public/fonts'), staticOptions));
app.use('/icons', express.static(path.join(ROOT_DIR, 'public/icons'), staticOptions));
app.use('/videos', express.static(path.join(ROOT_DIR, 'public/videos'), staticOptions));

const connectionOptions = getConnectionOptions({ withDatabase: false });
// express-mysql-session drops connection options it doesn't whitelist (e.g. ssl),
// so build the pool ourselves and hand it to the store.
const sessionPool = mysql.createPool({
  ...connectionOptions,
  database: getDatabaseName(),
  waitForConnections: true,
  connectionLimit: 5,
  queueLimit: 0,
});
const sessionStore = new (MySQLSessionStore(session))(
  {
    createDatabaseTable: true,
    clearExpired: true,
    checkExpirationInterval: 15 * 60 * 1000,
    expiration: 7 * 24 * 60 * 60 * 1000,
  },
  sessionPool
);

app.use(
  session({
    name: 'apnadoc.sid',
    secret: process.env.SESSION_SECRET,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProduction,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    },
  })
);

app.use('/api', sameOrigin);

app.use('/api/auth', authRouter);
app.use('/api/appointments', appointmentsRouter);
app.use('/api/bed-bookings', bedBookingsRouter);
app.use('/api/chat', chatRouter);
app.use('/api/admin', adminRouter);

app.use(createPageRouter());

app.use(notFound);
app.use(errorHandler);

export default app;
