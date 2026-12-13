import { useMutation } from '@tanstack/react-query';

import { apiFetch } from './client';
import type { Session } from './types';

export type LoginInput = { email: string; password: string };
export type RegisterInput = LoginInput & { name: string };
export type DemoRole = 'user' | 'admin';

/** Creates an account. The server always gives the role `user`. */
export function register(input: RegisterInput): Promise<Session> {
  return apiFetch<Session>('/api/auth/register', { method: 'POST', body: input });
}

export function login(input: LoginInput): Promise<Session> {
  return apiFetch<Session>('/api/auth/login', { method: 'POST', body: input });
}

/** One-click reviewer sign-in for the seeded demo admin or demo user. */
export function demoLogin(role: DemoRole): Promise<Session> {
  return apiFetch<Session>('/api/auth/demo', { method: 'POST', body: { role } });
}

export function useRegister() {
  return useMutation({ mutationFn: register });
}

export function useLogin() {
  return useMutation({ mutationFn: login });
}

export function useDemoLogin() {
  return useMutation({ mutationFn: demoLogin });
}
