import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { errorHandler } from '../../src/http/error-handler.js';
import { requireAuth } from '../../src/http/require-auth.js';
import { testTokens } from '../helpers/tokens.js';

// No real route is protected until feature 04, so mount the middleware on a tiny app.
function createProtectedApp() {
  const app = express();
  app.get('/protected', requireAuth(testTokens), (req, res) => {
    res.json({ user: req.user });
  });
  app.use(errorHandler);

  return app;
}

describe('requireAuth', () => {
  it('returns 401 UNAUTHENTICATED when there is no Authorization header', async () => {
    const app = createProtectedApp();

    const response = await request(app).get('/protected');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHENTICATED');
  });
});
