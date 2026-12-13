import type { LoginInput, RegisterInput } from '../features/auth/validation';
import { apiFetch } from './client';
import type { Session } from './types';

/** Creates an account. The server always gives the role `user`. */
export function register(input: RegisterInput): Promise<Session> {
  return apiFetch<Session>('/api/auth/register', { method: 'POST', body: input });
}

export function login(input: LoginInput): Promise<Session> {
  return apiFetch<Session>('/api/auth/login', { method: 'POST', body: input });
}
