import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { demoLogin, login, register } from './auth';
import type { Session } from './types';

const session: Session = {
  user: { id: 'u1', name: 'Asha', email: 'asha@example.com', role: 'user' },
  token: 'token-123',
};

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('auth api', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it('register posts the name, email and password, and returns the session', async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, session));
    const input = { name: 'Asha', email: 'asha@example.com', password: '12345678' };

    const result = await register(input);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/auth\/register$/);
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toEqual(input);
    expect(result).toEqual(session);
  });

  it('login posts the email and password, and returns the session', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, session));
    const input = { email: 'asha@example.com', password: '12345678' };

    const result = await login(input);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/auth\/login$/);
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toEqual(input);
    expect(result).toEqual(session);
  });

  it('demoLogin posts the chosen role to /api/auth/demo and returns the session', async () => {
    const adminSession: Session = {
      user: { id: 'a1', name: 'Admin', email: 'admin@admitone.dev', role: 'admin' },
      token: 'admin-token',
    };
    fetchMock.mockResolvedValue(jsonResponse(200, adminSession));

    const result = await demoLogin('admin');

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/auth\/demo$/);
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toEqual({ role: 'admin' });
    expect(result).toEqual(adminSession);
  });
});
