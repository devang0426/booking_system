import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { errorHandler } from '../../src/http/error-handler.js';
import { requireAuth, signedInUser } from '../../src/http/require-auth.js';
import { TokenService } from '../../src/modules/auth/token.service.js';
import { systemClock } from '../../src/shared/clock.js';
import { fixedClock } from '../helpers/clock.js';
import { createTestTokens, testTokens } from '../helpers/tokens.js';

const user = { id: '00000000-0000-4000-8000-000000000001', role: 'user' as const };

// Keeps the original signature but claims the admin role.
async function tamperedToken(): Promise<string> {
  const [header, payload, signature] = (await testTokens.sign(user)).split('.');
  const claims = JSON.parse(Buffer.from(payload, 'base64url').toString());
  const forged = Buffer.from(JSON.stringify({ ...claims, role: 'admin' })).toString('base64url');

  return [header, forged, signature].join('.');
}

async function tokenWithOtherSecret(): Promise<string> {
  const otherTokens = new TokenService({
    secret: 'another-secret-that-is-at-least-32-characters',
    expiresIn: '1h',
    clock: systemClock,
  });

  return otherTokens.sign(user);
}

// No real route is protected until feature 04, so mount the middleware on a tiny app.
function createProtectedApp(tokens = testTokens) {
  const app = express();
  app.get('/protected', requireAuth(tokens), (req, res) => {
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

  it.each([
    ['malformed', async () => 'not-a-real-token'],
    ['tampered', tamperedToken],
    ['signed with another secret', tokenWithOtherSecret],
  ])('returns 401 UNAUTHENTICATED for a token that is %s', async (_kind, makeToken) => {
    const app = createProtectedApp();
    const token = await makeToken();

    const response = await request(app).get('/protected').set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('returns 401 UNAUTHENTICATED for an expired token', async () => {
    // Signed at 10:00 with a one-hour lifetime, checked at 12:00.
    const expiredToken = await createTestTokens(fixedClock('2026-12-01T10:00:00Z')).sign(user);
    const app = createProtectedApp(createTestTokens(fixedClock('2026-12-01T12:00:00Z')));

    const response = await request(app)
      .get('/protected')
      .set('Authorization', `Bearer ${expiredToken}`);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('lets a valid token through and sets req.user to its id and role', async () => {
    const app = createProtectedApp();
    const token = await testTokens.sign(user);

    const response = await request(app).get('/protected').set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.user).toEqual(user);
  });
});

describe('signedInUser', () => {
  it('returns 401 when a route forgot requireAuth, instead of reading no user', async () => {
    const app = express();
    app.get('/unguarded', (req, res) => {
      res.json({ user: signedInUser(req) });
    });
    app.use(errorHandler);

    const response = await request(app).get('/unguarded');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHENTICATED');
  });
});
