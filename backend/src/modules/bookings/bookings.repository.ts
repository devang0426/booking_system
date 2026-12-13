import { desc, eq, sql } from 'drizzle-orm';

import type { Db } from '../../db/client.js';
import { type Booking, bookings, type Event, events } from '../../db/schema.js';
import { assertCanBook, assertCanCancel, bookingTotal } from './booking.rules.js';

export type BookSeatsInput = {
  eventId: string;
  userId: string;
  tickets: number;
  now: Date;
};

/** What a booking list shows about each event. */
export type EventSummary = Pick<Event, 'id' | 'code' | 'name' | 'venue' | 'startsAt'>;

export type BookingWithEvent = Booking & { event: EventSummary };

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

  /** Cancels a booking and gives its seats back, in one transaction. Undefined if no such booking. */
  async cancel(bookingId: string, userId: string, now: Date): Promise<Booking | undefined> {
    return this.db.transaction(async (tx) => {
      // Locking the booking makes a second cancel wait here, then see it is already cancelled.
      const [booking] = await tx
        .select()
        .from(bookings)
        .where(eq(bookings.id, bookingId))
        .for('update');
      if (!booking) {
        return undefined;
      }
      const [event] = await tx
        .select()
        .from(events)
        .where(eq(events.id, booking.eventId))
        .for('update');
      assertCanCancel(booking, event, userId, now);

      const [cancelled] = await tx
        .update(bookings)
        .set({ status: 'cancelled', cancelledAt: now })
        .where(eq(bookings.id, bookingId))
        .returning();

      await tx
        .update(events)
        .set({ seatsAvailable: sql`${events.seatsAvailable} + ${booking.tickets}` })
        .where(eq(events.id, booking.eventId));

      return cancelled;
    });
  }

  /** A user's bookings, each with a summary of its event, newest first. */
  async findByUser(userId: string): Promise<BookingWithEvent[]> {
    const rows = await this.db
      .select({
        booking: bookings,
        event: {
          id: events.id,
          code: events.code,
          name: events.name,
          venue: events.venue,
          startsAt: events.startsAt,
        },
      })
      .from(bookings)
      .innerJoin(events, eq(bookings.eventId, events.id))
      .where(eq(bookings.userId, userId))
      .orderBy(desc(bookings.bookedAt));

    return rows.map(({ booking, event }) => ({ ...booking, event }));
  }
}
