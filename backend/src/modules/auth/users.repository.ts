import { eq } from 'drizzle-orm';

import type { Db } from '../../db/client.js';
import { type User, users } from '../../db/schema.js';
import type { PublicUser } from './auth.types.js';

const publicColumns = {
  id: users.id,
  name: users.name,
  email: users.email,
  role: users.role,
};

export type NewUserRecord = { name: string; email: string; passwordHash: string };

export class UsersRepository {
  constructor(private readonly db: Db) {}

  /** Returns undefined when the email is already taken. The unique index decides, so races can't slip through. */
  async create(record: NewUserRecord): Promise<PublicUser | undefined> {
    const [user] = await this.db
      .insert(users)
      .values(record)
      .onConflictDoNothing({ target: users.email })
      .returning(publicColumns);

    return user;
  }

  /** The only method that returns the password hash, for the auth service to check. */
  async findByEmail(email: string): Promise<User | undefined> {
    const [user] = await this.db.select().from(users).where(eq(users.email, email));

    return user;
  }
}
