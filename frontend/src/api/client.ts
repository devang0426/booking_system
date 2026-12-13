import { readSession } from '../auth/session-storage';
import type { ErrorDetail } from './types';

const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

const UNKNOWN_ERROR_MESSAGE = 'Something went wrong. Please try again.';

/** A failed request, carrying the server's `{ error }` fields. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: ErrorDetail[];

  constructor(status: number, code: string, message: string, details?: ErrorDetail[]) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export type ApiFetchOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  /** Sent as JSON. */
  body?: unknown;
  signal?: AbortSignal;
};

let onUnauthorized: () => void = () => {};

/** Sets what happens when the server rejects the saved token (AuthProvider logs out). */
export function setUnauthorizedHandler(handler: () => void): void {
  onUnauthorized = handler;
}

type ErrorBody = { error?: { code?: unknown; message?: unknown; details?: ErrorDetail[] } };

async function toApiError(response: Response): Promise<ApiError> {
  const body = (await response.json().catch(() => ({}))) as ErrorBody;
  const { code, message, details } = body.error ?? {};

  if (typeof code !== 'string' || typeof message !== 'string') {
    return new ApiError(response.status, 'UNKNOWN_ERROR', UNKNOWN_ERROR_MESSAGE);
  }
  return new ApiError(response.status, code, message, details);
}

/** Calls the API with the saved token, and returns the parsed JSON or throws an ApiError. */
export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const token = readSession()?.token;
  const headers = new Headers({ Accept: 'application/json' });
  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: options.signal,
  });

  if (!response.ok) {
    // Without a token, a 401 means a wrong password, not an expired session.
    if (response.status === 401 && token) {
      onUnauthorized();
    }
    throw await toApiError(response);
  }
  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
