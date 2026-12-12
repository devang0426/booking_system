import { eq } from 'drizzle-orm';

import type { Db } from '../../db/client.js';
import { type Event, events, type NewEvent } from '../../db/schema.js';

export class EventsRepository {
  constructor(private readonly db: Db) {}

  async create(record: NewEvent): Promise<Event> {
    const [event] = await this.db.insert(events).values(record).returning();

    return event;
  }

  /** Codes are stored uppercase, so pass an uppercase code. */
  async findByCode(code: string): Promise<Event | undefined> {
    const [event] = await this.db.select().from(events).where(eq(events.code, code));

    return event;
  }
}
