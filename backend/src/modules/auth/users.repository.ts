import type { Db } from '../../db/client.js';
import { users } from '../../db/schema.js';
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

  async create(record: NewUserRecord): Promise<PublicUser> {
    const [user] = await this.db.insert(users).values(record).returning(publicColumns);

    return user;
  }
}
