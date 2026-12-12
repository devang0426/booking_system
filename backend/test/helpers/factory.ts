import { randomUUID } from 'node:crypto';

import { inArray } from 'drizzle-orm';

import { db } from '../../src/db/client.js';
import {
  bookings,
  events,
  users,
  type Booking,
  type Event,
  type NewBooking,
  type NewEvent,
  type NewUser,
  type User,
} from '../../src/db/schema.js';

/** IDs of rows this test run made. cleanup() deletes these and nothing else. */
export const created = {
  bookingIds: [] as string[],
  eventIds: [] as string[],
  userIds: [] as string[],
};

export function uniqueSuffix(): string {
  return randomUUID().slice(0, 8);
}

export async function insertUser(overrides: Partial<NewUser> = {}): Promise<User> {
  const [user] = await db
    .insert(users)
    .values({
      name: 'Test User',
      passwordHash: 'not-a-real-hash',
      ...overrides,
      email: (overrides.email ?? `test-${uniqueSuffix()}@example.test`).toLowerCase(),
    })
    .returning();
  created.userIds.push(user.id);

  return user;
}

export async function insertEvent(overrides: Partial<NewEvent> = {}): Promise<Event> {
  const [event] = await db
    .insert(events)
    .values({
      name: 'Test Event',
      venue: 'Test Venue',
      category: 'concert',
      startsAt: new Date('2030-06-01T18:00:00.000Z'),
      ticketPrice: 50000,
      seatsAvailable: 100,
      ...overrides,
      code: (overrides.code ?? `T-${uniqueSuffix()}`).toUpperCase(),
    })
    .returning();
  created.eventIds.push(event.id);

  return event;
}

export async function insertBooking(
  overrides: Pick<NewBooking, 'userId' | 'eventId'> & Partial<NewBooking>,
): Promise<Booking> {
  const [booking] = await db
    .insert(bookings)
    .values({ tickets: 1, totalPrice: 50000, ...overrides })
    .returning();
  created.bookingIds.push(booking.id);

  return booking;
}

/** Deletes only registered rows, children first, so other data is never touched. */
export async function cleanup(): Promise<void> {
  if (created.bookingIds.length > 0) {
    await db.delete(bookings).where(inArray(bookings.id, created.bookingIds));
  }
  if (created.eventIds.length > 0) {
    await db.delete(events).where(inArray(events.id, created.eventIds));
  }
  if (created.userIds.length > 0) {
    await db.delete(users).where(inArray(users.id, created.userIds));
  }

  created.bookingIds.length = 0;
  created.eventIds.length = 0;
  created.userIds.length = 0;
}
