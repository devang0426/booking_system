import { type Mock, vi } from 'vitest';

/** A JSON response, as the API sends it. */
export function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** The API's error shape: `{ error: { code, message, details? } }`. */
export function errorResponse(
  status: number,
  code: string,
  message: string,
  details?: { field: string; message: string }[],
): Response {
  return jsonResponse(status, { error: { code, message, details } });
}

/** The `[url, init]` of every call to a stubbed fetch. */
export function fetchCalls(fetchMock: Mock): [string, RequestInit | undefined][] {
  return fetchMock.mock.calls.map(([url, init]) => [String(url), init as RequestInit | undefined]);
}

/** Stubs global fetch for one test file. Call inside beforeEach. */
export function stubFetch(): Mock {
  const fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}
