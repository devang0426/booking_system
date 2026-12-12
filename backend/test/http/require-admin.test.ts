import type { NextFunction, Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';

import { requireAdmin } from '../../src/http/require-admin.js';
import type { Role } from '../../src/modules/auth/auth.types.js';

function fakeRequest(role: Role): Request {
  return { user: { id: '00000000-0000-4000-8000-000000000001', role } } as Request;
}

const fakeResponse = {} as Response;

describe('requireAdmin', () => {
  it('passes a 403 FORBIDDEN error to next for a user', () => {
    const next = vi.fn<NextFunction>();

    requireAdmin(fakeRequest('user'), fakeResponse, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ status: 403, code: 'FORBIDDEN' }));
  });

  it('calls next with no error for an admin', () => {
    const next = vi.fn<NextFunction>();

    requireAdmin(fakeRequest('admin'), fakeResponse, next);

    expect(next).toHaveBeenCalledWith();
  });
});
