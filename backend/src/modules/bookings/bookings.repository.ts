import { desc, eq, sql } from 'drizzle-orm';

import type { Db } from '../../db/client.js';
import { type Booking, bookings, events } from '../../db/schema.js';
import { assertCanBook, bookingTotal } from './booking.rules.js';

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
      // The row lock makes a second booking wait here, then check the seats this one left.
      const [event] = await tx.select().from(events).where(eq(events.id, eventId)).for('update');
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
          totalPrice: bookingTotal(event, tickets),
          status: 'confirmed',
          bookedAt: now,
        })
        .returning();

      return booking;
    });
  }

  /** A user's bookings, newest first. */
  async findByUser(userId: string): Promise<Booking[]> {
    return this.db
      .select()
      .from(bookings)
      .where(eq(bookings.userId, userId))
      .orderBy(desc(bookings.bookedAt));
  }
}
