import rateLimit from 'express-rate-limit';

const handler = (request, response) => {
  response.status(429).json({ error: 'Too many requests. Please try again later.' });
};

const common = {
  windowMs: 15 * 60 * 1000,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler,
};

export const loginLimiter = rateLimit({
  ...common,
  limit: 20,
  skipSuccessfulRequests: true,
});

export const registerLimiter = rateLimit({
  ...common,
  limit: 20,
});

export const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler,
});
