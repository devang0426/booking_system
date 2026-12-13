import { useQueryClient } from '@tanstack/react-query';
import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';

import { setUnauthorizedHandler } from '../api/client';
import type { Session } from '../api/types';
import { AuthContext, type AuthState } from './auth-context';
import { clearSession, readSession, writeSession } from './session-storage';

/** Holds the logged-in session, kept in localStorage so a reload stays logged in. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(readSession);
  const [sessionExpired, setSessionExpired] = useState(false);

  const login = useCallback((next: Session) => {
    writeSession(next);
    setSession(next);
    setSessionExpired(false);
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setSession(null);
    queryClient.clear();
  }, [queryClient]);

  const clearSessionExpired = useCallback(() => setSessionExpired(false), []);

  // A 401 on a request that carried our token means it expired: log out, and the guards
  // send the person to /login, which says why.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
      setSessionExpired(true);
    });
    return () => setUnauthorizedHandler(() => {});
  }, [logout]);

  const value = useMemo<AuthState>(
    () => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      login,
      logout,
      sessionExpired,
      clearSessionExpired,
    }),
    [session, login, logout, sessionExpired, clearSessionExpired],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
