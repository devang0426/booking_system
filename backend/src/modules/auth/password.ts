import bcrypt from 'bcryptjs';

/** Production cost. Tests pass a lower one through createApp deps. */
export const DEFAULT_PASSWORD_COST = 10;

export function hashPassword(password: string, cost: number): Promise<string> {
  return bcrypt.hash(password, cost);
}
