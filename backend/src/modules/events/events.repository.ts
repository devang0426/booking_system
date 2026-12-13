import { asc, eq, gt } from 'drizzle-orm';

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

  async findById(id: string): Promise<Event | undefined> {
    const [event] = await this.db.select().from(events).where(eq(events.id, id));

    return event;
  }

  /** Events that start after now, soonest first. */
  async findUpcoming(now: Date): Promise<Event[]> {
    return this.db
      .select()
      .from(events)
      .where(gt(events.startsAt, now))
      .orderBy(asc(events.startsAt));
  }

  /** Returns undefined when no event has this ID. */
  async update(id: string, changes: Partial<NewEvent>): Promise<Event | undefined> {
    const [event] = await this.db.update(events).set(changes).where(eq(events.id, id)).returning();

    return event;
  }

  /** Returns false when no event has this ID. */
  async delete(id: string): Promise<boolean> {
    const deleted = await this.db
      .delete(events)
      .where(eq(events.id, id))
      .returning({ id: events.id });

    return deleted.length > 0;
  }
}
