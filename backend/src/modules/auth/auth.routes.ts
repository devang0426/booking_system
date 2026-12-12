import { type Request, Router } from 'express';

import type { AuthService, RegisterInput } from './auth.service.js';

type BodyRequest<Body> = Request<Record<string, string>, unknown, Body>;

export function createAuthRouter(auth: AuthService): Router {
  const router = Router();

  router.post('/register', async (req: BodyRequest<RegisterInput>, res) => {
    const result = await auth.register(req.body);
    res.status(201).json(result);
  });

  return router;
}
