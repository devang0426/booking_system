import { ROLES, type Session } from '../api/types';

export const SESSION_KEY = 'admitone.session';

// localStorage is outside input: anything could be there, so check the shape before trusting it.
function isSession(value: unknown): value is Session {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { token, user } = value as Partial<Session>;

  return (
    typeof token === 'string' &&
    typeof user === 'object' &&
    user !== null &&
    typeof user.id === 'string' &&
    typeof user.name === 'string' &&
    typeof user.email === 'string' &&
    ROLES.includes(user.role)
  );
}

/** The saved session, or null when there is none or it can't be read. */
export function readSession(): Session | null {
  const saved = localStorage.getItem(SESSION_KEY);
  if (saved === null) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(saved);
    return isSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function writeSession(session: Session): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}
