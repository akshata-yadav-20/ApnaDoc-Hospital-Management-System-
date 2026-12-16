import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcrypt';
import pool from '../db/pool.js';
import { asyncHandler } from '../middleware/async-handler.js';
import { loginLimiter, registerLimiter } from '../middleware/rate-limits.js';
import { fieldErrorsFromZod, loginSchema, registerSchema, adminLoginSchema } from '../validation/schemas.js';
import { serializeUser } from '../services/serializers.js';
import { verifyFirebaseIdToken } from '../services/firebase-token.js';

const router = Router();
const SALT_ROUNDS = 12;

function regenerateSession(request) {
  return new Promise((resolve, reject) => {
    request.session.regenerate((error) => (error ? reject(error) : resolve()));
  });
}

function saveSession(request) {
  return new Promise((resolve, reject) => {
    request.session.save((error) => (error ? reject(error) : resolve()));
  });
}

async function establishSession(request, row) {
  const user = serializeUser(row);
  await regenerateSession(request);
  request.session.user = {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
  };
  await saveSession(request);
  return user;
}

router.post(
  '/register',
  registerLimiter,
  asyncHandler(async (request, response) => {
    const parsed = registerSchema.safeParse(request.body ?? {});
    if (!parsed.success) {
      const fieldErrors = fieldErrorsFromZod(parsed.error);
      return response.status(400).json({
        error: Object.values(fieldErrors)[0] || 'Invalid registration details',
        fieldErrors,
      });
    }

    const { name, phone, password } = parsed.data;
    const email = parsed.data.email.toLowerCase();

    const [existing] = await pool.query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
    if (existing.length) {
      return response
        .status(409)
        .json({ error: 'An account with this email already exists.', fieldErrors: { email: 'An account with this email already exists.' } });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    let result;
    try {
      [result] = await pool.query(
        `INSERT INTO users (name, email, phone, password_hash, role)
         VALUES (?, ?, ?, ?, 'patient')`,
        [name, email, phone, passwordHash]
      );
    } catch (error) {
      if (error?.code === 'ER_DUP_ENTRY') {
        return response
          .status(409)
          .json({ error: 'An account with this email already exists.', fieldErrors: { email: 'An account with this email already exists.' } });
      }
      throw error;
    }

    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [result.insertId]);
    const user = await establishSession(request, rows[0]);

    return response.status(201).json({ user });
  })
);

router.post(
  '/login',
  loginLimiter,
  asyncHandler(async (request, response) => {
    const parsed = loginSchema.safeParse(request.body ?? {});
    if (!parsed.success) {
      const fieldErrors = fieldErrorsFromZod(parsed.error);
      return response.status(400).json({
        error: Object.values(fieldErrors)[0] || 'Invalid login details',
        fieldErrors,
      });
    }

    const email = parsed.data.email.toLowerCase();
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);
    const row = rows[0];

    const passwordMatches = row
      ? await bcrypt.compare(parsed.data.password, row.password_hash)
      : false;

    if (!row || !passwordMatches) {
      return response
        .status(401)
        .json({ error: 'Invalid credentials. Please check the email and password.' });
    }

    const user = await establishSession(request, row);
    return response.json({ user });
  })
);

router.post(
  '/firebase',
  loginLimiter,
  asyncHandler(async (request, response) => {
    const idToken = request.body?.idToken;
    if (typeof idToken !== 'string' || !idToken) {
      return response.status(400).json({ error: 'Missing sign-in token.' });
    }

    const projectId = process.env.FIREBASE_PROJECT_ID;
    if (!projectId) {
      console.error('FIREBASE_PROJECT_ID is not configured.');
      return response.status(500).json({ error: 'Sign-in is not configured yet.' });
    }

    let claims = null;
    try {
      claims = await verifyFirebaseIdToken(idToken, projectId);
    } catch (error) {
      console.error('Firebase token verification failed:', error.message);
      return response.status(503).json({ error: 'Sign-in is temporarily unavailable.' });
    }

    if (!claims) {
      return response.status(401).json({ error: 'Your sign-in expired. Please try again.' });
    }

    // Password accounts must verify their email first; provider accounts are
    // already verified by Google.
    const provider = claims.firebase?.sign_in_provider;
    if (provider === 'password' && claims.email_verified !== true) {
      return response.status(403).json({ error: 'Please verify your email address first.' });
    }

    const email = String(claims.email || '').toLowerCase();
    if (!email) {
      return response.status(400).json({ error: 'This account has no email address.' });
    }
    const name = String(claims.name || email.split('@')[0]).slice(0, 120);

    // Verified Firebase emails listed in ADMIN_EMAILS sign in as the admin
    // account. The identity is proven by Firebase, not by the browser.
    const adminEmails = String(process.env.ADMIN_EMAILS || '')
      .split(',')
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean);
    if (adminEmails.includes(email)) {
      const [adminRows] = await pool.query(
        "SELECT * FROM users WHERE role = 'admin' ORDER BY id ASC LIMIT 1"
      );
      const adminRow = adminRows[0];
      if (adminRow) {
        const adminUser = await establishSession(request, adminRow);
        return response.json({ user: adminUser });
      }
    }

    const [existingRows] = await pool.query('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);
    let row = existingRows[0];

    // Never let a Firebase account take over the admin account.
    if (row && row.role !== 'patient') {
      return response.status(403).json({ error: 'This account cannot sign in here.' });
    }

    if (!row) {
      // Firebase owns the credentials; this hash is of a random secret nobody
      // knows, so the legacy password login cannot be used for this account.
      const unusablePassword = randomBytes(32).toString('hex');
      const passwordHash = await bcrypt.hash(unusablePassword, SALT_ROUNDS);
      const [result] = await pool.query(
        `INSERT INTO users (name, email, phone, password_hash, role)
         VALUES (?, ?, '', ?, 'patient')`,
        [name, email, passwordHash]
      );
      const [createdRows] = await pool.query('SELECT * FROM users WHERE id = ?', [result.insertId]);
      row = createdRows[0];
    }

    const user = await establishSession(request, row);
    return response.json({ user });
  })
);

router.post(
  '/admin-login',
  loginLimiter,
  asyncHandler(async (request, response) => {
    const parsed = adminLoginSchema.safeParse(request.body ?? {});
    if (!parsed.success) {
      const fieldErrors = fieldErrorsFromZod(parsed.error);
      return response.status(400).json({
        error: Object.values(fieldErrors)[0] || 'Passcode is required',
        fieldErrors,
      });
    }

    const [rows] = await pool.query(
      "SELECT * FROM users WHERE role = 'admin' ORDER BY id ASC LIMIT 1"
    );
    const row = rows[0];

    const passcodeMatches = row
      ? await bcrypt.compare(parsed.data.passcode, row.password_hash)
      : false;

    if (!row || !passcodeMatches) {
      return response.status(401).json({ error: 'Invalid admin passcode' });
    }

    const user = await establishSession(request, row);
    return response.json({ user });
  })
);

router.post('/logout', (request, response, next) => {
  if (!request.session) {
    return response.json({ success: true });
  }
  return request.session.destroy((error) => {
    if (error) return next(error);
    response.clearCookie('apnadoc.sid');
    return response.json({ success: true });
  });
});

router.get('/me', (request, response) => {
  return response.json({ user: request.session?.user || null });
});

export default router;
