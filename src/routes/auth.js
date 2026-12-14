import { Router } from 'express';
import bcrypt from 'bcrypt';
import pool from '../db/pool.js';
import { asyncHandler } from '../middleware/async-handler.js';
import { loginLimiter, registerLimiter } from '../middleware/rate-limits.js';
import { fieldErrorsFromZod, loginSchema, registerSchema, adminLoginSchema } from '../validation/schemas.js';
import { serializeUser } from '../services/serializers.js';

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
