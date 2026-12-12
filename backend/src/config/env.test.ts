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
});
