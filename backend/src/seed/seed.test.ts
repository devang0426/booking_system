import { describe, expect, it } from 'vitest';

import { DEMO_USER_EMAIL, parseSeedEnv } from './seed.js';

const valid = {
  SEED_ADMIN_EMAIL: 'admin@example.test',
  SEED_ADMIN_PASSWORD: 'admin-secret-1',
  SEED_USER_PASSWORD: 'user-secret-1',
};

describe('parseSeedEnv', () => {
  it('reads the seed accounts from env', () => {
    expect(parseSeedEnv({ ...valid, UNRELATED: 'x' })).toEqual(valid);
  });

  it('names every missing or invalid key', () => {
    expect(() =>
      parseSeedEnv({ SEED_ADMIN_EMAIL: 'not-an-email', SEED_USER_PASSWORD: '' }),
    ).toThrow('SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD, SEED_USER_PASSWORD');
  });

  it('rejects a password shorter than 8 characters, without printing it', () => {
    const run = () => parseSeedEnv({ ...valid, SEED_USER_PASSWORD: 'short7!' });

    expect(run).toThrow('SEED_USER_PASSWORD');
    expect(run).not.toThrow('short7!');
  });

  it("refuses an admin email that is the demo user's, so the admin is not overwritten", () => {
    expect(() =>
      parseSeedEnv({ ...valid, SEED_ADMIN_EMAIL: DEMO_USER_EMAIL.toUpperCase() }),
    ).toThrow(`SEED_ADMIN_EMAIL must not be ${DEMO_USER_EMAIL}`);
  });
});
