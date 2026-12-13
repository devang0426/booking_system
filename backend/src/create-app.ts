import cors from 'cors';
import express, { type Express } from 'express';

import { parseEnv } from './config/env.js';
import { type Db, db } from './db/client.js';
import { errorHandler } from './http/error-handler.js';
import { notFound } from './http/not-found.js';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import { AuthService, type DemoLoginConfig } from './modules/auth/auth.service.js';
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
  app: Express;
  db: Db;
  clock: Clock;
  tokens: TokenService;
  passwordCost: number;
  demo: DemoLoginConfig;
  corsOrigin?: string;
  nodeEnv?: string;
};

function buildCorsOptions(corsOrigin?: string, nodeEnv?: string): cors.CorsOptions {
  const allowed = new Set<string>();
  if (corsOrigin) {
    allowed.add(corsOrigin.replace(/\/+$/, ''));
  }
  if (nodeEnv !== 'production') {
    allowed.add('http://localhost:5173');
    allowed.add('http://127.0.0.1:5173');
  }

  return {
    origin(requestOrigin, callback) {
      if (!requestOrigin || allowed.has(requestOrigin.replace(/\/+$/, ''))) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
  };
}

function resolveDeps(overrides: Partial<AppDeps>): Omit<AppDeps, 'app'> {
  const clock = overrides.clock ?? systemClock;
  const env =
    overrides.tokens && overrides.demo && 'corsOrigin' in overrides
      ? undefined
      : parseEnv(process.env);
  const tokens =
    overrides.tokens ??
    new TokenService({
      secret: env!.JWT_SECRET,
      expiresIn: env!.JWT_EXPIRES_IN,
      clock,
    });

  return {
    db: overrides.db ?? db,
    clock,
    tokens,
    passwordCost: overrides.passwordCost ?? DEFAULT_PASSWORD_COST,
    demo: overrides.demo ?? {
      enabled: env!.DEMO_LOGIN_ENABLED,
      adminEmail: env!.SEED_ADMIN_EMAIL,
    },
    corsOrigin: 'corsOrigin' in overrides ? overrides.corsOrigin : env!.CORS_ORIGIN,
    nodeEnv: overrides.nodeEnv ?? process.env.NODE_ENV,
  };
}

export function createApp(overrides: Partial<AppDeps> = {}): Express {
  const deps = resolveDeps(overrides);
  const authService = new AuthService(
    new UsersRepository(deps.db),
    deps.tokens,
    deps.passwordCost,
    deps.demo,
  );
  const eventsService = new EventsService(new EventsRepository(deps.db), deps.clock);
  const bookingsService = new BookingsService(new BookingsRepository(deps.db), deps.clock);

  const app = overrides.app ?? express();

  app.use(cors(buildCorsOptions(deps.corsOrigin, deps.nodeEnv)));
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
