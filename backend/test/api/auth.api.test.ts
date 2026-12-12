import request from 'supertest';
import { afterAll, afterEach, describe, expect, it } from 'vitest';

import { db } from '../../src/db/client.js';
import { createTestApp } from '../helpers/app.js';
import { cleanup, created, uniqueSuffix } from '../helpers/factory.js';

const app = createTestApp();

// Registers through the API and records the new user, so cleanup() removes it.
async function register(body: Record<string, unknown>) {
  const response = await request(app).post('/api/auth/register').send(body);
  const userId: unknown = response.body?.user?.id;
  if (typeof userId === 'string') {
    created.userIds.push(userId);
  }

  return response;
}

function newUserBody() {
  return {
    name: 'Asha Rao',
    email: `asha-${uniqueSuffix()}@example.test`,
    password: 'correct-horse',
  };
}

afterEach(async () => {
  await cleanup();
});

afterAll(async () => {
  await db.$client.end();
});

describe('POST /api/auth/register', () => {
  it('returns 201 with the new user and a token, without the password hash', async () => {
    const body = newUserBody();

    const response = await register(body);

    expect(response.status).toBe(201);
    expect(response.body.user).toEqual({
      id: expect.any(String),
      name: body.name,
      email: body.email,
      role: 'user',
    });
    expect(response.body.token).toEqual(expect.any(String));
  });

  it('creates a user even when the body asks for the admin role', async () => {
    const body = { ...newUserBody(), role: 'admin' };

    const response = await register(body);

    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe('user');
  });

  it('returns 400 VALIDATION_FAILED with a detail per invalid field', async () => {
    const body = { email: 'not-an-email', password: 'short' };

    const response = await register(body);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_FAILED');
    const fields = response.body.error.details.map((detail: { field: string }) => detail.field);
    expect(fields.sort()).toEqual(['email', 'name', 'password']);
  });

  it('trims and lowercases the email', async () => {
    const suffix = uniqueSuffix();
    const body = { ...newUserBody(), email: `  Mixed.Case-${suffix}@Example.TEST  ` };

    const response = await register(body);

    expect(response.status).toBe(201);
    expect(response.body.user.email).toBe(`mixed.case-${suffix}@example.test`);
  });

  it('returns 409 EMAIL_TAKEN when the email is already registered, in any case', async () => {
    const body = newUserBody();
    await register(body);

    const response = await register({ ...body, email: body.email.toUpperCase() });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EMAIL_TAKEN');
  });
  it('returns 400 VALIDATION_FAILED for a body that is not valid JSON', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send('{"name": "Asha",');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_FAILED');
  });
});

describe('POST /api/auth/login', () => {
  it('returns 200 with the user and a token for the right email and password', async () => {
    const body = newUserBody();
    const registered = await register(body);

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: body.email, password: body.password });

    expect(response.status).toBe(200);
    expect(response.body.user).toEqual(registered.body.user);
    expect(response.body.token).toEqual(expect.any(String));
  });

  it('returns 401 INVALID_CREDENTIALS for a wrong password', async () => {
    const body = newUserBody();
    await register(body);

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: body.email, password: 'wrong-password' });

    expect(response.status).toBe(401);
    expect(response.body.error).toEqual({
      code: 'INVALID_CREDENTIALS',
      message: 'Email or password is incorrect.',
    });
  });

  it('returns the same 401 for an unknown email as for a wrong password', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: `nobody-${uniqueSuffix()}@example.test`, password: 'correct-horse' });

    expect(response.status).toBe(401);
    expect(response.body.error).toEqual({
      code: 'INVALID_CREDENTIALS',
      message: 'Email or password is incorrect.',
    });
  });
});
