import type { User } from '../../db/schema.js';

export type Role = User['role'];

/** A user as it may leave the server: never with the password hash. */
export type PublicUser = Pick<User, 'id' | 'name' | 'email' | 'role'>;

/** Who is calling, as read from a verified token. */
export type AuthUser = { id: string; role: Role };
