import type { Booking } from '../../db/schema.js';
import type { Clock } from '../../shared/clock.js';
import { NotFoundError } from '../../shared/errors.js';
import { canCancel } from './booking.rules.js';
import type { BookingsRepository, BookingWithEvent } from './bookings.repository.js';

export type MyBooking = BookingWithEvent & { canCancel: boolean };

export class BookingsService {
  constructor(
    private readonly bookings: BookingsRepository,
    private readonly clock: Clock,
  ) {}

  /** Books tickets for a user. The price comes from the event, never from the client. */
  book(userId: string, eventId: string, tickets: number): Promise<Booking> {
    return this.bookings.bookSeats({ eventId, userId, tickets, now: this.clock() });
  }

  /** Cancels the caller's booking and gives its seats back to the event. */
  async cancel(userId: string, bookingId: string): Promise<Booking> {
    const booking = await this.bookings.cancel(bookingId, userId, this.clock());
    if (!booking) {
      throw new NotFoundError();
    }

    return booking;
  }

  /** The caller's own bookings, newest first, each saying whether it can be cancelled now. */
  async listMine(userId: string): Promise<MyBooking[]> {
    const now = this.clock();
    const mine = await this.bookings.findByUser(userId);

    return mine.map((booking) => ({
      ...booking,
      canCancel: canCancel(booking, booking.event, now),
    }));
  }
}
