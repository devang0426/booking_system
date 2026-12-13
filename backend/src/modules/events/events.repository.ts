import { and, asc, eq, gt, gte, ilike, lte, type SQL, sql } from 'drizzle-orm';

import type { Db } from '../../db/client.js';
import { bookings, type Event, events, type NewEvent } from '../../db/schema.js';
import type { SearchQuery } from './events.schemas.js';

// A LIKE pattern for "contains value". Backslash is LIKE's escape character, so it is
// escaped along with the % and _ wildcards, and user input always matches literally.
function containsPattern(value: string): string {
  return `%${value.replace(/[\\%_]/g, '\\$&')}%`;
}

// One condition per filter given. Prices compare to undefined, as 0 is a real price.
function filterConditions(filters: SearchQuery): SQL[] {
  const conditions: SQL[] = [];
  if (filters.name) {
    conditions.push(ilike(events.name, containsPattern(filters.name)));
  }
  if (filters.venue) {
    conditions.push(ilike(events.venue, containsPattern(filters.venue)));
  }
  if (filters.category) {
    conditions.push(eq(events.category, filters.category));
  }
  if (filters.from) {
    conditions.push(gte(events.startsAt, filters.from));
  }
  if (filters.to) {
    conditions.push(lte(events.startsAt, filters.to));
  }
  if (filters.minPrice !== undefined) {
    conditions.push(gte(events.ticketPrice, filters.minPrice));
  }
  if (filters.maxPrice !== undefined) {
    conditions.push(lte(events.ticketPrice, filters.maxPrice));
  }

  return conditions;
}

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

  /** Events that start after now and match every given filter, soonest first. */
  async findUpcoming(now: Date, filters: SearchQuery = {}): Promise<Event[]> {
    return this.db
      .select()
      .from(events)
      .where(and(gt(events.startsAt, now), ...filterConditions(filters)))
      .orderBy(asc(events.startsAt));
  }

  /** Returns undefined when no event has this ID. */
  async update(id: string, changes: Partial<NewEvent>): Promise<Event | undefined> {
    const [event] = await this.db.update(events).set(changes).where(eq(events.id, id)).returning();

    return event;
  }

  /** One atomic UPDATE, so concurrent bookings can't lose seats. Undefined if no such event. */
  async addSeats(id: string, seats: number): Promise<Event | undefined> {
    const [event] = await this.db
      .update(events)
      .set({ seatsAvailable: sql`${events.seatsAvailable} + ${seats}` })
      .where(eq(events.id, id))
      .returning();

    return event;
  }

  async hasConfirmedBookings(id: string): Promise<boolean> {
    const [confirmed] = await this.db
      .select({ id: bookings.id })
      .from(bookings)
      .where(and(eq(bookings.eventId, id), eq(bookings.status, 'confirmed')))
      .limit(1);

    return confirmed !== undefined;
  }

  /** Deletes an event and its cancelled bookings in one transaction. False if no such event. */
  async delete(id: string): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      await tx
        .delete(bookings)
        .where(and(eq(bookings.eventId, id), eq(bookings.status, 'cancelled')));
      const deleted = await tx.delete(events).where(eq(events.id, id)).returning({ id: events.id });

      return deleted.length > 0;
    });
  }
}
