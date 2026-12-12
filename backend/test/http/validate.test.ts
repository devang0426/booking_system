import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { errorHandler } from '../../src/http/error-handler.js';
import { validate } from '../../src/http/validate.js';

function createEchoApp() {
  const app = express();
  app.get(
    '/items/:id',
    validate({
      params: z.object({ id: z.coerce.number().int() }),
      query: z.object({ name: z.string().trim() }),
    }),
    (req, res) => {
      res.json({ params: req.params, query: req.query });
    },
  );
  app.use(errorHandler);

  return app;
}

describe('validate', () => {
  it('replaces params and query with their parsed values', async () => {
    const app = createEchoApp();

    const response = await request(app).get('/items/42').query({ name: '  Gala  ' });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ params: { id: 42 }, query: { name: 'Gala' } });
  });

  it('returns 400 VALIDATION_FAILED naming an invalid param', async () => {
    const app = createEchoApp();

    const response = await request(app).get('/items/abc').query({ name: 'Gala' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_FAILED');
    expect(response.body.error.details).toEqual([{ field: 'id', message: expect.any(String) }]);
  });
});
