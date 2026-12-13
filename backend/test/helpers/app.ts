import type { Express } from 'express';

import { type AppDeps, createApp } from '../../src/create-app.js';
import { testTokens } from './tokens.js';

// bcrypt cost 4 keeps tests fast. Production uses 10.
// testTokens matches the tokens that createTestUser() and createTestAdmin() hand out.
export function createTestApp(overrides: Partial<AppDeps> = {}): Express {
  return createApp({ passwordCost: 4, tokens: testTokens, ...overrides });
}
