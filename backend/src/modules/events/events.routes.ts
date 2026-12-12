import { type Request, Router } from 'express';

import { validate } from '../../http/validate.js';
import { type CreateEventBody, createEventSchema } from './events.schemas.js';
import type { EventsService } from './events.service.js';

type BodyRequest<Body> = Request<Record<string, string>, unknown, Body>;

export function createEventsRouter(events: EventsService): Router {
  const router = Router();

  router.post(
    '/',
    validate({ body: createEventSchema }),
    async (req: BodyRequest<CreateEventBody>, res) => {
      const event = await events.createEvent(req.body);
      res.status(201).json({ event });
    },
  );

  return router;
}
