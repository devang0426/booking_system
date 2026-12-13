import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { writeSession } from '../auth/session-storage';
import { ApiError, apiFetch, setUnauthorizedHandler } from './client';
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

function sentHeaders(fetchMock: ReturnType<typeof vi.fn>): Headers {
  const init = fetchMock.mock.calls[0][1] as RequestInit;
  return new Headers(init.headers);
}

describe('apiFetch', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
    setUnauthorizedHandler(() => {});
  });

  it('sends Authorization: Bearer <token> when logged in', async () => {
    writeSession(session);
    fetchMock.mockResolvedValue(jsonResponse(200, { events: [] }));

    await apiFetch('/api/events');

    expect(sentHeaders(fetchMock).get('Authorization')).toBe('Bearer token-123');
  });

  it('sends no Authorization header when logged out', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { events: [] }));

    await apiFetch('/api/events');

    expect(sentHeaders(fetchMock).has('Authorization')).toBe(false);
  });

  it('sends the body as JSON and returns the parsed response', async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, { booking: { id: 'b1' } }));

    const result = await apiFetch<{ booking: { id: string } }>('/api/events/e1/book', {
      method: 'POST',
      body: { tickets: 2 },
    });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/events\/e1\/book$/);
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"tickets":2}');
    expect(sentHeaders(fetchMock).get('Content-Type')).toBe('application/json');
    expect(result).toEqual({ booking: { id: 'b1' } });
  });

  it('returns undefined for a 204 response', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    const result = await apiFetch('/api/events/e1', { method: 'DELETE' });

    expect(result).toBeUndefined();
  });

  it("throws an ApiError with the server's code and message on a 4xx", async () => {
    const details = [{ field: 'tickets', message: 'Too small' }];
    fetchMock.mockResolvedValue(
      jsonResponse(409, {
        error: { code: 'NOT_ENOUGH_SEATS', message: 'Only 3 seats left.', details },
      }),
    );

    const error = await apiFetch('/api/events/e1/book').catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 409,
      code: 'NOT_ENOUGH_SEATS',
      message: 'Only 3 seats left.',
      details,
    });
  });

  it('throws a generic ApiError when the error body is not JSON', async () => {
    fetchMock.mockResolvedValue(new Response('<h1>Bad gateway</h1>', { status: 502 }));

    const error = await apiFetch('/api/events').catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 502, code: 'UNKNOWN_ERROR' });
  });

  it('calls onUnauthorized on a 401 when a token was sent', async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    writeSession(session);
    fetchMock.mockResolvedValue(
      jsonResponse(401, {
        error: { code: 'UNAUTHENTICATED', message: 'Please log in to continue.' },
      }),
    );

    await expect(apiFetch('/api/events')).rejects.toBeInstanceOf(ApiError);

    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it('does not call onUnauthorized for a wrong password, when no token was sent', async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    fetchMock.mockResolvedValue(
      jsonResponse(401, {
        error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect.' },
      }),
    );

    await expect(apiFetch('/api/auth/login', { method: 'POST', body: {} })).rejects.toThrow(
      'Email or password is incorrect.',
    );

    expect(onUnauthorized).not.toHaveBeenCalled();
  });
});
