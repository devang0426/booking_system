import { type Request, Router } from 'express';

import { validate } from '../../http/validate.js';
import { type LoginBody, loginSchema, type RegisterBody, registerSchema } from './auth.schemas.js';
import type { AuthService } from './auth.service.js';

type BodyRequest<Body> = Request<Record<string, string>, unknown, Body>;

export function createAuthRouter(auth: AuthService): Router {
  const router = Router();

  router.post(
    '/register',
    validate({ body: registerSchema }),
    async (req: BodyRequest<RegisterBody>, res) => {
      const result = await auth.register(req.body);
      res.status(201).json(result);
    },
  );

  router.post(
    '/login',
    validate({ body: loginSchema }),
    async (req: BodyRequest<LoginBody>, res) => {
      const result = await auth.login(req.body);
      res.status(200).json(result);
    },
  );

  return router;
}
