import { Router } from 'express';

import { requireAuth, signedInUser } from '../../http/require-auth.js';
import type { IdBodyRequest } from '../../http/types.js';
import { validate } from '../../http/validate.js';
import type { TokenService } from '../auth/token.service.js';
import { idParamSchema } from '../events/events.schemas.js';
import { type BookTicketsBody, bookTicketsSchema } from './bookings.schemas.js';
import type { BookingsService } from './bookings.service.js';

/** Mounted at /api, because booking lives under /events and the rest under /bookings. */
export function createBookingsRouter(bookings: BookingsService, tokens: TokenService): Router {
  const router = Router();
  const signedIn = requireAuth(tokens);

  router.post(
    '/events/:id/book',
    signedIn,
    validate({ params: idParamSchema, body: bookTicketsSchema }),
    async (req: IdBodyRequest<BookTicketsBody>, res) => {
      const booking = await bookings.book(signedInUser(req).id, req.params.id, req.body.tickets);
      res.status(201).json({ booking });
    },
  );

  return router;
}
