import { inspect } from 'node:util';

import { DrizzleQueryError } from 'drizzle-orm';
import type { NextFunction, Request, Response } from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { errorHandler } from '../../src/http/error-handler.js';

function fakeResponse() {
  const res = { status: vi.fn(), json: vi.fn() };
  res.status.mockReturnValue(res);

  return res;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('errorHandler', () => {
  it('logs a failed query without its params, which can hold a password hash', () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    const passwordHash = '$2b$10$abcdefghijklmnopqrstuv';
    const error = new DrizzleQueryError(
      'insert into "users" ("name", "email", "password_hash") values ($1, $2, $3)',
      ['Asha', 'asha@example.test', passwordHash],
      // Postgres puts the whole failing row, hash included, in detail.
      Object.assign(new Error('null value in column "name" violates not-null constraint'), {
        code: '23502',
        detail: `Failing row contains (null, asha@example.test, ${passwordHash}).`,
      }),
    );
    const res = fakeResponse();

    errorHandler(error, {} as Request, res as unknown as Response, vi.fn<NextFunction>());

    expect(res.status).toHaveBeenCalledWith(500);
    expect(logged).toHaveBeenCalled();
    expect(inspect(logged.mock.calls, { depth: 10 })).not.toContain(passwordHash);
  });
});
