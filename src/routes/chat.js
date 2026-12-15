import { Router } from 'express';
import { asyncHandler } from '../middleware/async-handler.js';
import { requireAuthApi } from '../middleware/require-auth.js';
import { chatLimiter } from '../middleware/rate-limits.js';
import { chatSchema, fieldErrorsFromZod } from '../validation/schemas.js';
import { getChatResponse } from '../services/openai.js';

const router = Router();

router.post(
  '/',
  requireAuthApi,
  chatLimiter,
  asyncHandler(async (request, response) => {
    const parsed = chatSchema.safeParse(request.body ?? {});
    if (!parsed.success) {
      const fieldErrors = fieldErrorsFromZod(parsed.error);
      return response.status(400).json({
        error: Object.values(fieldErrors)[0] || 'Message is required',
        fieldErrors,
      });
    }

    const reply = await getChatResponse(parsed.data.message, parsed.data.language);
    return response.json({ response: reply });
  })
);

export default router;
