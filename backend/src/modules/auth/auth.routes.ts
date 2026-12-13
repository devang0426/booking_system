import { Router } from 'express';

import type { BodyRequest } from '../../http/types.js';
import { validate } from '../../http/validate.js';
import {
  type DemoLoginBody,
  demoLoginSchema,
  type LoginBody,
  loginSchema,
  type RegisterBody,
  registerSchema,
} from './auth.schemas.js';
import type { AuthService } from './auth.service.js';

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

  router.post(
    '/demo',
    validate({ body: demoLoginSchema }),
    async (req: BodyRequest<DemoLoginBody>, res) => {
      const result = await auth.demoLogin(req.body.role);
      res.status(200).json(result);
    },
  );

  return router;
}
