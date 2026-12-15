import test from 'node:test';
import assert from 'node:assert/strict';
import { getChatResponse } from '../../src/services/openai.js';

test('chat demo fallbacks stay in the selected language', async () => {
  const originalKey = process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_API_KEY;

  try {
    const english = await getChatResponse('I have a fever', 'en');
    const hindi = await getChatResponse('मुझे बुखार है', 'hi');

    assert.doesNotMatch(english, /[\u0900-\u097F]/, 'English reply must not contain Devanagari');
    assert.match(hindi, /[\u0900-\u097F]/, 'Hindi reply must contain Devanagari');
    assert.doesNotMatch(hindi, /[A-Za-z]/, 'Hindi reply must not contain Latin letters');
  } finally {
    if (originalKey !== undefined) {
      process.env.OPENAI_API_KEY = originalKey;
    }
  }
});
