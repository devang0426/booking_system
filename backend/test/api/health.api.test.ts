import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from '../../src/create-app.js';

describe('GET /api/health', () => {
  it('returns 200 with status ok', async () => {
    const app = createApp();

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('configures an existing express instance passed via overrides.app', async () => {
    const app = express();
    createApp({ app });

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('allows the configured CORS_ORIGIN and rejects unknown origins', async () => {
    const app = createApp({ corsOrigin: 'https://admitone.example.test', nodeEnv: 'production' });

    const allowed = await request(app)
      .get('/api/health')
      .set('Origin', 'https://admitone.example.test');
    const blocked = await request(app)
      .get('/api/health')
      .set('Origin', 'https://evil.example.test');

    expect(allowed.headers['access-control-allow-origin']).toBe('https://admitone.example.test');
    expect(blocked.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('allows localhost:5173 outside production', async () => {
    const app = createApp({ nodeEnv: 'development' });

    const response = await request(app).get('/api/health').set('Origin', 'http://localhost:5173');

    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });
});

describe('unknown routes', () => {
  it('returns 404 with a NOT_FOUND error', async () => {
    const app = createApp();

    const response = await request(app).get('/api/nope');

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ error: { code: 'NOT_FOUND' } });
  });
});
