import { Router } from 'express';

import { idParamSchema } from '../../http/id-param.js';
import { requireAdmin } from '../../http/require-admin.js';
import { requireAuth } from '../../http/require-auth.js';
import type { BodyRequest, IdBodyRequest, IdRequest, QueryRequest } from '../../http/types.js';
import { validate } from '../../http/validate.js';
import type { TokenService } from '../auth/token.service.js';
import {
  type AddSeatsBody,
  addSeatsSchema,
  type CreateEventBody,
  createEventSchema,
  type SearchQuery,
  searchQuerySchema,
  type UpdateEventBody,
  updateEventSchema,
} from './events.schemas.js';
import type { EventsService } from './events.service.js';

export function createEventsRouter(events: EventsService, tokens: TokenService): Router {
  const router = Router();
  const signedIn = requireAuth(tokens);
  const adminOnly = [signedIn, requireAdmin];

  router.get('/', signedIn, async (_req, res) => {
    const upcoming = await events.listUpcoming();
    res.status(200).json({ events: upcoming });
  });

  // Declared before any /:id route, so "search" is never read as an event ID.
  router.get(
    '/search',
    signedIn,
    validate({ query: searchQuerySchema }),
    async (req: QueryRequest<SearchQuery>, res) => {
      const matches = await events.search(req.query);
      res.status(200).json({ events: matches });
    },
  );

  router.post(
    '/',
    ...adminOnly,
    validate({ body: createEventSchema }),
    async (req: BodyRequest<CreateEventBody>, res) => {
      const event = await events.createEvent(req.body);
      res.status(201).json({ event });
    },
  );

  router.put(
    '/:id',
    ...adminOnly,
    validate({ params: idParamSchema, body: updateEventSchema }),
    async (req: IdBodyRequest<UpdateEventBody>, res) => {
      const event = await events.updateEvent(req.params.id, req.body);
      res.status(200).json({ event });
    },
  );

  router.post(
    '/:id/add-seats',
    ...adminOnly,
    validate({ params: idParamSchema, body: addSeatsSchema }),
    async (req: IdBodyRequest<AddSeatsBody>, res) => {
      const event = await events.addSeats(req.params.id, req.body.seats);
      res.status(200).json({ event });
    },
  );

  router.delete(
    '/:id',
    ...adminOnly,
    validate({ params: idParamSchema }),
    async (req: IdRequest, res) => {
      await events.deleteEvent(req.params.id);
      res.status(204).end();
    },
  );

  return router;
}
