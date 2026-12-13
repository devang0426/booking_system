import type { Booking, Event } from '../../db/schema.js';
import {
  BookingAlreadyCancelledError,
  EventStartedError,
  ForbiddenError,
  NotEnoughSeatsError,
  NotFoundError,
} from '../../shared/errors.js';

/** A booking needs an event that exists, has not started, and has enough seats left. */
export function assertCanBook(
  event: Event | undefined,
  tickets: number,
  now: Date,
): asserts event is Event {
  if (!event) {
    throw new NotFoundError();
  }
  if (event.startsAt <= now) {
    throw new EventStartedError();
  }
  if (tickets > event.seatsAvailable) {
    throw new NotEnoughSeatsError(event.seatsAvailable);
  }
}

/** The booking's total in paise, from the event's price now. It is never recalculated. */
export function bookingTotal(event: Event, tickets: number): number {
  return event.ticketPrice * tickets;
}

/** Only the user who made a booking may cancel it, only once, and only before the event. */
export function assertCanCancel(booking: Booking, event: Event, userId: string, now: Date): void {
  if (booking.userId !== userId) {
    throw new ForbiddenError();
  }
  if (booking.status === 'cancelled') {
    throw new BookingAlreadyCancelledError();
  }
  if (event.startsAt <= now) {
    throw new EventStartedError();
  }
}

/** Whether the list should offer Cancel. The server decides, so the frontend never repeats the rule. */
export function canCancel(
  booking: Pick<Booking, 'status'>,
  event: Pick<Event, 'startsAt'>,
  now: Date,
): boolean {
  return booking.status === 'confirmed' && event.startsAt > now;
}
