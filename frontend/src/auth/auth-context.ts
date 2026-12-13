import { createContext } from 'react';

import type { Session, User } from '../api/types';

export type AuthState = {
  user: User | null;
  token: string | null;
  /** Saves a session from register or login. */
  login: (session: Session) => void;
  /** Forgets the session and every cached query, so the next person sees nothing of it. */
  logout: () => void;
};

export const AuthContext = createContext<AuthState | null>(null);
