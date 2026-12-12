import { TokenService } from '../../src/modules/auth/token.service.js';
import { type Clock, systemClock } from '../../src/shared/clock.js';

const TEST_SECRET = 'test-secret-that-is-at-least-32-characters-long';

/** A token service with a fixed test secret. Pass a clock to sign tokens "in the past". */
export function createTestTokens(clock: Clock = systemClock): TokenService {
  return new TokenService({ secret: TEST_SECRET, expiresIn: '1h', clock });
}

export const testTokens = createTestTokens();
