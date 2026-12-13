import cors from 'cors';
import express, { type Express } from 'express';

import { parseEnv } from './config/env.js';
import { type Db, db } from './db/client.js';
import { errorHandler } from './http/error-handler.js';
import { notFound } from './http/not-found.js';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import { AuthService } from './modules/auth/auth.service.js';
import { DEFAULT_PASSWORD_COST } from './modules/auth/password.js';
import { TokenService } from './modules/auth/token.service.js';
import { UsersRepository } from './modules/auth/users.repository.js';
import { BookingsRepository } from './modules/bookings/bookings.repository.js';
import { createBookingsRouter } from './modules/bookings/bookings.routes.js';
import { BookingsService } from './modules/bookings/bookings.service.js';
import { EventsRepository } from './modules/events/events.repository.js';
import { createEventsRouter } from './modules/events/events.routes.js';
import { EventsService } from './modules/events/events.service.js';
import { type Clock, systemClock } from './shared/clock.js';

export type AppDeps = {
  db: Db;
  clock: Clock;
  tokens: TokenService;
  passwordCost: number;
};

function resolveDeps(overrides: Partial<AppDeps>): AppDeps {
  const clock = overrides.clock ?? systemClock;
  const tokens =
    overrides.tokens ??
    new TokenService({
      secret: parseEnv(process.env).JWT_SECRET,
      expiresIn: parseEnv(process.env).JWT_EXPIRES_IN,
      clock,
    });

  return {
    db: overrides.db ?? db,
    clock,
    tokens,
    passwordCost: overrides.passwordCost ?? DEFAULT_PASSWORD_COST,
  };
}

export function createApp(overrides: Partial<AppDeps> = {}): Express {
  const deps = resolveDeps(overrides);
  const authService = new AuthService(new UsersRepository(deps.db), deps.tokens, deps.passwordCost);
  const eventsService = new EventsService(new EventsRepository(deps.db), deps.clock);
  const bookingsService = new BookingsService(new BookingsRepository(deps.db), deps.clock);

  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });
  app.use('/api/auth', createAuthRouter(authService));
  app.use('/api/events', createEventsRouter(eventsService, deps.tokens));
  app.use('/api', createBookingsRouter(bookingsService, deps.tokens));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
