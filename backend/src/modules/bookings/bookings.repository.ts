import { eq, sql } from 'drizzle-orm';

import type { Db } from '../../db/client.js';
import { type Booking, bookings, events } from '../../db/schema.js';
import { assertCanBook } from './booking.rules.js';

export type BookSeatsInput = {
  eventId: string;
  userId: string;
  tickets: number;
  now: Date;
};

export class BookingsRepository {
  constructor(private readonly db: Db) {}

  /** Books seats for an event in one transaction, and returns the new booking. */
  async bookSeats({ eventId, userId, tickets, now }: BookSeatsInput): Promise<Booking> {
    return this.db.transaction(async (tx) => {
      const [event] = await tx.select().from(events).where(eq(events.id, eventId));
      assertCanBook(event, tickets, now);

      await tx
        .update(events)
        .set({ seatsAvailable: sql`${events.seatsAvailable} - ${tickets}` })
        .where(eq(events.id, eventId));

      const [booking] = await tx
        .insert(bookings)
        .values({
          userId,
          eventId,
          tickets,
          totalPrice: event.ticketPrice * tickets,
          status: 'confirmed',
          bookedAt: now,
        })
        .returning();

      return booking;
    });
  }
}
