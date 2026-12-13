import type { Booking } from '../../db/schema.js';
import type { Clock } from '../../shared/clock.js';
import type { BookingsRepository } from './bookings.repository.js';

export class BookingsService {
  constructor(
    private readonly bookings: BookingsRepository,
    private readonly clock: Clock,
  ) {}

  /** Books tickets for a user. The price comes from the event, never from the client. */
  book(userId: string, eventId: string, tickets: number): Promise<Booking> {
    return this.bookings.bookSeats({ eventId, userId, tickets, now: this.clock() });
  }

  /** The caller's own bookings, newest first. */
  listMine(userId: string): Promise<Booking[]> {
    return this.bookings.findByUser(userId);
  }
}
