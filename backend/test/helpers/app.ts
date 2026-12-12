import type { Express } from 'express';

import { type AppDeps, createApp } from '../../src/app.js';

// bcrypt cost 4 keeps tests fast. Production uses 10.
export function createTestApp(overrides: Partial<AppDeps> = {}): Express {
  return createApp({ passwordCost: 4, ...overrides });
}
