import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GEMINI_DEFAULT_MODEL,
  formatGeminiError,
  withGeminiRetry,
} from './gemini-server';

test('GEMINI_DEFAULT_MODEL uses active Gemini 4 Hydrogen model', () => {
  assert.equal(GEMINI_DEFAULT_MODEL, 'gemini-4-hydrogen');
});

test('formatGeminiError maps missing/invalid key, quota, and 404 cleanly', () => {
  const missing = formatGeminiError(
    new Error('Chave da API do Gemini não encontrada no servidor.')
  );
  assert.equal(missing.status, 403);
  assert.match(missing.message, /Settings > Secrets/);

  const quota = formatGeminiError(new Error('RESOURCE_EXHAUSTED 429'));
  assert.equal(quota.status, 429);

  const notFound = formatGeminiError(new Error('NOT_FOUND 404'));
  assert.equal(notFound.status, 404);
});

test('withGeminiRetry retries transient errors and succeeds on recovery', async () => {
  let attempts = 0;
  const result = await withGeminiRetry(
    async () => {
      attempts += 1;
      if (attempts < 2) {
        throw new Error('503 Service Unavailable');
      }
      return 'ok';
    },
    3,
    10
  );
  assert.equal(result, 'ok');
  assert.equal(attempts, 2);
});

test('withGeminiRetry does not retry non-retryable auth errors', async () => {
  let attempts = 0;
  await assert.rejects(
    () =>
      withGeminiRetry(
        async () => {
          attempts += 1;
          throw new Error('API_KEY_INVALID');
        },
        3,
        10
      ),
    /API_KEY_INVALID/
  );
  assert.equal(attempts, 1);
});
