import { useMutation } from '@tanstack/react-query';

import { apiFetch } from './client';
import type { Session } from './types';

export type LoginInput = { email: string; password: string };
export type RegisterInput = LoginInput & { name: string };

/** Creates an account. The server always gives the role `user`. */
export function register(input: RegisterInput): Promise<Session> {
  return apiFetch<Session>('/api/auth/register', { method: 'POST', body: input });
}

export function login(input: LoginInput): Promise<Session> {
  return apiFetch<Session>('/api/auth/login', { method: 'POST', body: input });
}

export function useRegister() {
  return useMutation({ mutationFn: register });
}

export function useLogin() {
  return useMutation({ mutationFn: login });
}
