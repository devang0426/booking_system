import { type Request, Router } from 'express';

import { requireAdmin } from '../../http/require-admin.js';
import { requireAuth } from '../../http/require-auth.js';
import { validate } from '../../http/validate.js';
import type { TokenService } from '../auth/token.service.js';
import { type CreateEventBody, createEventSchema } from './events.schemas.js';
import type { EventsService } from './events.service.js';

type BodyRequest<Body> = Request<Record<string, string>, unknown, Body>;

export function createEventsRouter(events: EventsService, tokens: TokenService): Router {
  const router = Router();
  const adminOnly = [requireAuth(tokens), requireAdmin];

  router.post(
    '/',
    ...adminOnly,
    validate({ body: createEventSchema }),
    async (req: BodyRequest<CreateEventBody>, res) => {
      const event = await events.createEvent(req.body);
      res.status(201).json({ event });
    },
  );

  return router;
}
