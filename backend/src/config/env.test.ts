import { describe, expect, it } from 'vitest';

import { parseEnv } from './env.js';

const completeSource = {
  DATABASE_URL_POOLED: 'postgresql://user:pass@example.test/db',
  JWT_SECRET: 'a'.repeat(32),
  JWT_EXPIRES_IN: '2h',
  CORS_ORIGIN: 'https://admit-one.example.test',
  PORT: '5000',
};

describe('parseEnv', () => {
  it('throws, naming JWT_SECRET, when it is missing', () => {
    const { JWT_SECRET: _omitted, ...source } = completeSource;

    const parse = () => parseEnv(source);

    expect(parse).toThrow(/JWT_SECRET/);
  });

  it('fills JWT_EXPIRES_IN and PORT with defaults when they are not set', () => {
    const { JWT_EXPIRES_IN: _expires, PORT: _port, ...source } = completeSource;

    const env = parseEnv(source);

    expect(env.JWT_EXPIRES_IN).toBe('1d');
    expect(env.PORT).toBe(4000);
  });

  it('treats empty values as not set, as left by copying .env.example', () => {
    const source = {
      ...completeSource,
      JWT_EXPIRES_IN: '',
      PORT: '',
      CORS_ORIGIN: '',
      SEED_ADMIN_EMAIL: '',
      DEMO_LOGIN_ENABLED: '',
    };

    const env = parseEnv(source);

    expect(env.JWT_EXPIRES_IN).toBe('1d');
    expect(env.PORT).toBe(4000);
    expect(env.CORS_ORIGIN).toBeUndefined();
    expect(env.SEED_ADMIN_EMAIL).toBeUndefined();
    expect(env.DEMO_LOGIN_ENABLED).toBe(true);
  });

  it('parses DEMO_LOGIN_ENABLED=false as false', () => {
    const env = parseEnv({ ...completeSource, DEMO_LOGIN_ENABLED: 'false' });

    expect(env.DEMO_LOGIN_ENABLED).toBe(false);
  });
});
